import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Inject, Injectable, OnApplicationShutdown } from "@nestjs/common";

import { ENV } from "../config/env.js";
import type { Env } from "../config/env.js";
import type { Role, Session } from "./access.types.js";

export const SESSION_COOKIE = "wssm_session";
export const SESSION_SECONDS = 8 * 60 * 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

@Injectable()
export class AccessService implements OnApplicationShutdown {
  private readonly sessions = new Map<string, { session: Session; timeout: NodeJS.Timeout }>();
  private readonly admin: Buffer | null;
  readonly cookieOptions: { httpOnly: true; secure: boolean; sameSite: "strict"; path: "/" };

  constructor(@Inject(ENV) private readonly env: Env) {
    this.admin = env.ADMIN_PASSWORD ? digest(env.ADMIN_PASSWORD) : null;
    this.cookieOptions = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "strict", path: "/" };
  }

  find(id: string | undefined): Session | null {
    return (id && this.sessions.get(id)?.session) || null;
  }

  create(role: Role, previousId?: string): Session {
    if (previousId) this.revoke(previousId);
    const id = randomBytes(32).toString("base64url");
    const timeout = setTimeout(() => this.revoke(id), SESSION_SECONDS * 1000);
    timeout.unref();
    const session: Session = { id, role };
    this.sessions.set(id, { session, timeout });
    return session;
  }

  revoke(id: string | undefined) {
    const entry = id ? this.sessions.get(id) : undefined;
    if (!entry) return;
    clearTimeout(entry.timeout);
    this.sessions.delete(entry.session.id);
  }

  checkAdminPassword(password: string) {
    return Boolean(this.admin) && timingSafeEqual(digest(password), this.admin!);
  }

  isOriginAllowed(origin: string, host: string | undefined) {
    return URL.parse(origin)?.host === host || this.env.ALLOWED_ORIGINS.includes(origin);
  }

  onApplicationShutdown() {
    for (const { timeout } of this.sessions.values()) clearTimeout(timeout);
    this.sessions.clear();
  }
}
