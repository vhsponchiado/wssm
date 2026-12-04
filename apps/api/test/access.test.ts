import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";

import { createApp } from "../src/bootstrap.js";
import { loadEnvironment } from "../src/config/env.js";

let app: NestFastifyApplication;
const cookieOf = (response: { headers: Record<string, unknown> }) => String(([] as unknown[]).concat(response.headers["set-cookie"] ?? [])[0] ?? "").split(";")[0];

beforeAll(async () => {
  ({ app } = await createApp(loadEnvironment()));
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(() => app.close());

describe("acesso", () => {
  it("health é público", async () => {
    const response = await app.inject({ method: "GET", url: "/api/v1/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json().ok).toBe(true);
  });

  it("rota de admin exige login", async () => {
    expect((await app.inject({ method: "GET", url: "/api/v1/whatsapp/status" })).statusCode).toBe(401);
  });

  it("visitante recebe sessão friend e não acessa rotas de admin", async () => {
    const session = await app.inject({ method: "GET", url: "/api/v1/auth/me" });
    expect(session.json().role).toBe("friend");
    const forbidden = await app.inject({ method: "POST", url: "/api/v1/whatsapp/connect", headers: { cookie: cookieOf(session) } });
    expect(forbidden.statusCode).toBe(403);
  });

  it("rejeita senha errada e aceita a correta", async () => {
    const bad = await app.inject({ method: "POST", url: "/api/v1/auth/login", payload: { password: "errada" } });
    expect(bad.statusCode).toBe(401);
    const ok = await app.inject({ method: "POST", url: "/api/v1/auth/login", payload: { password: "senha-de-teste" } });
    expect(ok.statusCode).toBe(200);
    const status = await app.inject({ method: "GET", url: "/api/v1/whatsapp/status", headers: { cookie: cookieOf(ok) } });
    expect(status.statusCode).toBe(200);
    expect(status.json().connection).toBe("disconnected");
  });

  it("bloqueia origem diferente", async () => {
    const response = await app.inject({ method: "GET", url: "/api/v1/auth/me", headers: { origin: "http://evil.example", host: "localhost:3000" } });
    expect(response.statusCode).toBe(403);
  });

  it("não deixa enviar figurinha que não foi preparada", async () => {
    const session = await app.inject({ method: "GET", url: "/api/v1/auth/me" });
    const response = await app.inject({ method: "POST", url: "/api/v1/stickers/nada/send", headers: { cookie: cookieOf(session) }, payload: { to: "5511999999999" } });
    expect(response.statusCode).toBe(400);
  });

  it("valida o corpo do pareamento", async () => {
    const login = await app.inject({ method: "POST", url: "/api/v1/auth/login", payload: { password: "senha-de-teste" } });
    const response = await app.inject({ method: "POST", url: "/api/v1/whatsapp/pairing-code", headers: { cookie: cookieOf(login) }, payload: {} });
    expect(response.statusCode).toBe(400);
  });
});
