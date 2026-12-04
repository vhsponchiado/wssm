import { existsSync } from "node:fs";
import { resolve } from "node:path";
import fastifyCookie from "@fastify/cookie";
import fastifyMultipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { apiReference } from "@scalar/nestjs-api-reference";

import { ApiExceptionFilter } from "./common/api-exception.filter.js";
import { loadEnvironment } from "./config/env.js";
import type { Env } from "./config/env.js";
import { AppModule } from "./app.module.js";

const LOG_LEVELS = ["fatal", "error", "warn", "log", "debug", "verbose"] as const;
const MAX_UPLOAD_BYTES = 80 * 1024 * 1024;

export async function createApp(env: Env = loadEnvironment()) {
  const adapter = new FastifyAdapter({
    bodyLimit: 2 * 1024 * 1024,
    trustProxy: env.TRUST_PROXY,
  });
  const app: NestFastifyApplication = await NestFactory.create(AppModule, adapter, {
    logger: LOG_LEVELS.slice(0, LOG_LEVELS.indexOf(env.LOG_LEVEL === "info" ? "log" : env.LOG_LEVEL === "trace" ? "verbose" : env.LOG_LEVEL) + 1),
  });

  await app.register(fastifyCookie);
  await app.register(fastifyMultipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: 2 } });
  app.setGlobalPrefix("api/v1");

  const webDist = env.WEB_DIST ? resolve(env.WEB_DIST) : resolve(process.cwd(), "../web/dist");
  const embedWeb = existsSync(resolve(webDist, "index.html"));
  if (embedWeb) {
    await app.register(fastifyStatic, { root: webDist, wildcard: false, index: ["index.html"] });
  }
  app.useGlobalFilters(new ApiExceptionFilter(embedWeb ? webDist : undefined));

  if (env.DOCS_ENABLED) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("WSSM API")
        .setDescription("Prepara e envia figurinhas com som pelo WhatsApp.")
        .setVersion("0.1.0")
        .addCookieAuth("wssm_session")
        .build(),
    );
    const reference = apiReference({ content: document, withFastify: true, theme: "default" });
    app.getHttpAdapter().getInstance().get("/api/docs", (request, reply) => {
      reply.hijack();
      (reference as (req: unknown, res: unknown) => void)(request, reply.raw);
    });
    app.getHttpAdapter().getInstance().get("/api/docs/openapi.json", () => document);
  }

  app.enableShutdownHooks();
  return { app, env, embedWeb };
}
