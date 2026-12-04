<div align="center">

<img src=".github/assets/logo.svg" alt="Logo do WSSM" width="112" />

# WSSM

### WhatsApp Sound Sticker Maker

**Figurinhas que _falam_.** Transforme uma imagem, GIF ou vídeo em figurinha, junte um som e envie direto para o WhatsApp.

![Node.js 26](https://img.shields.io/badge/Node.js-26-0e1624?style=flat-square&logo=nodedotjs&logoColor=a9e932)
![NestJS 12](https://img.shields.io/badge/NestJS-12-0e1624?style=flat-square&logo=nestjs&logoColor=a9e932)
![React 19](https://img.shields.io/badge/React-19-0e1624?style=flat-square&logo=react&logoColor=a9e932)
![Vite 8](https://img.shields.io/badge/Vite-8-0e1624?style=flat-square&logo=vite&logoColor=a9e932)
![FFmpeg](https://img.shields.io/badge/FFmpeg-incluso-0e1624?style=flat-square&logo=ffmpeg&logoColor=a9e932)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-a9e932?style=flat-square)

[**Primeiros passos**](docs/primeiros-passos.md) · [**API**](docs/api.md) · [**Integração**](docs/integracao.md) · [**Deploy**](docs/deploy.md) · [**Toda a documentação**](docs/README.md)

<br />

<img src=".github/assets/screenshots/03-previa-e-envio.png" alt="Tela do WSSM com a figurinha pronta, a prévia tocável e o campo de envio" width="900" />

</div>

<br />

> [!WARNING]
> O WSSM conecta no WhatsApp por um **cliente não oficial** (login por QR Code). Automatizar envios assim pode levar ao **banimento da conta**. Use sempre um número dedicado, nunca o seu número principal.

## O que ele faz

- 🖼️ **Aceita imagem, GIF ou vídeo** (até 80 MB) e converte para WebP 512 × 512, estático ou animado, já dentro do limite de tamanho do WhatsApp.
- 🔊 **Junta um som**, de um áudio separado ou do próprio vídeo, convertido para Ogg Opus.
- 👀 **Mostra uma prévia tocável** antes de enviar.
- 📲 **Envia direto para qualquer número** pela conta conectada, com opção de mandar também uma cópia sem som.
- 🔐 **Tem um painel de administrador** para conectar o WhatsApp por QR Code ou código de pareamento e acompanhar a atividade em tempo real.
- 🧩 **Tem uma API REST versionada** (`/api/v1`) para integrar com bots e outros sistemas.
- 📱 **Funciona no celular**, com interface responsiva.

## Telas

<table>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/screenshots/01-inicio.png" alt="Página inicial" />
      <p align="center"><b>1. Escolha a mídia</b><br /><sub>Arraste uma imagem ou vídeo. A prévia fica do lado.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/screenshots/02-midia-e-som.png" alt="Etapa de som" />
      <p align="center"><b>2. Adicione o som</b><br /><sub>Opcional: sem áudio, o som do vídeo é usado.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/screenshots/03-previa-e-envio.png" alt="Prévia e envio" />
      <p align="center"><b>3. Ouça e envie</b><br /><sub>Toque na prévia, informe o número e envie.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/screenshots/04-admin-login.png" alt="Login do administrador" />
      <p align="center"><b>Painel do administrador</b><br /><sub>Login por senha para conectar o WhatsApp.</sub></p>
    </td>
  </tr>
</table>

<details>
<summary><b>📱 Ver no celular</b></summary>
<br />
<div align="center"><img src=".github/assets/screenshots/05-mobile.png" alt="WSSM no celular" width="300" /></div>
</details>

## Começo rápido

Precisa de **Node.js 26**. O FFmpeg já vem junto.

```sh
cp .env.example .env     # defina a ADMIN_PASSWORD
npm install
npm run dev              # interface em http://localhost:5173
```

1. Abra **http://localhost:5173/admin**, entre com a senha e escaneie o QR Code com o WhatsApp.
2. Volte para a página inicial, escolha uma mídia e um som. Para testar, use os arquivos de [`examples/`](examples/) 🐱
3. Ouça a prévia, digite o número e envie.

Os detalhes estão em [Primeiros passos](docs/primeiros-passos.md).

## Como funciona

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    actor Visitante
    participant API as WSSM
    participant FF as FFmpeg
    participant WA as WhatsApp

    Admin->>API: Entra em /admin e pede conexão
    API-->>Admin: QR Code (tempo real, via SSE)
    Admin->>WA: Escaneia com o celular
    WA-->>API: Conta conectada

    Visitante->>API: POST /api/v1/stickers (mídia + som)
    API->>FF: WebP 512×512 + Ogg Opus
    API-->>Visitante: id + prévia tocável
    Visitante->>API: POST /api/v1/stickers/:id/send { to }
    API->>WA: Figurinha com som
```

Um **administrador** conecta uma conta de WhatsApp uma única vez. Depois disso, qualquer **visitante** do site consegue criar e enviar figurinhas por essa conta. Não há API key: cada visitante recebe um cookie de sessão `httpOnly` automaticamente. Veja a [Arquitetura](docs/arquitetura.md).

## Integrando

```sh
BASE=http://localhost:3000/api/v1
curl -c jar.txt $BASE/auth/me                                                 # 1. sessão
curl -b jar.txt -F media=@examples/gato.png -F audio=@examples/miau.mp3 \
  $BASE/stickers                                                              # 2. → { "id": "…" }
curl -b jar.txt -H 'Content-Type: application/json' \
  -d '{"to":"5511987654321"}' $BASE/stickers/<id>/send                        # 3. envia
```

O [Guia de integração](docs/integracao.md) tem um cliente pronto em **Node.js/TypeScript** e um exemplo em **Python**. A [Referência da API](docs/api.md) traz todas as rotas, respostas, erros e limites.

## Documentação

| | |
| --- | --- |
| 🚀 [Primeiros passos](docs/primeiros-passos.md) | Instalar, rodar e mandar a primeira figurinha |
| ⚙️ [Configuração](docs/configuracao.md) | Todas as variáveis do `.env` |
| 📖 [Referência da API](docs/api.md) | Rotas, respostas, erros e limites |
| 🧩 [Guia de integração](docs/integracao.md) | Exemplos em curl, Node.js e Python |
| 🏗️ [Arquitetura](docs/arquitetura.md) | Módulos, conversão, segurança e o que fica salvo |
| 🐳 [Deploy](docs/deploy.md) | Docker, Compose, nginx/Caddy e checklist |
| 🩺 [Problemas comuns](docs/problemas-comuns.md) | Sintomas e soluções |

## Estrutura do projeto

```
.
├── apps/
│   ├── api/          API em NestJS 12 (Fastify, ESM, Zod, FFmpeg, plogme)
│   └── web/          Frontend em Vite 8, React 19 e Tailwind v4
├── docs/             Documentação
├── examples/         Mídia e áudio de exemplo para testar
├── scripts/          Utilitários (npm run screenshots regera os prints)
├── .github/assets/   Logo e prints deste README
├── Dockerfile
└── LICENSE
```

## Créditos

Criado por **Vinicius Sponchiado**.

O WSSM nasceu a partir do [whatsapp-sound-sticker](https://github.com/limazia/whatsapp-sound-sticker), de Acacio de Lima, e foi reescrito em NestJS com novas ideias:

| | Projeto original | WSSM |
| --- | --- | --- |
| **Arquitetura** | Fastify, projeto único | Monorepo com API em **NestJS** e frontend separado |
| **API** | Rotas soltas (`/prepare`, `/send`, `/pair`…) | REST **versionada** (`/api/v1`) e organizada por recurso |
| **Segurança** | `API_KEY` embutida no bundle do frontend | Sessão por cookie `httpOnly` + checagem de origem |
| **Admin** | Basic Auth do navegador | Login por formulário, com limite de tentativas |
| **Experiência** | Formulário único | Fluxo em etapas, prévia em moldura de conversa e áudio tocável |
| **Deploy** | Documentado para o Railway | Qualquer host de containers, com guias de proxy reverso |
| **Documentação** | README e um guia | Guias separados de API, integração, arquitetura, deploy e problemas comuns |

## Licença

Distribuído sob a licença **MIT** © 2026 Vinicius Sponchiado. Veja o arquivo [LICENSE](LICENSE).

<div align="center">
<br />
<img src=".github/assets/logo.svg" alt="" width="40" />
<br />
<sub>Feito com 💚 e muitos miaus por Vinicius Sponchiado.</sub>
</div>
