import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { Subject } from "rxjs";

import { activityFile } from "../common/paths.js";

export type AppEvent = { type: "status" | "log"; data: unknown };

@Injectable()
export class EventsService implements OnModuleDestroy {
  private readonly logger = new Logger("Atividade");
  private readonly subject = new Subject<AppEvent>();
  private readonly db: DatabaseSync;
  private readonly insert;
  private readonly selectRecent;
  readonly stream$ = this.subject.asObservable();

  constructor() {
    const file = process.env.NODE_ENV === "test" ? ":memory:" : activityFile();
    if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, message TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS trim_activity AFTER INSERT ON activity BEGIN
        DELETE FROM activity WHERE id <= NEW.id - 30;
      END;
    `);
    this.insert = this.db.prepare("INSERT INTO activity (message) VALUES (?)");
    this.selectRecent = this.db.prepare("SELECT message FROM activity ORDER BY id DESC LIMIT 30");
  }

  history(): string[] {
    return this.selectRecent.all().map((row) => String(row.message));
  }

  broadcast(type: AppEvent["type"], data: unknown) {
    this.subject.next({ type, data });
  }

  log(message: string) {
    try {
      this.insert.run(message);
    } catch (error) {
      this.logger.error(`Falha ao salvar a atividade: ${String(error)}`);
    }
    this.logger.log(message);
    this.broadcast("log", { t: new Date().toISOString(), message });
  }

  onModuleDestroy() {
    this.subject.complete();
    this.db.close();
  }
}
