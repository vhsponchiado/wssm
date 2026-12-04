import { existsSync } from "node:fs";
import { isIP } from "node:net";
import { join } from "node:path";
import { config } from "dotenv";
import { expand } from "dotenv-expand";
import { z } from "zod";

const boolean = z
  .enum(["true", "false", "1", "0"])
  .transform((value) => value === "true" || value === "1");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    HOST: z.string().min(1, "HOST é obrigatório").default("localhost"),
    PORT: z.coerce.number().int().positive().default(3000),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
    ADMIN_PASSWORD: z.string().min(1).max(256).optional(),
    /** Origens extras (separadas por vírgula) autorizadas a chamar a API, além da própria origem. */
    ALLOWED_ORIGINS: z.string().default(""),
    /** Pasta do build do frontend. Se existir, a API a serve na mesma origem. */
    WEB_DIST: z.string().optional(),
    DOCS_ENABLED: boolean.optional(),
    /** Ligue quando a API roda atrás de um proxy reverso (nginx, load balancer) para ler o IP real. */
    TRUST_PROXY: boolean.default(false),
  })
  .transform((env, ctx) => {
    const endpoint = /^(localhost|[\d.]+|\[[^\]]+\]):(\d+)$/.exec(env.HOST);
    const host = endpoint?.[1]?.replace(/^\[|\]$/g, "") ?? env.HOST;
    if (host !== "localhost" && isIP(host) === 0) {
      ctx.addIssue({ code: "custom", path: ["HOST"], message: "HOST deve ser localhost ou um endereço IP, sem protocolo" });
      return z.NEVER;
    }
    if (endpoint && Number(endpoint[2]) !== env.PORT) {
      ctx.addIssue({ code: "custom", path: ["HOST"], message: "A porta em HOST precisa ser igual a PORT" });
      return z.NEVER;
    }
    return {
      ...env,
      HOST: host,
      ALLOWED_ORIGINS: env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
      DOCS_ENABLED: env.DOCS_ENABLED ?? env.NODE_ENV !== "production",
    };
  });

export type Env = z.infer<typeof envSchema>;
export const ENV = Symbol("ENV");

export function loadEnvironment(): Env {
  for (const path of [join(process.cwd(), ".env"), join(process.cwd(), "../../.env")]) {
    if (!existsSync(path)) continue;
    const result = config({ path, quiet: true });
    if (result.error) throw result.error;
    expand(result);
    break;
  }
  const env = envSchema.parse(process.env);
  const onLoopback = ["localhost", "127.0.0.1", "::1"].includes(env.HOST);
  if ((env.NODE_ENV === "production" || !onLoopback) && (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 24)) {
    throw new Error("Configure ADMIN_PASSWORD com pelo menos 24 caracteres.");
  }
  return env;
}
