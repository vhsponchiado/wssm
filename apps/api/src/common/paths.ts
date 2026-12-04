import { join, resolve } from "node:path";

/** Raiz dos dados persistentes (sessão do WhatsApp, atividade). Em produção, monte um volume aqui. */
export function dataDir() {
  return resolve(process.env.DATA_DIR ?? join(process.cwd(), "data"));
}

export function authDir() {
  return join(dataDir(), "auth");
}

export function activityFile() {
  return join(dataDir(), "activity", "events.sqlite");
}

export function binDir() {
  return join(process.cwd(), "bin");
}
