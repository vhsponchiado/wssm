# Referência da API

Todas as rotas ficam sob **`/api/v1`** e são organizadas por recurso: `auth`, `stickers` e `whatsapp`.

Com `DOCS_ENABLED=true` (o padrão fora de produção), há também uma referência interativa em **`/api/docs`** e o OpenAPI em `/api/docs/openapi.json`.

- [Autenticação e sessão](#autenticação-e-sessão)
- [Formato das respostas](#formato-das-respostas)
- [Limites](#limites)
- [auth](#auth): `me`, `login`, `logout`
- [stickers](#stickers): criar, ouvir, enviar
- [whatsapp](#whatsapp): status, eventos, conexão, pareamento
- [health](#health)

## Autenticação e sessão

Não existe API key. A API usa um **cookie de sessão** chamado `wssm_session`:

- É `httpOnly`, `SameSite=Strict` e `Path=/`. Em produção, também é `Secure`, então só trafega por HTTPS.
- Dura **8 horas** e fica na memória do servidor. Um reinício derruba todas as sessões.
- Uma rota de **visitante** cria a sessão sozinha, se ainda não houver uma. Por isso o primeiro passo de qualquer integração é `GET /api/v1/auth/me`.
- O **login de admin** troca a sessão atual por uma nova, com outro id.

Cada rota tem um nível mínimo de acesso:

| Nível | Quem passa |
| --- | --- |
| `público` | Qualquer um, mesmo sem cookie |
| `visitante` | Qualquer um. Se não houver sessão, ela é criada na hora. |
| `admin` | Só quem fez login com a `ADMIN_PASSWORD` |

**Checagem de origem.** Se a requisição tiver o cabeçalho `Origin` (navegadores sempre mandam em chamadas `POST` e entre sites), ele precisa ser a própria origem do site ou estar em `ALLOWED_ORIGINS`. Do contrário, a resposta é `403`. Chamadas de servidor normalmente não mandam `Origin` e passam direto.

Todas as respostas protegidas vêm com `Cache-Control: no-store`.

## Formato das respostas

Respostas de sucesso trazem `"ok": true` e os dados no mesmo nível:

```json
{ "ok": true, "role": "friend", "whatsappConnected": true }
```

Erros sempre seguem este formato:

```json
{ "ok": false, "error": "Informe o número de destino com DDI." }
```

| Status | Quando |
| --- | --- |
| `400` | Corpo inválido, figurinha não encontrada ou número sem conta no WhatsApp |
| `401` | Rota de admin sem sessão, ou senha errada no login |
| `403` | Origem não autorizada, ou visitante tentando rota de admin |
| `404` | Rota ou áudio não encontrado |
| `409` | A mesma figurinha já está sendo enviada |
| `413` | Arquivo com mais de 80 MB |
| `416` | `Range` inválido no áudio |
| `429` | Limite de requisições atingido, ou o servidor já está com 2 conversões em andamento |
| `500` | Falha na conversão ou no envio. Para visitantes, a mensagem é genérica. Para admins, vem o erro real. |

## Limites

| Limite | Valor |
| --- | --- |
| Requisições em geral | 240 por minuto, por IP |
| Criar ou enviar figurinha | 8 por minuto, por IP |
| Tentativas de login | 5 por minuto, por IP |
| Tamanho de cada arquivo | 80 MB (até 2 arquivos por envio) |
| Corpo JSON | 2 MB |
| Conversões simultâneas | 2 no servidor inteiro |
| Figurinhas guardadas | 100 no servidor inteiro, cada uma por 30 minutos |
| Duração usada da mídia e do áudio | 10 segundos |

Atrás de um proxy reverso, ligue `TRUST_PROXY=true`. Sem isso, todo mundo parece vir do IP do proxy e divide o mesmo limite.

---

## auth

### `GET /auth/me`

**Acesso:** visitante

Cria a sessão, se preciso, e informa quem você é.

```json
{ "ok": true, "role": "friend", "whatsappConnected": true }
```

`role` é `friend` (visitante) ou `admin`.

### `POST /auth/login`

**Acesso:** público · **Limite:** 5/min

Entra como administrador.

```json
{ "password": "sua-admin-password" }
```

Resposta `200`, com um novo cookie `wssm_session`:

```json
{ "ok": true, "role": "admin" }
```

Senha errada: `401`.

### `POST /auth/logout`

**Acesso:** público

Encerra a sessão e apaga o cookie.

```json
{ "ok": true }
```

---

## stickers

### `POST /stickers`

**Acesso:** visitante · **Limite:** 8/min

Converte a mídia em figurinha. O corpo é `multipart/form-data`:

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| `media` | sim | Imagem (JPG, PNG, BMP, TIFF, WebP), GIF ou vídeo (MP4, MOV, WebM, MKV, AVI, 3GP) |
| `audio` | não | Áudio (MP3, WAV, OGG, FLAC, AAC/M4A). Substitui o som do vídeo. |

Resposta `201`:

```json
{
  "ok": true,
  "id": "98fde7e6-53df-4fad-bbc5-f30e967f243c",
  "isAnimated": false,
  "stickerBytes": 12942,
  "audioSeconds": 1.61,
  "hasAudio": true,
  "warnings": [],
  "preview": "data:image/webp;base64,UklGR…",
  "audioUrl": "/api/v1/stickers/98fde7e6-53df-4fad-bbc5-f30e967f243c/audio"
}
```

| Campo | Descrição |
| --- | --- |
| `id` | Use nas próximas chamadas. Vale por 30 minutos e só para a sessão que criou. |
| `isAnimated` | `true` se a figurinha tem mais de um quadro |
| `stickerBytes` | Tamanho do WebP gerado |
| `audioSeconds` / `hasAudio` | Duração do som e se a figurinha tem som |
| `warnings` | Avisos em texto (ex.: vídeo cortado em 10 s, figurinha acima do limite de tamanho, sem áudio) |
| `preview` | A figurinha em WebP, como data URL, pronta para um `<img>` |
| `audioUrl` | Caminho do áudio da prévia, ou `null` se não houver som |

### `GET /stickers/:id/audio`

**Acesso:** visitante (só a sessão dona da figurinha)

Devolve o áudio da prévia em **Ogg Opus** (`audio/ogg`). Aceita o cabeçalho `Range`, então funciona direto em um `<audio>`.

`404` se a figurinha não existe, expirou, é de outra sessão ou não tem som.

### `POST /stickers/:id/send`

**Acesso:** visitante (só a sessão dona da figurinha) · **Limite:** 8/min

Envia a figurinha pela conta de WhatsApp conectada.

```json
{ "to": "5511987654321", "alsoSilent": false }
```

| Campo | Descrição |
| --- | --- |
| `to` | Número de destino **com DDI**. Para visitantes, precisa ter de 8 a 15 dígitos (pode ter `+`, espaços, parênteses e hífens). Admins podem mandar também um JID (ex.: um grupo). |
| `alsoSilent` | Opcional. Se `true`, envia antes uma cópia sem som. |

Resposta `200`:

```json
{
  "ok": true,
  "jid": "5511987654321@s.whatsapp.net",
  "results": [
    { "kind": "sound", "proto": { "hasStickerMessage": true, "hasAudioMessage": true } }
  ]
}
```

`results` traz uma entrada por mensagem enviada (`silent` e/ou `sound`) com um resumo técnico da mensagem. "Enviado" aqui quer dizer que o WhatsApp aceitou a mensagem. A entrega no aparelho de destino ainda não está confirmada.

Erros comuns: `400` se a figurinha não existe ou o número não tem WhatsApp, `409` se ela já está sendo enviada, `500` se o WhatsApp está desconectado.

---

## whatsapp

Todas as rotas desta seção exigem **admin**.

### `GET /whatsapp/status`

Estado atual da conexão.

```json
{
  "ok": true,
  "connection": "open",
  "qrDataUrl": null,
  "pairingCode": null,
  "selfJid": "5511…@s.whatsapp.net",
  "lastError": null,
  "hasAuth": true,
  "ffmpeg": { "available": true }
}
```

| Campo | Descrição |
| --- | --- |
| `connection` | `disconnected`, `connecting`, `qr` (esperando a leitura) ou `open` (conectado) |
| `qrDataUrl` | QR Code como imagem PNG em data URL, quando `connection` é `qr` |
| `pairingCode` | Código de pareamento formatado, se foi pedido |
| `selfJid` | Conta conectada |
| `hasAuth` | Se existem credenciais salvas em `DATA_DIR/auth` |

### `GET /whatsapp/events`

Stream **Server-Sent Events** para acompanhar tudo em tempo real.

| Evento | Dados |
| --- | --- |
| `status` | O mesmo objeto de `/whatsapp/status`. O primeiro evento traz também `history`, com os últimos 30 registros de atividade. |
| `log` | `{ "t": "2026-12-04T16:16:20.000Z", "message": "Figurinha estática pronta…" }` |
| `ping` | Enviado a cada 25 s para manter a conexão aberta |

```js
const events = new EventSource("/api/v1/whatsapp/events", { withCredentials: true });
events.addEventListener("status", (e) => console.log(JSON.parse(e.data)));
events.addEventListener("log", (e) => console.log(JSON.parse(e.data).message));
```

### `POST /whatsapp/connect`

Inicia a conexão. Se não houver sessão salva, um QR Code chega pelo evento `status`. Responde com o estado atual.

### `POST /whatsapp/pairing-code`

Alternativa ao QR Code: gera um código para digitar no celular.

```json
{ "phone": "5511987654321" }
```

```json
{ "ok": true, "code": "ABCD1234", "pretty": "ABCD-1234", "connection": "connecting" }
```

### `POST /whatsapp/disconnect`

Desconecta a conta e **apaga as credenciais salvas**. Para conectar de novo, é preciso ler outro QR Code.

---

## health

### `GET /health`

**Acesso:** público

```json
{ "ok": true, "uptime": 120, "ffmpeg": { "available": true } }
```

Use em healthchecks. O `Dockerfile` já usa esta rota.
