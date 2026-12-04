import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";

import { AccessModule } from "./access/access.module.js";
import { EnvModule } from "./config/env.module.js";
import { EventsModule } from "./events/events.module.js";
import { HealthController } from "./health/health.controller.js";
import { StickersModule } from "./stickers/stickers.module.js";
import { WhatsAppModule } from "./whatsapp/whatsapp.module.js";

@Module({
  imports: [
    EnvModule,
    EventsModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 240 }]),
    WhatsAppModule,
    StickersModule,
    AccessModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
