import { Catch, HttpException, Logger, NotFoundException } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FastifyReply, FastifyRequest } from "fastify";

/**
 * Padroniza erros como `{ ok: false, error }` e, quando o frontend está embutido,
 * devolve o `index.html` para rotas desconhecidas fora de `/api` (SPA).
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("Http");

  constructor(private readonly webDist?: string) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const reply = http.getResponse<FastifyReply>();

    if (
      exception instanceof NotFoundException &&
      request.method === "GET" &&
      !request.url.startsWith("/api") &&
      this.webDist &&
      existsSync(join(this.webDist, "index.html"))
    ) {
      return reply.type("text/html; charset=utf-8").send(readFileSync(join(this.webDist, "index.html")));
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        status === 404 && typeof body === "object" && /^Cannot /.test(String((body as { message?: unknown }).message))
          ? "Rota não encontrada"
          : typeof body === "string"
            ? body
            : Array.isArray((body as { message?: unknown }).message)
              ? String((body as { message: unknown[] }).message[0])
              : String((body as { message?: unknown }).message ?? exception.message);
      return reply.code(status).send({ ok: false, error: message });
    }

    this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    return reply.code(500).send({ ok: false, error: "Erro interno da API" });
  }
}
