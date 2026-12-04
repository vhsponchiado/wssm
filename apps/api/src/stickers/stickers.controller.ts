import { createReadStream, statSync } from "node:fs";
import { Body, Controller, Get, Headers, HttpCode, Param, Post, Req, Res, StreamableFile, BadRequestException, PayloadTooLargeException } from "@nestjs/common";
import { ApiBody, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { FastifyReply, FastifyRequest } from "fastify";

import { Access } from "../access/access.decorator.js";
import { ZodPipe } from "../common/zod.pipe.js";
import { sendBodySchema } from "./stickers.schemas.js";
import type { SendBody } from "./stickers.schemas.js";
import { StickersService } from "./stickers.service.js";

type Upload = { filepath: string; filename: string };

@ApiTags("Stickers")
@Controller("stickers")
export class StickersController {
  constructor(private readonly stickers: StickersService) {}

  @Post()
  @Access("friend")
  @HttpCode(201)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["media"],
      properties: {
        media: { type: "string", format: "binary", description: "Vídeo ou imagem de origem." },
        audio: { type: "string", format: "binary", description: "Áudio opcional que substitui o da mídia." },
      },
    },
  })
  async prepare(@Req() request: FastifyRequest) {
    let files: Awaited<ReturnType<typeof request.saveRequestFiles>>["files"];
    try {
      files = (await request.saveRequestFiles()).files;
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "FST_REQ_FILE_TOO_LARGE") {
        throw new PayloadTooLargeException("Cada arquivo deve ter até 80 MB.");
      }
      throw error;
    }
    const uploads: Partial<Record<"media" | "audio", Upload>> = {};
    for (const file of files) {
      const field = file.fieldname;
      if ((field !== "media" && field !== "audio") || uploads[field]) {
        throw new BadRequestException("Envie até um arquivo de mídia e um de áudio.");
      }
      uploads[field] = { filepath: file.filepath, filename: file.filename };
    }
    if (!uploads.media) throw new BadRequestException("Escolha um vídeo ou uma imagem");
    const { id, role } = request.access!;
    return this.stickers.prepare({ owner: id, role, media: uploads.media, audio: uploads.audio });
  }

  @Post(":id/send")
  @Access("friend")
  @HttpCode(200)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  send(
    @Param("id") stickerId: string,
    @Body(new ZodPipe(sendBodySchema)) body: SendBody,
    @Req() request: FastifyRequest,
  ) {
    const { id: owner, role } = request.access!;
    return this.stickers.send(owner, role, { ...body, id: stickerId });
  }

  @Get(":id/audio")
  @Access("friend")
  audio(
    @Param("id") id: string,
    @Req() request: FastifyRequest,
    @Headers("range") range: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const path = this.stickers.audioPath(id, request.access!.id);
    const { size } = statSync(path);
    reply.header("Accept-Ranges", "bytes").header("Cache-Control", "no-store").type("audio/ogg");
    const match = range && /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);
      const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      if (start > end || start >= size) {
        reply.code(416).header("Content-Range", `bytes */${size}`);
        return new StreamableFile(Buffer.alloc(0));
      }
      reply.code(206).header("Content-Range", `bytes ${start}-${end}/${size}`).header("Content-Length", end - start + 1);
      return new StreamableFile(createReadStream(path, { start, end }));
    }
    reply.header("Content-Length", size);
    return new StreamableFile(createReadStream(path));
  }
}
