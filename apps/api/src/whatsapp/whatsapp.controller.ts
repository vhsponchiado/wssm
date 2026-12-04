import { BadRequestException, Controller, Get, InternalServerErrorException, Post, Sse, Body } from "@nestjs/common";
import type { MessageEvent } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { concat, interval, map, merge, of } from "rxjs";
import type { Observable } from "rxjs";

import { errorMessage } from "../common/errors.js";
import { ffmpegStatus } from "../common/ffmpeg.js";
import { ZodPipe } from "../common/zod.pipe.js";
import { EventsService } from "../events/events.service.js";
import { pairBodySchema } from "./whatsapp.schemas.js";
import type { z } from "zod";
import { WhatsAppService } from "./whatsapp.service.js";

@ApiTags("WhatsApp")
@Controller("whatsapp")
export class WhatsAppController {
  constructor(
    private readonly whatsapp: WhatsAppService,
    private readonly events: EventsService,
  ) {}

  @Get("status")
  status() {
    return { ok: true, ...this.whatsapp.getState(), ffmpeg: ffmpegStatus() };
  }

  /** Eventos em tempo real: `status` (QR, conexão) e `log` (atividade). */
  @Sse("events")
  stream(): Observable<MessageEvent> {
    const initial = of<MessageEvent>({
      type: "status",
      data: { ...this.whatsapp.getState(), history: this.events.history() },
    });
    const live = this.events.stream$.pipe(map((event): MessageEvent => ({ type: event.type, data: event.data as object })));
    const heartbeat = interval(25_000).pipe(map((): MessageEvent => ({ type: "ping", data: "" })));
    return concat(initial, merge(live, heartbeat));
  }

  @Post("connect")
  async connect() {
    try {
      const state = await this.whatsapp.connect();
      this.events.log("Iniciando conexão com o WhatsApp…");
      return { ok: true, ...state };
    } catch (error) {
      throw new InternalServerErrorException(errorMessage(error));
    }
  }

  @Post("pairing-code")
  async pair(@Body(new ZodPipe(pairBodySchema)) { phone }: z.infer<typeof pairBodySchema>) {
    try {
      const result = await this.whatsapp.requestPair(phone);
      this.events.log(`Código de emparelhamento gerado para +${String(phone).replace(/\D/g, "")}`);
      return { ok: true, ...result, ...this.whatsapp.getState() };
    } catch (error) {
      throw new BadRequestException(errorMessage(error));
    }
  }

  @Post("disconnect")
  async disconnect() {
    try {
      const state = await this.whatsapp.disconnect();
      this.events.log("Desconectado. A sessão local foi apagada.");
      return { ok: true, ...state };
    } catch (error) {
      throw new InternalServerErrorException(errorMessage(error));
    }
  }
}
