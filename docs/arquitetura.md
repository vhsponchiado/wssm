# Arquitetura

Visão geral de como o WSSM está organizado, para quem vai mexer no código.

## Visão geral

```mermaid
flowchart LR
    subgraph Navegador
        WEB[Frontend React<br/>apps/web]
    end
    subgraph Servidor["Processo Node.js (apps/api)"]
        direction TB
        GUARD[AccessGuard<br/>cookie + origem]
        AUTH[auth]
        STK[stickers]
        WA[whatsapp]
        EVT[events]
        FF[[FFmpeg]]
    end
    DISK[(DATA_DIR<br/>auth/ + activity/)]
    TMP[(tmp/<br/>figurinhas preparadas)]
    WHATS((WhatsApp))

    WEB -- "/api/v1 (HTTP + SSE)" --> GUARD
    GUARD --> AUTH & STK & WA
    STK --> FF
    STK --> TMP
    STK --> WA
    WA <--> WHATS
    WA --> DISK
    WA & STK --> EVT
    EVT --> DISK
```

É um **monorepo com npm workspaces**:

| Pasta | Stack | Papel |
| --- | --- | --- |
| `apps/api` | NestJS 12 com adapter Fastify, ESM, Zod | API, conversão de mídia, sessão do WhatsApp |
| `apps/web` | Vite 8, React 19, Tailwind v4, TanStack Query, Motion | Interface do visitante e painel do admin |

Em produção, **um único processo** serve as duas coisas: a API em `/api/v1` e o frontend compilado no resto das rotas.

## Módulos da API

```
apps/api/src/
├── main.ts              Sobe o servidor e imprime os endereços
├── bootstrap.ts         Monta o app: Fastify, cookies, multipart, estáticos, Scalar
├── app.module.ts        Junta os módulos e o rate limit global
├── config/              Lê e valida o .env com Zod
├── access/              Sessões, login de admin, AccessGuard e o decorator @Access
├── stickers/            Upload, conversão (convert.ts) e envio
├── whatsapp/            Cliente plogme, conexão, pareamento e diagnóstico do áudio
├── events/              Log de atividade (SQLite) e stream SSE
├── health/              GET /health
└── common/              FFmpeg, caminhos, filtro de erros, pipe do Zod
```

## Controle de acesso

Todo pedido passa pelo `AccessGuard` (`access/access.guard.ts`), registrado como guard global:

1. Se houver cabeçalho `Origin`, ele precisa bater com o `Host` ou estar em `ALLOWED_ORIGINS`.
2. Procura a sessão pelo cookie `wssm_session`.
3. Se a rota é de visitante e não há sessão, cria uma.
4. Compara o papel da sessão com o nível exigido pela rota.

O nível de cada rota é declarado com `@Access("public" | "friend" | "admin")`. **Uma rota sem o decorator exige admin.** Ou seja, esquecer o decorator fecha a rota em vez de abrir.

Ainda sobre segurança:

- A senha de admin é comparada com `timingSafeEqual` sobre o SHA-256, para não vazar informação pelo tempo de resposta.
- O id da sessão tem 32 bytes aleatórios e muda a cada login.
- Cada figurinha guarda o id da sessão dona. Outra sessão não consegue ouvir nem enviar.
- O FFmpeg só aceita arquivos locais (`-protocol_whitelist file`) e uma lista fechada de formatos de entrada, para que uma mídia maliciosa não faça ele abrir URLs ou formatos exóticos.

## Pipeline da figurinha

```mermaid
flowchart TD
    A[Upload multipart<br/>media + audio?] --> B{Imagem ou<br/>animação?}
    B -- imagem --> C[WebP estático 512×512<br/>qualidade 80 → 30<br/>até caber em 100 KB]
    B -- vídeo/GIF --> D[WebP animado 512×512<br/>até 10 s<br/>qualidade e fps caindo<br/>até caber em 500 KB]
    C & D --> E{Tem som?}
    E -- áudio enviado --> F[Ogg Opus mono<br/>48 kHz · 64 kbps · até 10 s]
    E -- som do vídeo --> F
    E -- nenhum --> G[Figurinha muda + aviso]
    F & G --> H[Guarda em tmp por 30 min<br/>devolve id + prévia]
    H --> I[POST /stickers/:id/send]
    I --> J[Confere o número no WhatsApp]
    J --> K[Envia figurinha com áudio]
```

Detalhes da conversão (`stickers/convert.ts`):

- A imagem é redimensionada para caber em 512 × 512 **sem distorcer**. O espaço que sobra é preenchido com branco.
- A qualidade vai caindo em etapas até o arquivo caber no limite do WhatsApp. Se nem assim couber, a figurinha é gerada e um aviso vai em `warnings`.
- Vídeos e áudios mais longos que 10 segundos são cortados, com aviso.
- No máximo 2 conversões rodam ao mesmo tempo e cada chamada ao FFmpeg tem timeout de 2 minutos.

## Sessão do WhatsApp

- A conexão usa o [plogme](https://www.npmjs.com/package/plogme), um fork do Baileys, que fala o protocolo do WhatsApp Web.
- Existe **uma conexão por processo**. Ao iniciar, se houver credenciais em `DATA_DIR/auth`, a API reconecta sozinha.
- Mudanças de estado (QR, conectando, conectado) e mensagens de atividade são publicadas pelo `EventsService`. O painel de admin recebe tudo por SSE em `/whatsapp/events`.
- As últimas 30 mensagens de atividade ficam em `DATA_DIR/activity/events.sqlite` (SQLite nativo do Node).

## O que vive onde

| Dado | Onde | Sobrevive a reinício? |
| --- | --- | --- |
| Credenciais do WhatsApp | `DATA_DIR/auth/` | ✅ sim |
| Histórico de atividade (30 itens) | `DATA_DIR/activity/events.sqlite` | ✅ sim |
| Sessões de login | Memória | ❌ não |
| Figurinhas preparadas | Pasta temporária do sistema + memória | ❌ não (expiram em 30 min) |

Como sessões e figurinhas ficam na memória, **não dá para rodar mais de uma instância** atrás de um load balancer: uma figurinha criada na instância A não existe na B. E duas instâncias com a mesma conta de WhatsApp derrubariam uma à outra.

## Frontend

```
apps/web/src/
├── app/            Rotas, layout (header, logo, telas de erro)
├── features/
│   ├── stickers/   Fluxo em 3 etapas e prévia tocável
│   ├── whatsapp/   Painel do admin (QR, pareamento, atividade via SSE)
│   └── access/     Sessão, login e logout (TanStack Query)
├── components/     UI no estilo shadcn/ui, ilustrações, LogoMark
└── lib/api.ts      fetch + upload com progresso, sempre em /api/v1
```

- A sessão é consultada a cada 15 s. Se a API responder `404` nessa consulta, o app entende que a aba está com uma versão antiga (depois de um deploy) e pede para recarregar.
- Toda resposta da API passa por um schema Zod antes de chegar nos componentes.

## Testes

Os testes ficam em `apps/api/test` e usam Vitest com `app.inject` do Fastify, sem abrir porta. Eles rodam com `NODE_ENV=test` e um `DATA_DIR` temporário, para **nunca** tocar na sessão real do WhatsApp.
