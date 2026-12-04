import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

import { WhatsAppService } from "../whatsapp/whatsapp.service.js";
import { ZodPipe } from "../common/zod.pipe.js";
import { Access } from "./access.decorator.js";
import { AccessService, SESSION_COOKIE, SESSION_SECONDS } from "./access.service.js";

const loginSchema = z.object({ password: z.string().min(1).max(256) });

@ApiTags("Acesso")
@Controller("auth")
export class AccessController {
  constructor(
    private readonly access: AccessService,
    private readonly whatsapp: WhatsAppService,
  ) {}

  /** Cria (se preciso) a sessão de visitante e informa o papel atual. */
  @Get("me")
  @Access("friend")
  session(@Req() request: FastifyRequest) {
    return {
      ok: true,
      role: request.access!.role,
      whatsappConnected: this.whatsapp.getState().connection === "open",
    };
  }

  @Post("login")
  @Access("public")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  login(
    @Body(new ZodPipe(loginSchema)) { password }: z.infer<typeof loginSchema>,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    if (!this.access.checkAdminPassword(password)) throw new UnauthorizedException("Senha de administrador inválida.");
    const session = this.access.create("admin", request.cookies?.[SESSION_COOKIE]);
    reply.setCookie(SESSION_COOKIE, session.id, { ...this.access.cookieOptions, maxAge: SESSION_SECONDS });
    return { ok: true, role: session.role };
  }

  @Post("logout")
  @Access("public")
  @HttpCode(200)
  logout(@Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    this.access.revoke(request.cookies?.[SESSION_COOKIE]);
    reply.clearCookie(SESSION_COOKIE, this.access.cookieOptions);
    return { ok: true };
  }
}
