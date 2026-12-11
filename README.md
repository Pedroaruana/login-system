<h1><img src="docs/titulo.png" alt="Login System" width="100%"></h1>

[![CI](https://github.com/Pedroaruana/login-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Pedroaruana/login-system/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white&labelColor=1f2937)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white&labelColor=1f2937)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white&labelColor=1f2937)
![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white&labelColor=1f2937)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&labelColor=1f2937)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white&labelColor=1f2937)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?logo=mongodb&logoColor=white&labelColor=1f2937)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white&labelColor=1f2937)
![JWT](https://img.shields.io/badge/JWT-TOTP%202FA-000000?logo=jsonwebtokens&logoColor=white&labelColor=1f2937)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white&labelColor=1f2937)
[![Vercel](https://img.shields.io/badge/Vercel-online-000000?logo=vercel&logoColor=white&labelColor=1f2937)](https://login-system-swart-iota.vercel.app)
![License](https://img.shields.io/badge/License-MIT-DFB317?labelColor=1f2937)

Comecei com um login simples, com email fixo e token falso, só pra ligar o front na API. Depois fui trocando cada pedaço por uma versão de verdade até virar um sistema de autenticação completo: cadastro, sessões por dispositivo, 2FA, recuperação de senha e painel de admin. O visual é todo em pixel art, porque eu não queria mais um formulário genérico.

Está no ar em **https://login-system-swart-iota.vercel.app**. O cadastro manda um email de confirmação de verdade, então use um email que você consiga abrir.

![Tela de login](docs/login.png)

## O que tem

- Cadastro e login, com "lembrar de mim" e medidor de força da senha
- Sessões por dispositivo: dá para ver e encerrar cada uma
- Confirmação de email e recuperação de senha
- 2FA com app autenticador (QR code) e códigos de recuperação
- Login com GitHub e Google, que só aparece se as chaves estiverem configuradas
- Perfil: trocar nome, email e senha, e excluir a conta
- Papéis de usuário e um painel admin para buscar, promover e suspender
- Conta bloqueada por 15 minutos depois de 5 senhas erradas
- Cenários (noite, amanhecer, crepúsculo, tempestade), sons 8-bit opcionais e uma cidade que reage a erro e sucesso

## Decisões técnicas

**Access token na memória, refresh no cookie.** Nos tutoriais o JWT quase sempre vai para o localStorage, mas qualquer XSS lê de lá. Deixei o access token (15 minutos) só na memória do front e o refresh num cookie `httpOnly`. Quando a página recarrega, o front usa o cookie para pegar um token novo. O preço é ter que pensar em CSRF: uso `sameSite=lax`, o CORS aceita só o endereço do front e tudo que altera dado é POST, PATCH ou DELETE com JSON.

**Sessão no banco em vez de JWT puro.** JWT sozinho não dá para revogar. Então cada login vira um documento na coleção de sessões e o middleware confere se ela ainda existe. É uma consulta a mais por requisição, mas "encerrar esse dispositivo" e "suspender usuário" funcionam na hora. O Mongo apaga as sessões vencidas sozinho, com um índice TTL. Não usei Redis porque não queria subir mais um serviço.

**2FA com TOTP, feito em cima da otpauth.** A lib só calcula o código. O resto (QR, códigos de recuperação, bloqueio por erro) eu montei. Os 8 códigos de recuperação ficam guardados como hash e cada um vale uma vez. Na hora do login, a senha certa não abre sessão: ela devolve um token de 5 minutos que só serve para a etapa do código e não é aceito como access token.

**Segredo do 2FA criptografado.** Fica no banco em AES-256-GCM. A chave sai do `JWT_REFRESH_SECRET`, então se eu trocar esse segredo, os 2FA que já estão ativos param de funcionar. O certo seria uma chave separada. Deixei assim para não criar mais uma variável de ambiente, mas é um ponto que eu mudaria.

**Links de email guardados só como hash.** Os tokens de confirmação e de recuperação são 32 bytes aleatórios, e no banco entra o SHA-256. Se o banco vazar, ninguém consegue usar o link. O de recuperação vale 30 minutos e uma vez só, o de confirmação vale 24 horas.

**Não dar pista de quem tem conta.** "Esqueci a senha" responde igual exista o email ou não, e o login compara a senha com um hash falso quando o email não existe, para o tempo de resposta não entregar nada. Pelo mesmo motivo o servidor não espera o SMTP terminar antes de responder.

**Bloqueio por conta, além do rate limit.** O limite por IP (20 tentativas em 15 minutos nas rotas públicas) não pega quem troca de IP, então cada conta também trava por 15 minutos depois de 5 senhas erradas. O lado ruim é que alguém consegue travar a conta de outra pessoa de propósito. Para um projeto desse tamanho eu aceitei.

**Zod no backend.** A validação fica num lugar só, e o erro volta separado por campo, o que deixa o front mostrar a mensagem embaixo do input certo.

**Email por SMTP genérico.** Usei o nodemailer em vez de amarrar num serviço específico. Nos testes mando pelo Gmail com senha de app. Sem SMTP configurado, ou se o envio falhar, o link aparece no terminal do backend, então o fluxo nunca fica travado em desenvolvimento.

**Tudo num projeto só no Vercel.** O front sai como site estático e a API roda como uma função serverless que reaproveita o mesmo app do Express. Um rewrite manda `/auth/*` para ela, então os dois ficam no mesmo endereço e o cookie de sessão funciona sem CORS entre domínios. Para rodar assim eu mexi em três coisas: a conexão com o Mongo é reaproveitada entre chamadas, o envio de email usa `waitUntil` para terminar antes de a função congelar e o endereço do site vem de uma variável que o próprio Vercel preenche. O limite de tentativas por IP fica na memória de cada instância, então lá ele é mais fraco. O bloqueio por conta fica no banco e vale igual.

**A cidade é código, não imagem.** Ela é desenhada num canvas de 180 pixels de altura (céu, prédios, janelas, letreiros, naves, chuva) e esticada sem suavização, daí o pixel grosso. Como é tudo feito por código, trocar de cenário é só trocar a paleta, e a cidade consegue reagir a erro e sucesso. Com `prefers-reduced-motion` ligado a animação para.

## Rodando

Precisa de Node 20 ou mais novo e um MongoDB em `127.0.0.1:27017`.

```bash
cd backend
npm install
cp .env.example .env
```

Preencha os dois segredos JWT no `.env`. Para gerar um:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

```bash
npm run dev
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O front abre em http://localhost:5173 e a API em http://localhost:5000. O Vite repassa `/auth` para a API, então o cookie de sessão funciona sem configurar CORS.

### Emails

Para mandar email de verdade, configure um SMTP no `backend/.env`:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=voce@gmail.com
SMTP_PASS=senha-de-app-de-16-letras
MAIL_FROM=Login System <voce@gmail.com>
```

No Gmail a senha não é a da conta. Ative a verificação em duas etapas e crie uma senha de app em myaccount.google.com/apppasswords. Qualquer outro SMTP serve.

Sem `SMTP_HOST`, nada é enviado e o link aparece no terminal do backend:

```
[email:reset] voce@mail.com http://localhost:5173/reset-password?token=...
```

### Virar admin

Coloque o seu email em `ADMIN_EMAILS` no `.env` do backend (vários, separados por vírgula). Quem está na lista vira admin ao se cadastrar ou na próxima vez que entrar.

### Login social

Crie um OAuth App no GitHub e/ou no Google, com estas URLs de callback:

```
http://localhost:5173/auth/oauth/github/callback
http://localhost:5173/auth/oauth/google/callback
```

Preencha `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Sem as chaves os botões não aparecem.

## Deploy no Vercel

O repositório já tem o `vercel.json` e a pasta `api/`, então não precisa escolher framework nem mexer na pasta raiz.

1. No MongoDB Atlas, crie um cluster gratuito e um usuário com permissão `readWrite` no banco `login-system`. Em Network Access libere `0.0.0.0/0`, porque o Vercel não tem IP fixo.
2. No Vercel, importe o repositório. Deixe o Root Directory em `./` e o Application Preset em `Other`.
3. Cadastre as variáveis de ambiente:

| Variável | Valor |
| --- | --- |
| `MONGO_URI` | endereço `mongodb+srv` do Atlas, com o nome do banco no fim |
| `JWT_ACCESS_SECRET` | segredo de 32 caracteres ou mais |
| `JWT_REFRESH_SECRET` | outro segredo, diferente do primeiro |
| `ADMIN_EMAILS` | seu email, para ver o painel admin |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | dados do servidor de email |

`CLIENT_URL` e `NODE_ENV` não precisam ser definidos: o Vercel preenche sozinho. Se for ativar o login social, a URL de callback passa a ser a do site no ar.

4. Clique em Deploy.

![Painel do usuário](docs/painel.png)

## API

Tudo fica sob `/auth`.

| Método | Rota | Acesso | O que faz |
| --- | --- | --- | --- |
| POST | `/register` | público | Cria a conta |
| POST | `/login` | público | Login, ou pede o 2FA |
| POST | `/2fa/login` | público | Conclui o login com o código |
| POST | `/refresh` | cookie | Renova o access token |
| POST | `/logout` | cookie | Encerra a sessão atual |
| POST | `/forgot-password` | público | Gera o link de recuperação |
| POST | `/reset-password` | público | Define a nova senha |
| POST | `/verify-email` | público | Confirma o email |
| GET | `/oauth/providers` | público | Provedores configurados |
| GET | `/oauth/:provider` | público | Inicia o login social |
| GET | `/me` | login | Dados do usuário |
| POST | `/resend-verification` | login | Reenvia a confirmação |
| PATCH | `/profile` | login | Nome e email |
| POST | `/password` | login | Troca a senha |
| DELETE | `/account` | login | Exclui a conta |
| GET | `/sessions` | login | Lista as sessões |
| DELETE | `/sessions/:id` | login | Encerra uma sessão |
| DELETE | `/sessions` | login | Encerra as outras |
| POST | `/2fa/setup`, `/2fa/enable`, `/2fa/disable` | login | Gerencia o 2FA |
| GET | `/admin/users` | admin | Lista e busca usuários |
| PATCH | `/admin/users/:id` | admin | Papel e suspensão |

A senha tem de 8 a 72 caracteres, com pelo menos uma letra e um número.

## Testes

```bash
cd backend
npm test
```

São 15 testes de backend. Eles usam um banco separado (`login-system-test`), apagado no final, e precisam do MongoDB rodando.

```bash
cd frontend
npm test
```

São 12 testes de front, de funções e de componentes. O GitHub Actions roda os dois conjuntos, mais typecheck e build, a cada push.

## Estrutura

```
backend/src
  controllers/   auth, conta, 2FA, OAuth e admin
  models/        User e Session
  middleware/    auth, papéis e erros
  utils/         tokens, sessão, criptografia, email
frontend/src
  components/    cidade em canvas, campos, boot, HUD
  pages/         telas e abas do perfil
  lib/           api, som, cenários, validações
```

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).
