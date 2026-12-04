// Gera os prints do README usando o Chrome headless (DevTools Protocol).
// Percorre o fluxo com os arquivos de examples/, mas NUNCA clica em "Enviar".
//
// Uso: com o app rodando em http://localhost:3000 (npm run build && npm start),
//   npm run screenshots
// Variáveis opcionais: BASE_URL, CHROME (caminho do executável).
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, ".github/assets/screenshots");
const media = join(root, "examples/figurinha.png");
const audio = join(root, "examples/som.mp3");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CHROME = process.env.CHROME ?? {
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  win32: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
}[process.platform] ?? "google-chrome";
const PORT = 9333;

mkdirSync(outDir, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "wssm-shots-"));
const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`, "--window-size=1280,900", "about:blank",
], { stdio: "ignore" });
const exited = new Promise((r) => chrome.once("exit", r));
async function cleanup() {
  chrome.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { await sleep(250); }
}
if (!targets) { await cleanup(); throw new Error(`Não consegui abrir o Chrome em ${CHROME}. Defina a variável CHROME.`); }

const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}) => new Promise((ok, fail) => {
  const id = ++seq;
  pending.set(id, (m) => (m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
const waitFor = async (expression, timeout = 20000) => {
  for (const end = Date.now() + timeout; Date.now() < end; await sleep(150)) if (await evaluate(expression)) return;
  throw new Error(`Tempo esgotado esperando: ${expression}`);
};
const clickText = (text) => evaluate(`[...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)})).click(), true`);
const viewport = (width, height, deviceScaleFactor = 2, mobile = false) =>
  send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile });
async function shot(name, { full = false } = {}) {
  await sleep(700);
  const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full });
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(data, "base64"));
  console.log(`salvo: ${name}.png`);
}
async function setFile(path) {
  const { root: doc } = await send("DOM.getDocument", { depth: -1, pierce: true });
  const { nodeIds } = await send("DOM.querySelectorAll", { nodeId: doc.nodeId, selector: 'input[type="file"]' });
  await send("DOM.setFileInputFiles", { nodeId: nodeIds.at(-1), files: [path] });
}
async function goto(path) {
  await send("Page.navigate", { url: BASE + path });
  await waitFor(`document.readyState === "complete" && !!document.querySelector("header")`);
  await evaluate(`document.fonts.ready.then(() => true)`);
}

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");

  await viewport(1280, 900);
  await goto("/");
  await shot("01-inicio");

  await setFile(media);
  await waitFor(`document.body.innerText.includes("figurinha.png")`);
  await clickText("Continuar");
  await sleep(400);
  await setFile(audio);
  await waitFor(`document.body.innerText.includes("som.mp3")`);
  await shot("02-midia-e-som");

  await clickText("Gerar figurinha");
  await waitFor(`!!document.querySelector('input[inputmode="tel"]')`, 60000);
  // Número fictício, só para o print. Nada é enviado.
  await evaluate(`(() => {
    const input = document.querySelector('input[inputmode="tel"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "11987654321");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.blur();
    return true;
  })()`);
  await shot("03-previa-e-envio");

  await viewport(390, 844, 3, true);
  await evaluate(`window.scrollTo(0, 0), true`);
  await shot("05-mobile", { full: true });

  await viewport(1280, 760);
  await goto("/admin");
  await waitFor(`document.body.innerText.includes("Área do administrador")`);
  await shot("04-admin-login");
} finally {
  ws.close();
  await cleanup();
}
