# Problemas comuns

## A API não sobe

**`Configure ADMIN_PASSWORD com pelo menos 24 caracteres.`**
A senha é obrigatória e precisa ser forte em produção ou quando `HOST` não é `localhost`. Gere uma com:

```sh
node -e 'console.log(require("node:crypto").randomBytes(24).toString("hex"))'
```

**`HOST deve ser localhost ou um endereço IP, sem protocolo`**
Use `localhost`, `127.0.0.1` ou `0.0.0.0`. Não use `http://…` nem um nome de domínio.

**`A porta em HOST precisa ser igual a PORT`**
Se você escreveu `HOST="localhost:3000"`, a `PORT` precisa ser `3000`. O mais simples é tirar a porta do `HOST`.

**`EADDRINUSE`**
Outra coisa já está usando a porta. Mude `PORT` ou encerre o outro processo (`lsof -i :3000` mostra quem é).

## O site

**Tela em branco depois de `npm run build`**
O servidor estava rodando enquanto você compilou. Ele só conhece os arquivos que existiam quando subiu. **Reinicie o servidor** (`npm start`).

**Tela "App atualizado"**
O WSSM foi atualizado enquanto a aba estava aberta. Clique em **Recarregar página**.

**Tela "Servidor indisponível"**
O navegador não consegue falar com a API. Confira se ela está rodando (`curl http://localhost:3000/api/v1/health`). Em modo dev, use o endereço do Vite (5173) e deixe a API ligada na 3000.

**`403 Origem não autorizada`**
A página foi aberta por um endereço diferente do que a API espera, ou é outro site chamando a API. Abra pelo endereço certo ou adicione a origem em `ALLOWED_ORIGINS`. Atrás de proxy, confira se o cabeçalho `Host` original está sendo repassado.

## Conversão

**`Não achei o FFmpeg`**
O binário do `ffmpeg-static` não foi baixado. Rode `npm install` de novo ou coloque um executável do FFmpeg em `apps/api/bin/`. O `/api/v1/health` mostra se ele foi encontrado.

**`Conversões ocupadas. Tente de novo em instantes.` (429)**
Já há 2 conversões rodando, ou 100 figurinhas guardadas. Espere alguns segundos.

**`Cada arquivo deve ter até 80 MB.` (413)**
Reduza o arquivo. A figurinha usa só os primeiros 10 segundos e sai em 512 × 512, então dá para cortar e diminuir o vídeo antes sem perder nada.

**Aviso "ficou com X KB (limite 500 KB). Pode ser recusada."**
Mesmo na menor qualidade, a animação não coube no limite do WhatsApp. Use um vídeo mais curto ou com menos movimento.

**Aviso "Sem faixa de áudio"**
A mídia não tem som e nenhum áudio foi enviado. Adicione um arquivo de áudio na etapa **Som**.

## WhatsApp

**O QR Code não aparece**
Confira se está logado como admin e veja a lista de atividade no painel. Atrás de proxy, o SSE precisa estar sem buffer (veja [Deploy](deploy.md#atrás-de-um-proxy-reverso)).

**Preciso ler o QR Code de novo a cada deploy**
A pasta `DATA_DIR` não está num volume persistente. Monte um volume em `/app/data`.

**`O WhatsApp não encontrou uma conta para esse número.`**
O número não tem WhatsApp ou está sem o DDI. Use o formato `55` + DDD + número, por exemplo `5511987654321`.

**`Falha ao enviar. Confira a conexão do WhatsApp.`**
A conta caiu ou foi desconectada pelo celular. Abra o `/admin` e conecte de novo. Como admin, você vê a mensagem de erro completa.

**A conta foi banida**
É um risco de qualquer cliente não oficial. Use sempre um número dedicado e evite mandar muitas mensagens para quem não tem o seu número salvo.

## Testes

**Os testes mexeram na minha sessão do WhatsApp**
Não deveriam mais: eles rodam com um `DATA_DIR` temporário (veja `apps/api/vitest.config.ts`). Se você criar um teste novo que sobe o app, mantenha essa configuração.
