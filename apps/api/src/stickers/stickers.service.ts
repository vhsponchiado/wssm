import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";

import type { Role } from "../access/access.types.js";
import { errorMessage } from "../common/errors.js";
import { EventsService } from "../events/events.service.js";
import { UnknownRecipientError, WhatsAppService } from "../whatsapp/whatsapp.service.js";
import { convertToSticker } from "./convert.js";
import type { SendInput } from "./stickers.schemas.js";

type Conversion = Awaited<ReturnType<typeof convertToSticker>>;
interface Job extends Conversion {
  owner: string;
  expires: NodeJS.Timeout;
  sending: boolean;
}

const JOB_LIFETIME_MS = 30 * 60 * 1000;
const MAX_CONCURRENT_CONVERSIONS = 2;
const MAX_JOBS = 100;

@Injectable()
export class StickersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger("Stickers");
  private readonly jobs = new Map<string, Job>();
  private jobsRoot = "";
  private conversions = 0;

  constructor(
    private readonly events: EventsService,
    private readonly whatsapp: WhatsAppService,
  ) {}

  async onModuleInit() {
    this.jobsRoot = await mkdtemp(join(tmpdir(), "wssm-"));
  }

  async onModuleDestroy() {
    for (const job of this.jobs.values()) clearTimeout(job.expires);
    this.jobs.clear();
    await rm(this.jobsRoot, { recursive: true, force: true });
  }

  async prepare(input: {
    owner: string;
    role: Role;
    media: { filepath: string; filename: string };
    audio?: { filepath: string };
  }) {
    if (this.conversions >= MAX_CONCURRENT_CONVERSIONS || this.jobs.size >= MAX_JOBS) {
      throw new HttpException("Conversões ocupadas. Tente de novo em instantes.", 429);
    }
    this.conversions++;
    const id = randomUUID();
    const workDir = join(this.jobsRoot, id);
    try {
      this.events.log("Convertendo para figurinha…");
      const result = await convertToSticker({
        mediaPath: input.media.filepath,
        mediaName: input.media.filename,
        audioPath: input.audio?.filepath,
        workDir,
      });
      const sticker = await readFile(result.stickerPath);
      const expires = setTimeout(() => {
        this.jobs.delete(id);
        void rm(workDir, { recursive: true, force: true }).catch((error: unknown) => {
          this.logger.warn(`Falha ao remover figurinha temporária: ${errorMessage(error)}`);
        });
      }, JOB_LIFETIME_MS);
      expires.unref();
      this.jobs.set(id, { ...result, owner: input.owner, expires, sending: false });
      const duration = result.audioPath ? `, áudio ${result.audioSeconds.toFixed(1)} s` : "";
      this.events.log(
        `Figurinha ${result.isAnimated ? "animada" : "estática"} pronta (${result.frameCount} quadro(s), ${(result.stickerBytes / 1024).toFixed(1)} KB${duration}).`,
      );
      return {
        ok: true,
        id,
        isAnimated: result.isAnimated,
        stickerBytes: result.stickerBytes,
        audioSeconds: result.audioSeconds,
        hasAudio: Boolean(result.audioPath),
        warnings: result.warnings,
        preview: `data:image/webp;base64,${sticker.toString("base64")}`,
        audioUrl: result.audioPath ? `/api/v1/stickers/${id}/audio` : null,
      };
    } catch (error) {
      const message = errorMessage(error);
      this.events.log(`Falha na conversão: ${message}`);
      await rm(workDir, { recursive: true, force: true }).catch(() => {});
      throw new InternalServerErrorException(input.role === "admin" ? message : "Falha ao converter a mídia.");
    } finally {
      this.conversions--;
    }
  }

  async send(owner: string, role: Role, { id, to, alsoSilent }: SendInput) {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner) throw new BadRequestException("Prepare a figurinha antes de enviar");
    const digits = String(to).replace(/\D/g, "");
    if (role === "friend" && (!/^\+?[\d ().-]+$/.test(String(to)) || !/^\d{8,15}$/.test(digits))) {
      throw new BadRequestException("Informe o número de destino com DDI.");
    }
    if (job.sending) throw new ConflictException("Esta figurinha já está sendo enviada.");
    job.sending = true;
    job.expires.refresh();
    try {
      this.events.log(`Enviando para ${to}…`);
      const result = await this.whatsapp.sendSticker({
        stickerPath: job.stickerPath,
        audioPath: job.audioPath,
        isAnimated: job.isAnimated,
        to,
        alsoSilent: Boolean(alsoSilent),
      });
      const sound = result.results.find((entry) => entry.kind === "sound") ?? result.results.at(-1);
      if (sound?.proto.hasAudioMessage) this.events.log("Mensagem encaminhada com áudio. Aguardando confirmação de entrega.");
      else if (job.audioPath) this.events.log("Mensagem encaminhada sem a faixa de áudio preparada.");
      else this.events.log("Mensagem encaminhada sem áudio. Aguardando confirmação de entrega.");
      return { ok: true, ...result };
    } catch (error) {
      const message = errorMessage(error);
      this.events.log(`Falha no envio: ${message}`);
      if (error instanceof UnknownRecipientError) throw new BadRequestException(message);
      throw new InternalServerErrorException(role === "admin" ? message : "Falha ao enviar. Confira a conexão do WhatsApp.");
    } finally {
      job.sending = false;
    }
  }

  audioPath(id: string, owner: string): string {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner || !job.audioPath) throw new NotFoundException("Áudio não encontrado");
    return job.audioPath;
  }
}
