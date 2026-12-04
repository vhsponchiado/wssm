import { createApp } from "./bootstrap.js";

const { app, env, embedWeb } = await createApp();
await app.listen({ host: env.HOST, port: env.PORT });

const origin = `http://${env.HOST === "0.0.0.0" ? "127.0.0.1" : env.HOST}:${env.PORT}`;
console.info(
  [
    "",
    `WSSM API rodando em ${origin} (${env.NODE_ENV})`,
    embedWeb ? `  Interface   ${origin}/` : "  Interface   rode `npm run dev:web` (Vite) ou `npm run build`",
    `  Admin       ${origin}/admin`,
    `  Health      ${origin}/api/v1/health`,
    env.DOCS_ENABLED ? `  Docs        ${origin}/api/docs` : "  Docs        desativada (DOCS_ENABLED=true para ligar)",
    "",
  ].join("\n"),
);
