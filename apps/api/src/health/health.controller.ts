import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";

import { Access } from "../access/access.decorator.js";
import { ffmpegStatus } from "../common/ffmpeg.js";

@ApiTags("Health")
@Controller("health")
export class HealthController {
  @Get()
  @Access("public")
  check() {
    return { ok: true, uptime: Math.round(process.uptime()), ffmpeg: ffmpegStatus() };
  }
}
