import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      ADMIN_PASSWORD: "senha-de-teste",
      DOCS_ENABLED: "false",
      WEB_DIST: "/nonexistent",
      // Nunca use a sessão real do WhatsApp nos testes.
      DATA_DIR: mkdtempSync(join(tmpdir(), "wssm-test-")),
    },
  },
  plugins: [swc.vite({ module: { type: "es6" }, jsc: { target: "es2023", parser: { syntax: "typescript", decorators: true }, transform: { legacyDecorator: true, decoratorMetadata: true } } })],
});
