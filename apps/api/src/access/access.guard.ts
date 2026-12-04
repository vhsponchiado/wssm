import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { FastifyReply, FastifyRequest } from "fastify";

import { ACCESS_KEY } from "./access.decorator.js";
import { AccessService, SESSION_COOKIE, SESSION_SECONDS } from "./access.service.js";
import type { AccessLevel } from "./access.types.js";

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly access: AccessService,
  ) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const reply = context.switchToHttp().getResponse<FastifyReply>();
    const level = this.reflector.getAllAndOverride<AccessLevel | undefined>(ACCESS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? "admin";

    reply.header("Cache-Control", "no-store");

    const origin = request.headers.origin;
    if (origin && !this.access.isOriginAllowed(origin, request.headers.host)) {
      throw new ForbiddenException("Origem não autorizada.");
    }

    const cookieId = request.cookies?.[SESSION_COOKIE];
    request.access = this.access.find(cookieId);
    if (!request.access && level === "friend") {
      request.access = this.access.create("friend");
      reply.setCookie(SESSION_COOKIE, request.access.id, {
        ...this.access.cookieOptions,
        maxAge: SESSION_SECONDS,
      });
    }

    if (level === "public") return true;
    if (!request.access) throw new UnauthorizedException("Entre com a senha de administrador.");
    if (level === "admin" && request.access.role !== "admin") {
      throw new ForbiddenException("Acesso de administrador necessário.");
    }
    return true;
  }
}
