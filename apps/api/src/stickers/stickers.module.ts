import { Module } from "@nestjs/common";

import { WhatsAppModule } from "../whatsapp/whatsapp.module.js";
import { StickersController } from "./stickers.controller.js";
import { StickersService } from "./stickers.service.js";

@Module({
  imports: [WhatsAppModule],
  controllers: [StickersController],
  providers: [StickersService],
})
export class StickersModule {}
