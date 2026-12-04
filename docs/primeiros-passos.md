# Primeiros passos

Este guia leva do zero até a primeira figurinha enviada.

## Pré-requisitos

- **Node.js 26** ou mais novo (`node -v` para conferir)
- **npm**, que já vem com o Node. O projeto usa workspaces.
- Uma **conta de WhatsApp dedicada** para os testes. Não use o seu número principal: o WSSM usa um cliente não oficial e a conta pode ser banida.

Não precisa instalar o FFmpeg. O pacote `ffmpeg-static` baixa o binário certo para o seu sistema durante o `npm install`.

## 1. Instalar

```sh
git clone <url-do-repositório> wssm
cd wssm
cp .env.example .env
npm install
```

Abra o `.env` e defina uma `ADMIN_PASSWORD`. Para rodar localmente, qualquer senha serve. Para gerar uma senha forte:

```sh
node -e 'console.log(require("node:crypto").randomBytes(24).toString("hex"))'
```

As outras variáveis já vêm com valores bons para desenvolvimento. Todas estão explicadas em [Configuração](configuracao.md).

## 2. Rodar

Há dois jeitos de rodar.

### Modo desenvolvimento (recomendado para mexer no código)

```sh
npm run dev
```

Sobe dois processos com hot reload:

| Processo | Endereço |
| --- | --- |
| Frontend (Vite) | http://localhost:5173 |
| API (NestJS) | http://localhost:3000 |

O Vite repassa as chamadas de `/api` para a API, então use sempre o endereço **5173** no navegador.

### Produção local

```sh
npm run build
npm start
```

Um único processo serve a API e o frontend compilado em **http://localhost:3000**.

Quando subir, o terminal mostra os endereços:

```
WSSM API rodando em http://localhost:3000 (development)
  Interface   http://localhost:3000/
  Admin       http://localhost:3000/admin
  Health      http://localhost:3000/api/v1/health
  Docs        http://localhost:3000/api/docs
```

## 3. Conectar o WhatsApp

1. Abra **`/admin`** e entre com a `ADMIN_PASSWORD`.
2. Clique em **Conectar**. Um QR Code aparece.
3. No celular, abra **WhatsApp › Configurações › Aparelhos conectados › Conectar um aparelho** e escaneie o QR.

Se a câmera não for uma opção, use o **código de pareamento**: digite no painel o número da conta com DDI (ex.: `5511987654321`), clique em **Gerar** e digite o código no celular, em *Conectar com número de telefone*.

A sessão fica salva em `apps/api/data/auth/`. Quando o servidor reinicia, ele reconecta sozinho.

## 4. Enviar a primeira figurinha

1. Na página inicial, arraste uma imagem ou vídeo. Para testar, use [`examples/figurinha.png`](../examples/figurinha.png).
2. Clique em **Continuar** e, se quiser, adicione um som. Para testar, use [`examples/som.mp3`](../examples/som.mp3).
3. Clique em **Gerar figurinha**. Toque na prévia para ouvir.
4. Digite o número de destino com DDD e clique em **Enviar figurinha**.

## Comandos úteis

| Comando | O que faz |
| --- | --- |
| `npm run dev` | API e frontend com hot reload |
| `npm run build` | Compila a API (`apps/api/dist`) e o frontend (`apps/web/dist`) |
| `npm start` | Roda a versão compilada |
| `npm test` | Testes da API (Vitest). Rodam isolados, sem tocar na sessão real. |
| `npm run typecheck` | Checa os tipos da API e do frontend |
| `npm run lint` | ESLint no frontend |
| `npm run screenshots` | Regera os prints do README (precisa do app rodando e do Chrome instalado) |

## Próximos passos

- Vai integrar com outro sistema? Leia o [Guia de integração](integracao.md).
- Vai publicar? Leia o guia de [Deploy](deploy.md).
- Algo deu errado? Veja [Problemas comuns](problemas-comuns.md).
