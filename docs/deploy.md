# Deploy

O WSSM roda em qualquer lugar que execute um container Docker com disco persistente: uma VPS, Fly.io, Render, Coolify, Kubernetes etc.

## Requisitos do ambiente

O WSSM mantém uma conexão aberta o tempo todo com o WhatsApp e guarda a sessão em disco. Por isso o ambiente precisa de:

| Requisito | Motivo |
| --- | --- |
| **Processo sempre ligado** | Serverless (Vercel, Lambda, Cloud Functions) não serve: a conexão com o WhatsApp cairia a cada requisição. |
| **Uma única instância** | Sessões e figurinhas ficam na memória. Além disso, duas instâncias com a mesma conta derrubam uma à outra. |
| **Disco persistente** em `/app/data` | Sem ele, cada deploy apaga a sessão e é preciso ler o QR Code de novo. |
| **HTTPS** | Em produção, o cookie de sessão é `Secure` e só trafega por HTTPS. |

## Docker

O `Dockerfile` compila a API e o frontend, instala o FFmpeg do sistema, roda como usuário sem privilégios (`node`) e já tem `HEALTHCHECK` em `/api/v1/health`.

```sh
docker build -t wssm .

docker run -d --name wssm \
  -p 3000:3000 \
  -e ADMIN_PASSWORD="$(node -e 'console.log(require("node:crypto").randomBytes(24).toString("hex"))')" \
  -v wssm-data:/app/data \
  --restart unless-stopped \
  wssm
```

A imagem já define `NODE_ENV=production`, `HOST=0.0.0.0`, `PORT=3000` e `DATA_DIR=/app/data`. Guarde a senha gerada: é ela que abre o `/admin`.

## Docker Compose

```yaml
services:
  wssm:
    build: .
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:3000"   # só o proxy reverso enxerga a porta
    environment:
      ADMIN_PASSWORD: ${ADMIN_PASSWORD:?defina ADMIN_PASSWORD}
      TRUST_PROXY: "true"
    volumes:
      - wssm-data:/app/data

volumes:
  wssm-data:
```

```sh
ADMIN_PASSWORD=uma-senha-com-24-ou-mais-caracteres docker compose up -d
```

## Atrás de um proxy reverso

Em produção, coloque um proxy (nginx, Caddy, Traefik) na frente para cuidar do HTTPS. Três cuidados:

1. **Ligue `TRUST_PROXY=true`** no WSSM. Sem isso, todo mundo parece vir do IP do proxy e divide o mesmo limite de requisições.
2. **Libere uploads grandes.** Cada envio pode ter dois arquivos de até 80 MB.
3. **Não bufferize o SSE**, senão o painel de admin não recebe o QR Code nem a atividade em tempo real.

### nginx

```nginx
server {
    listen 443 ssl;
    server_name figurinhas.exemplo.com;
    # ssl_certificate e ssl_certificate_key aqui

    client_max_body_size 170m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api/v1/whatsapp/events {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
        proxy_read_timeout 1h;
    }
}
```

O `Host` original precisa chegar ao WSSM. A checagem de origem compara o cabeçalho `Origin` com ele.

### Caddy

```
figurinhas.exemplo.com {
    request_body {
        max_size 170MB
    }
    reverse_proxy 127.0.0.1:3000 {
        flush_interval -1
    }
}
```

O Caddy cuida do HTTPS sozinho e repassa o `Host` por padrão.

## Depois do deploy

1. Abra `https://seu-dominio/api/v1/health` e confira se `ffmpeg.available` é `true`.
2. Entre em `/admin` e conecte o WhatsApp.
3. Mande uma figurinha de teste para você mesmo.

Quem estiver com o site aberto durante um deploy vê a tela **App atualizado** e só precisa recarregar a página.

## Checklist

- [ ] `ADMIN_PASSWORD` com **24 caracteres ou mais**, guardada num cofre de senhas
- [ ] Volume persistente montado em **`/app/data`**
- [ ] **Uma única instância** (sem autoescala horizontal)
- [ ] **HTTPS** na frente
- [ ] `TRUST_PROXY=true` se houver proxy reverso
- [ ] Limite de upload do proxy em **170 MB** ou mais
- [ ] SSE sem buffer em `/api/v1/whatsapp/events`
- [ ] Conta de WhatsApp **dedicada**, nunca a principal
