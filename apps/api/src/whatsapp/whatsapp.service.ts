import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";

import { EventsService } from "../events/events.service.js";
import { createWhatsAppManager } from "./manager.js";

export { UnknownRecipientError } from "./manager.js";

/** Ciclo de vida do cliente do WhatsApp (uma única sessão por processo). */
@Injectable()
export class WhatsAppService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger("WhatsApp");
  private readonly manager;

  constructor(private readonly events: EventsService) {
    this.manager = createWhatsAppManager({
      onActivity: (message) => this.events.log(message),
      onChange: (state) => this.events.broadcast("status", state),
    });
  }

  getState = () => this.manager.getState();
  connect = () => this.manager.connect();
  requestPair = (phone: string | number) => this.manager.requestPair(phone);
  disconnect = () => this.manager.disconnect();
  sendSticker = (...args: Parameters<typeof this.manager.sendSticker>) => this.manager.sendSticker(...args);

  onApplicationBootstrap() {
    if (!this.manager.getState().hasAuth) return;
    this.manager.connect().catch((error: unknown) => {
      this.logger.warn(`Falha ao restaurar a sessão do WhatsApp: ${String(error)}`);
    });
  }

  async onApplicationShutdown() {
    await this.manager.stop();
  }
}
