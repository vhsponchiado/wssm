# Guia de integração

Como mandar figurinhas com som pelo WSSM a partir do seu sistema: um bot, um backend, um script, uma automação.

## Antes de começar

- O WSSM precisa estar rodando e com o **WhatsApp conectado** pelo `/admin`. Confira chamando `GET /api/v1/auth/me` e vendo se `whatsappConnected` é `true`.
- **Integre a partir do servidor**, não do navegador de outro site. Veja [Chamando pelo navegador](#chamando-pelo-navegador-de-outro-domínio) para o motivo.

## O fluxo em 3 chamadas

```mermaid
sequenceDiagram
    participant S as Seu sistema
    participant W as WSSM
    S->>W: GET /api/v1/auth/me
    W-->>S: Set-Cookie: wssm_session=…
    S->>W: POST /api/v1/stickers (media, audio)
    W-->>S: 201 { id, preview, audioUrl }
    S->>W: POST /api/v1/stickers/{id}/send { to }
    W-->>S: 200 { jid, results }
```

1. **Pegue uma sessão.** Guarde o cookie `wssm_session` e mande ele em todas as chamadas seguintes.
2. **Crie a figurinha.** Mande a mídia (e o áudio, se quiser) e guarde o `id`.
3. **Envie.** Use o `id` no caminho e o número com DDI no corpo. Faça isso em até 30 minutos.

Pode reaproveitar o mesmo `id` para mandar a mesma figurinha a vários números.

## curl

```sh
BASE=http://localhost:3000/api/v1

# 1. Sessão
curl -s -c jar.txt $BASE/auth/me

# 2. Figurinha (o áudio é opcional)
ID=$(curl -s -b jar.txt \
  -F media=@examples/figurinha.png \
  -F audio=@examples/som.mp3 \
  $BASE/stickers | node -p 'JSON.parse(require("fs").readFileSync(0)).id')

# 3. Envio
curl -s -b jar.txt \
  -H 'Content-Type: application/json' \
  -d '{"to":"5511987654321"}' \
  $BASE/stickers/$ID/send
```

## Node.js / TypeScript

Funciona no Node 18+ sem dependências (usa `fetch`, `FormData` e `Blob` nativos).

```ts
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

export class WssmClient {
  private cookie = "";

  constructor(private readonly baseUrl = "http://localhost:3000/api/v1") {}

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!this.cookie && path !== "/auth/me") await this.session();
    const response = await fetch(this.baseUrl + path, {
      ...init,
      headers: { ...init.headers, cookie: this.cookie },
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0];
    const body = await response.json();
    if (!response.ok) throw new Error(`WSSM ${response.status}: ${body.error}`);
    return body as T;
  }

  session() {
    return this.call<{ role: string; whatsappConnected: boolean }>("/auth/me");
  }

  async createSticker(mediaPath: string, audioPath?: string) {
    const form = new FormData();
    form.append("media", new Blob([await readFile(mediaPath)]), basename(mediaPath));
    if (audioPath) form.append("audio", new Blob([await readFile(audioPath)]), basename(audioPath));
    return this.call<{ id: string; hasAudio: boolean; warnings: string[] }>("/stickers", { method: "POST", body: form });
  }

  send(id: string, to: string, alsoSilent = false) {
    return this.call<{ jid: string }>(`/stickers/${encodeURIComponent(id)}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, alsoSilent }),
    });
  }
}

// Uso
const wssm = new WssmClient();
const { whatsappConnected } = await wssm.session();
if (!whatsappConnected) throw new Error("Conecte o WhatsApp em /admin primeiro.");

const sticker = await wssm.createSticker("examples/figurinha.png", "examples/som.mp3");
sticker.warnings.forEach((w) => console.warn(w));
await wssm.send(sticker.id, "5511987654321");
```

## Python

Com [`requests`](https://pypi.org/project/requests/). O `Session` guarda o cookie sozinho.

```python
import requests

BASE = "http://localhost:3000/api/v1"
http = requests.Session()

me = http.get(f"{BASE}/auth/me").json()
if not me["whatsappConnected"]:
    raise SystemExit("Conecte o WhatsApp em /admin primeiro.")

with open("examples/figurinha.png", "rb") as media, open("examples/som.mp3", "rb") as audio:
    sticker = http.post(f"{BASE}/stickers", files={"media": media, "audio": audio}).json()

result = http.post(f"{BASE}/stickers/{sticker['id']}/send", json={"to": "5511987654321"})
result.raise_for_status()
print(result.json()["jid"])
```

## Entrando como admin

Uma integração interna e de confiança pode fazer login como admin. Isso traz duas vantagens:

- **Mensagens de erro reais**, em vez das genéricas ("Falha ao converter a mídia").
- **Envio para JIDs**, como grupos (`1203…@g.us`), além de números.

```sh
curl -s -c jar.txt -H 'Content-Type: application/json' \
  -d '{"password":"sua-admin-password"}' \
  http://localhost:3000/api/v1/auth/login
```

Guarde a senha num cofre de segredos, nunca no código.

## Dicas

- **Trate o `429`.** Ele vem quando você passa de 8 criações ou envios por minuto, ou quando o servidor já está convertendo 2 figurinhas. Espere alguns segundos e tente de novo.
- **Sessões vivem 8 horas e somem quando o WSSM reinicia.** Se receber `400 "Prepare a figurinha antes de enviar"` para um `id` que você acabou de criar, pegue uma sessão nova e refaça o fluxo.
- **Leia o `warnings`.** Ele avisa quando o vídeo foi cortado em 10 s, quando a figurinha passou do tamanho recomendado ou quando ficou sem som.
- **Veja a [Referência da API](api.md)** para todos os campos e códigos de erro.

## Chamando pelo navegador de outro domínio

Do jeito que está, **um site em outro domínio não consegue chamar o WSSM direto do navegador**, por três motivos:

1. A API não envia cabeçalhos CORS, então o navegador bloqueia a resposta.
2. O cookie é `SameSite=Strict`, então o navegador não manda ele em chamadas vindas de outro site.
3. Origens fora de `ALLOWED_ORIGINS` recebem `403`.

O caminho recomendado é o seu **backend** chamar o WSSM. Se você realmente precisar de chamadas pelo navegador, vai ter que mudar o código:

- registrar o `@fastify/cors` (já instalado) em `apps/api/src/bootstrap.ts`, com `origin` igual à lista de `ALLOWED_ORIGINS` e `credentials: true`;
- trocar o cookie para `SameSite=None; Secure` em `apps/api/src/access/access.service.ts`, o que exige HTTPS;
- colocar a origem do seu site em `ALLOWED_ORIGINS`.

Pense bem antes: isso amplia o que outros sites conseguem fazer com a conta de WhatsApp conectada.
