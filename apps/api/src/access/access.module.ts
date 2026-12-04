import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard } from "@nestjs/throttler";

import { WhatsAppModule } from "../whatsapp/whatsapp.module.js";
import { AccessController } from "./access.controller.js";
import { AccessGuard } from "./access.guard.js";
import { AccessService } from "./access.service.js";

@Module({
  imports: [WhatsAppModule],
  controllers: [AccessController],
  providers: [
    AccessService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AccessModule {}
