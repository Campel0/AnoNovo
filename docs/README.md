# App de ingressos de Ano Novo

## Pedido ao Codex

1. Leia este README inteiro e depois o repositório real. Onde os dois divergirem, o repositório mostra o estado atual.
2. Faça um **code review pasta por pasta** e depois um geral. **Não altere código** antes de eu aprovar o plano.
3. Para cada achado: arquivo e linha, gravidade (crítico, importante, melhoria), o problema e a correção.
4. Termine com um plano de ação em ordem, que caiba no prazo.
5. Responda em português, com listas e algo visual. Ao propor código, entregue o **arquivo completo** e a pasta dele.
6. Quero escrever o código à mão: um passo por vez.
7. Mantenha este README atualizado a cada mudança.
8. Não leia nem imprima valores de `.env`.

## Projeto

Venda de ingressos da festa de 31/12/2026. Pix direto na chave do organizador, conferência manual, código de 6 caracteres enviado por e-mail e baixado na portaria.
Ambiente: Windows, Node 24, pasta `C:\Users\Welli\Desktop\AnoNovo`.
Cronograma sugerido: testes em 19 e 20/12, vendas a partir de 21/12, até 30/12.

## Decisão nova (ainda não implementada)

| Antes                          | Agora                                             |
| ------------------------------ | ------------------------------------------------- |
| Supabase (banco)               | Neon (PostgreSQL)                                 |
| Supabase Auth, link por e-mail | Cadastro e login próprios na API (e-mail e senha) |
| E-mail pelo Supabase           | Nodemailer com SMTP do Gmail (senha de app)       |

E-mail só é necessário para enviar o ingresso, depois que o admin aprova. Cadastro e login não dependem dele.
O código atual (mais abaixo) ainda usa Supabase e precisa ser migrado.

## Regras de negócio

- Cadastro: nome, sexo, CPF, data de nascimento, e-mail e senha.
- Entrada R$ 15; open bar R$ 25; os dois juntos R$ 35. O sexo NÃO muda o preço.
- Menores podem entrar. Open bar só para 18+ na data da festa, servido até 2h.
- Open bar pode ser adicionado depois da compra por R$ 25, até 30/12.
- 1 a 5 ingressos por pedido; 150 vagas; cada ingresso tem nome e data de nascimento do participante.
- Pedido sem pagamento expira em 24h; em análise não expira; expirado não é reativado.
- Admin aprova ou recusa só depois de conferir o extrato.
- Na aprovação: gerar um código único por ingresso e enviar por e-mail ao comprador.
- Cada código permite uma entrada. Só a portaria dá baixa.
- Sem reembolso por desistência, salvo quando a lei obrigar (arrependimento em compra online, festa cancelada). Exigir aceite.
- Dados mantidos após a festa, com acesso restrito (LGPD).

## Arquitetura alvo

```
React + Vite + Tailwind
        | HTTPS + token (JWT)
API Node.js + Express  ----> Nodemailer (Gmail)
        |
PostgreSQL no Neon
```

O navegador nunca acessa o banco.

## Pastas alvo

```
AnoNovo/
├── api/src/
│   ├── routes/  controllers/  services/  repositories/
│   ├── middlewares/   (autenticação, papel, erros, limite de tentativas)
│   ├── config/        (banco, e-mail)
│   └── server.js
├── api/tests/
├── web/src/
│   ├── app/  components/  lib/  utils/
│   └── features/ (auth, pedidos, ingressos, admin, portaria)
├── database/migrations/
└── docs/
```

## Rotas

| Método e rota                                                                               | Perfil    |
| ------------------------------------------------------------------------------------------- | --------- |
| POST /auth/cadastro, POST /auth/login                                                       | Público   |
| GET /me, GET /precos                                                                        | Logado    |
| POST /pedidos, GET /pedidos/meus, POST /pedidos/:id/pagamento                               | Convidado |
| POST /ingressos/:id/open-bar                                                                | Convidado |
| GET /admin/pedidos, POST /admin/pedidos/:id/decisao, POST /admin/pedidos/:id/reenviar-email | Admin     |
| GET /portaria/ingressos/:codigo, POST /portaria/ingressos/:codigo/baixa                     | Portaria  |

## Requisitos de segurança

- Senha com hash bcrypt; nunca em texto, log ou resposta.
- JWT com validade curta e segredo forte; papel conferido no banco.
- O cadastro nunca aceita `papel` vindo do cliente. Admin e portaria são definidos no banco.
- Limite de tentativas no login e no cadastro; validação de entrada (ex.: zod); helmet; CORS só para o site.
- Validar o CPF; nunca devolver o CPF completo, nem mostrá-lo à portaria.
- SQL sempre com parâmetros.
- Total, idade e vagas calculados na API, com transação e `select ... for update` em `configuracao`.
- Baixa em um único `update ... where usado_em is null`.
- Códigos aleatórios sem 0, O, 1 e I, gerados com `crypto`.
- Falha no e-mail não desfaz a aprovação: `email_enviado_em` fica vazio e o admin reenvia. O código também aparece em "Meus ingressos".

## Variáveis de ambiente

`api/.env`

```
PORT=3000
WEB_URL=http://localhost:5173
DATABASE_URL=postgresql://usuario:senha@host/banco?sslmode=require
JWT_SECRET=texto-longo-e-aleatorio
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=conta@gmail.com
SMTP_PASS=senha-de-app
```

`web/.env.local`

```
VITE_API_URL=http://localhost:3000
```

## Situação atual

- [x] `.gitignore` configurado para ignorar dependências, arquivos `.env` e saídas de build; repositório próprio do projeto
- [x] API com conexão ao banco (Supabase): /health, /precos, /me
- [x] Tela de login por link (será substituída)
- [ ] Travou em "email rate limit exceeded" e na configuração de SMTP no Supabase
- [ ] Criar o banco no Neon com o SQL abaixo
- [ ] Cadastro e login próprios
- [ ] Organizar a API em camadas
- [ ] Pedido, pagamento, painel admin, códigos e e-mail
- [ ] Portaria, open bar pós-compra, testes, publicação
- [ ] Confirmar que a chave secreta do Supabase, exposta em um chat, foi apagada

## Checklist do code review

| Pasta         | Verificar                                                                               |
| ------------- | --------------------------------------------------------------------------------------- |
| `api/src`     | camadas, validação, autenticação, autorização, erros, transações                        |
| `api/tests`   | idade, total, limite de 150, baixa dupla, papéis, expiração                             |
| `web/src`     | rotas protegidas, estados de erro e carregamento, uso no celular                        |
| `database`    | restrições, índices, consistência com a API                                             |
| `docs` e raiz | `.gitignore`, `.env` fora do Git (inclusive no histórico), dependências com `npm audit` |
| Geral         | LGPD, segredos, publicação, plano de contingência na festa                              |

## Documentos anteriores

Existem documentos de arquitetura, requisitos, banco e um resumo para os amigos. Eles ainda citam Supabase e link por e-mail. Onde divergirem, vale este README.

## SQL alvo (Neon, banco novo e vazio)

`database/migrations/001_inicial.sql`

```sql
create type papel as enum ('convidado','admin','portaria');
create type status_pedido as enum
  ('AGUARDANDO_PAGAMENTO','EM_ANALISE','APROVADO','RECUSADO','EXPIRADO');

create table usuarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  sexo text not null check (sexo in ('feminino','masculino','outro','nao_informado')),
  cpf char(11) not null unique check (cpf ~ '^[0-9]{11}$'),
  data_nascimento date not null,
  email text not null unique check (email = lower(email)),
  senha_hash text not null,
  papel papel not null default 'convidado',
  criado_em timestamptz not null default now()
);

create table precos (
  item text primary key check (item in ('entrada','open_bar','combo')),
  valor numeric(8,2) not null check (valor > 0)
);
insert into precos values ('entrada',15), ('open_bar',25), ('combo',35);

create table configuracao (
  id boolean primary key default true check (id),
  capacidade int not null,
  vendas_ate timestamptz not null,
  data_festa date not null,
  recebedor_pix text not null,
  chave_pix text not null
);
insert into configuracao values
  (true, 150, '2026-12-30 23:59:59-03', '2026-12-31', 'NOME_DO_RECEBEDOR', 'CHAVE_PIX');

create table pedidos (
  id uuid primary key default gen_random_uuid(),
  comprador_id uuid not null references usuarios(id),
  valor_total numeric(8,2) not null default 0,
  status status_pedido not null default 'AGUARDANDO_PAGAMENTO',
  aceite_politica_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '24 hours',
  aprovado_em timestamptz,
  aprovado_por uuid references usuarios(id),
  email_enviado_em timestamptz
);

create table ingressos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos(id) on delete cascade,
  nome text not null check (length(trim(nome)) > 1),
  data_nascimento date not null,
  open_bar boolean not null default false,
  preco_cobrado numeric(8,2) not null,
  codigo text unique,
  usado_em timestamptz,
  baixado_por uuid references usuarios(id)
);

alter table pedidos add column upgrade_ingresso_id uuid references ingressos(id) on delete cascade;
create unique index um_upgrade_por_ingresso on pedidos (upgrade_ingresso_id)
  where status in ('AGUARDANDO_PAGAMENTO','EM_ANALISE','APROVADO');
create index on pedidos (comprador_id);
create index on ingressos (pedido_id);
```

## Código atual

### API (atual)

#### `.gitignore`

```
node_modules/
dist/
.env
.env.local
```

#### `api/package.json`

```json
{
  "name": "api",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.js",
    "start": "node src/server.js"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.120.0",
    "cors": "^2.8.6",
    "express": "^5.3.0",
    "pg": "^8.23.1"
  }
}
```

#### `api/.env (sem valores reais)`

```
DATABASE_URL=postgresql://usuario:senha@host:5432/postgres
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=sua-chave-publica
```

#### `api/src/server.js`

```js
import express from "express";
import cors from "cors";
import { db } from "./config/db.js";
import { exigirLogin } from "./middlewares/auth.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/precos", async (req, res) => {
  const resultado = await db.query("select item, valor from precos");
  res.json(resultado.rows);
});

app.get("/me", exigirLogin, (req, res) => {
  res.json({ email: req.usuario.email });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: "Erro interno" });
});

app.listen(3000, () => {
  console.log("API em http://localhost:3000");
});
```

#### `api/src/config/db.js`

```js
import pg from "pg";

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  // antes de publicar, configurar o certificado
  ssl: { rejectUnauthorized: false },
});
```

#### `api/src/middlewares/auth.js`

```js
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
);

export async function exigirLogin(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ erro: "Faça login" });

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return res.status(401).json({ erro: "Sessão inválida" });

  req.usuario = data.user;
  next();
}
```

### Front-end (atual)

#### `web/package.json`

```json
{
  "name": "web",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.120.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@vitejs/plugin-react": "^6.3.1",
    "tailwindcss": "^4.3.5",
    "vite": "^8.4.3"
  }
}
```

#### `web/index.html`

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ingressos de Ano Novo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

#### `web/vite.config.js`

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

#### `web/src/index.css`

```css
@import "tailwindcss";
```

#### `web/src/main.jsx`

```jsx
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(<App />);
```

#### `web/src/lib/supabase.js`

```js
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);
```

#### `web/src/lib/api.js`

```js
import { supabase } from "./supabase.js";

export async function api(caminho, opcoes = {}) {
  const { data } = await supabase.auth.getSession();
  const resposta = await fetch(import.meta.env.VITE_API_URL + caminho, {
    ...opcoes,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token}`,
    },
  });
  if (!resposta.ok) throw new Error((await resposta.json()).erro);
  return resposta.json();
}
```

#### `web/src/features/auth/Login.jsx`

```jsx
import { useState } from "react";
import { supabase } from "../../lib/supabase.js";

export default function Login() {
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");

  async function entrar(e) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setAviso(error ? error.message : "Enviamos um link para o seu e-mail.");
  }

  return (
    <form
      onSubmit={entrar}
      className="mx-auto mt-20 flex max-w-sm flex-col gap-3 p-4"
    >
      <h1 className="text-2xl font-bold">Ingressos de Ano Novo</h1>
      <input
        type="email"
        required
        placeholder="Seu e-mail"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded border p-3"
      />
      <button className="rounded bg-black p-3 text-white">Entrar</button>
      <p>{aviso}</p>
    </form>
  );
}
```

#### `web/src/App.jsx`

```jsx
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase.js";
import { api } from "./lib/api.js";
import Login from "./features/auth/Login.jsx";

export default function App() {
  const [sessao, setSessao] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, s) =>
      setSessao(s),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setErro("");
    if (!sessao) {
      setUsuario(null);
      return;
    }
    api("/me")
      .then(setUsuario)
      .catch((e) => setErro(e.message));
  }, [sessao]);

  if (!sessao) return <Login />;

  return (
    <main className="p-4">
      <p>
        {usuario
          ? `Você entrou como ${usuario.email}`
          : erro || "Carregando..."}
      </p>
      <button
        onClick={() => supabase.auth.signOut()}
        className="mt-3 underline"
      >
        Sair
      </button>
    </main>
  );
}
```

#### `web/.env.local (sem valores reais)`

```
VITE_API_URL=http://localhost:3000
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica
```
