# Configuração

O WSSM é configurado por variáveis de ambiente. Localmente, elas ficam no arquivo `.env` na raiz do projeto. Use o `.env.example` como ponto de partida.

A API valida tudo ao iniciar (com Zod). Se algo estiver errado, ela **não sobe** e mostra qual variável corrigir.

## Variáveis

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test` ou `production`. Em `production`, o cookie de sessão passa a exigir HTTPS e a documentação da API é desligada. |
| `PORT` | `3000` | Porta HTTP da API. |
| `HOST` | `localhost` | Interface onde a API escuta. Aceita `localhost` ou um IP (`127.0.0.1`, `0.0.0.0`, `::1`), sem protocolo. Em container, use `0.0.0.0`. |
| `LOG_LEVEL` | `info` | `fatal`, `error`, `warn`, `info`, `debug` ou `trace`. |
| `ADMIN_PASSWORD` | — | Senha do painel `/admin`. Veja a regra abaixo. |
| `ALLOWED_ORIGINS` | vazio | Origens extras que podem chamar a API pelo navegador, separadas por vírgula (ex.: `https://app.exemplo.com,https://admin.exemplo.com`). A origem do próprio site já é aceita. |
| `DATA_DIR` | `apps/api/data` | Pasta dos dados que precisam sobreviver a reinícios. Caminhos relativos partem de `apps/api/`, que é de onde a API roda. Em produção, monte um volume aqui. |
| `WEB_DIST` | `../web/dist` | Pasta do frontend compilado. Se ela existir, a API serve o site na mesma origem. |
| `DOCS_ENABLED` | `true` fora de produção | Liga a documentação interativa em `/api/docs`. |
| `TRUST_PROXY` | `false` | Ligue (`true`) quando a API estiver atrás de um proxy reverso (nginx, Caddy, load balancer). Sem isso, o limite de requisições enxerga todo mundo com o IP do proxy. |

Booleanos aceitam `true`, `false`, `1` ou `0`.

## Regras de validação

- **`ADMIN_PASSWORD` com 24+ caracteres é obrigatória** quando `NODE_ENV=production` **ou** quando `HOST` não é loopback (`localhost`, `127.0.0.1`, `::1`). Ou seja: se a API pode ser acessada por outras máquinas, a senha precisa ser forte.
- **`HOST` pode trazer a porta junto** (`localhost:3000`), mas ela precisa ser igual a `PORT`.

## O que fica em `DATA_DIR`

```
$DATA_DIR/                 (padrão: apps/api/data/)
├── auth/                  Credenciais da sessão do WhatsApp (criadas ao conectar)
└── activity/
    └── events.sqlite      Últimos 30 eventos do painel de atividade
```

- Apagar a pasta `auth/` equivale a desconectar a conta. O botão **Desconectar e apagar sessão** do painel faz isso por você.
- Trate a pasta `auth/` como uma senha: quem tiver essa pasta consegue usar a conta de WhatsApp conectada. Ela já está no `.gitignore`.

## O que **não** fica salvo

Algumas coisas ficam só na memória do processo e se perdem ao reiniciar:

- **Sessões de login** (visitantes e administradores). Depois de um reinício, o admin precisa entrar de novo.
- **Figurinhas preparadas.** Elas já expiram sozinhas em 30 minutos.

Por isso o WSSM deve rodar como **uma única instância**. Veja [Deploy](deploy.md).
