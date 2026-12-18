# App de ingressos de Ano Novo

## Pedido ao Codex

1. Leia este README inteiro e depois o repositório real. Onde os dois divergirem, o repositório mostra o estado atual.
2. Faça um **code review pasta por pasta** e depois um geral. Não altere código antes de eu aprovar o plano, exceto quando eu autorizar explicitamente a implementação.
3. Para cada achado: arquivo e linha, gravidade (crítico, importante, melhoria), o problema e a correção.
4. Termine com um plano de ação em ordem, que caiba no prazo.
5. Responda em português, com listas e algo visual. Ao propor código, entregue o **arquivo completo** e a pasta dele.
6. Quero escrever o código à mão: um passo por vez.
7. Mantenha este README atualizado a cada mudança.
8. Não leia nem imprima valores de `.env`.

## Projeto

Aplicação web para venda e gestão dos ingressos da festa de 31/12/2026. O pagamento é por Pix direto ao organizador e conferido manualmente. Após a aprovação, cada ingresso recebe um código enviado por e-mail e validado uma única vez pela portaria.
Evento: 31/12/2026, a partir das 20h, no SHA – Conjunto 4, Chácara 73 (Arniqueiras). Suporte: Wellington Campelo, WhatsApp (61) 99230-8433.
Ambiente de desenvolvimento documentado: Windows e Node.js 24.x. O cronograma de vendas é informação operacional e deve ser confirmado com o organizador; datas sugeridas anteriormente neste documento não são mais um plano vigente.

## Arquitetura atual

| Área           | Implementação atual                                               |
| -------------- | ----------------------------------------------------------------- |
| Banco          | PostgreSQL no Neon                                                |
| Autenticação   | Cadastro e login próprios na API com e-mail e senha              |
| Confirmação    | Link de uso único enviado por SMTP antes do primeiro login        |
| E-mail de ingresso | Nodemailer pela API usando SMTP configurado no ambiente           |

O cadastro exige confirmação do e-mail antes de liberar o login. O e-mail também é usado para enviar os ingressos depois da aprovação do pagamento.
Os exemplos de código da implementação anterior, mais abaixo, ainda mostram trechos do Supabase e são apenas referência histórica; o código ativo foi migrado para a API própria e Neon.

## Regras de negócio

- Cadastro: nome, sexo, CPF digitado com 11 números sem pontuação, data de nascimento, e-mail e senha com no mínimo 6 caracteres.
- Entrada R$ 15; entrada com open bar R$ 35. Open bar não é vendido sozinho: é um adicional à entrada; upgrade após a compra custa R$ 25. O sexo NÃO muda o preço.
- Menores podem entrar. Open bar só para 18+ na data da festa, servido até 2h.
- Open bar pode ser adicionado depois da compra por R$ 25, até 30/12.
- 1 a 5 ingressos por pedido e no máximo 5 ingressos ativos por conta; 150 vagas; cada ingresso tem nome e data de nascimento do participante.
- Pedido sem pagamento expira em 24h; em análise não expira; expirado não é reativado.
- Admin aprova ou recusa só depois de conferir o extrato.
- Na aprovação: gerar um código único por ingresso e enviar por e-mail ao comprador.
- Cada código permite uma entrada. Só a portaria dá baixa.
- Sem reembolso por desistência, salvo quando a lei obrigar (arrependimento em compra online, festa cancelada). Exigir aceite.
- Dados mantidos após a festa, com acesso restrito (LGPD).

## Arquitetura implantada no código

```
React + Vite + Tailwind
        | HTTPS + token (JWT)
API Node.js + Express  ----> Nodemailer (Gmail)
        |
PostgreSQL no Neon
```

O navegador nunca acessa o banco.

## Estrutura principal atual

```
AnoNovo/
├── backend/src/
│   ├── routes/  controllers/  services/  repositories/
│   ├── middlewares/   (autenticação, papel, erros, limite de tentativas)
│   ├── config/        (banco, e-mail)
│   └── server.js
├── web/src/
│   ├── app/  components/  lib/  utils/
│   └── features/ (auth, pedidos, ingressos, admin, portaria)
├── database/migrations/
└── docs/
```

## Guia de estudo do código

Leia o projeto seguindo o caminho de uma requisição. Cada camada tem uma responsabilidade para facilitar a manutenção:

1. **Inicialização e configuração:** [`index.js`](../index.js) entrega os arquivos da interface e a aplicação Express na Vercel; [`backend/src/server.js`](../backend/src/server.js) inicia a API local; [`backend/src/app.js`](../backend/src/app.js) registra segurança, rotas e tratamento de erros; `web/vite.config.js` configura a compilação e `web/index.html` é o documento inicial. Banco, SMTP e origem dos links são configurados em `backend/src/config/`. Os arquivos JSON (`package.json`, lockfiles e `vercel.json`) permanecem sem comentários porque comentários os tornariam inválidos; seus papéis estão descritos nesta documentação.
2. **Rotas e controle de acesso:** `backend/src/routes/` associa método e URL a um controller e aplica limites de tentativas; `backend/src/middlewares/` valida JWT e papel. As rotas não devem conter regras de negócio nem SQL.
3. **Controllers:** `backend/src/controllers/` traduz HTTP para chamadas de serviço. O usuário autenticado vem do middleware, não de um ID enviado pelo navegador.
4. **Services:** `backend/src/services/` valida os dados e aplica regras: autenticação, limites de ingresso, pagamento manual, upgrade, decisão administrativa, e-mails e check-in.
5. **Repositories e banco:** `backend/src/repositories/` concentra SQL parametrizado e transações. `database/migrations/` define o esquema incremental; rode as migrations em ordem apenas em bancos que precisem daquela alteração.
6. **Interface:** `web/src/main.jsx` monta React; `web/src/App.jsx` coordena sessão e telas; `web/src/features/` contém os fluxos de autenticação, início, compra, pedidos, administração e portaria; `web/src/lib/api.js` centraliza chamadas HTTP e token.

### Trilhas para acompanhar fluxos

- **Criar pedido:** `CriarPedido.jsx` → `lib/api.js` → rota `POST /pedidos` → controller de pedidos → `pedidos.service.js` → `pedidos.repository.js` → Neon. O serviço valida formato e aceite; o repositório recalcula valores, confere vagas/limites e grava pedido e ingressos em uma transação.
- **Entrar e recuperar acesso:** telas em `web/src/features/auth/` → rotas `/auth` → `auth.controller.js` → `auth.service.js` → repositories de usuário/recuperação → serviço de e-mail. A API guarda hashes de senha/tokens e emite JWT; o middleware consulta usuário e papel no banco em cada requisição autenticada.
- **Aprovar pagamento:** `PedidosAdmin.jsx` → `/admin/pedidos/:id/decisao` → controller → `admin-decisao.service.js` → repository. A transação registra decisão e códigos; o e-mail é enviado depois do commit, portanto uma falha de SMTP não desfaz a aprovação.
- **Validar ingresso na festa:** `Checkin.jsx` → `/portaria/ingressos/:codigo` e `/baixa` → controller/serviço/repository da portaria. A baixa condicional impede que o mesmo código seja usado duas vezes.

Os comentários nos arquivos explicam o papel de cada módulo e decisões que não são óbvias. Leia-os junto com o fluxo acima; os snapshots identificados como históricos no fim deste README servem apenas para contexto e não refletem o código executado.

## Rotas da API

| Método e rota                                                                               | Perfil    |
| ------------------------------------------------------------------------------------------- | --------- |
| `POST /auth/cadastro`, `POST /auth/login` | Público |
| `POST /auth/verificar-email`, `POST /auth/verificacao/reenviar` | Público |
| `POST /auth/senha/recuperar`, `POST /auth/senha/redefinir` | Público |
| `GET /precos`, `GET /health`, `GET /ready` | Público |
| `GET /me` | Autenticado |
| `POST /pedidos`, `GET /pedidos/meus`, `POST /pedidos/:id/pagamento` | Comprador autenticado |
| `POST /ingressos/:id/open-bar` | Comprador autenticado |
| `GET /admin/pedidos`, `GET /admin/pedidos/ingressos-aprovados`, `GET /admin/pedidos/emails-pendentes`, `POST /admin/pedidos/:id/decisao`, `POST /admin/pedidos/:id/reenviar-email` | Admin |
| `GET /portaria/ingressos/:codigo`, `POST /portaria/ingressos/:codigo/baixa` | Portaria |

## Requisitos de segurança

- Senha com no mínimo 6 caracteres e hash bcrypt; nunca em texto, log ou resposta.
- JWT com validade curta e segredo forte; papel conferido no banco.
- O cadastro nunca aceita `papel` vindo do cliente. Admin e portaria são definidos no banco.
- O login só é liberado depois da confirmação do e-mail; tokens de confirmação são aleatórios, de uso único, armazenados como hash e expiram em 24 horas.
- Recuperação de senha responde de forma genérica, só envia para contas verificadas, armazena o hash do token de uso único por 1 hora e invalida sessões antigas após a troca.
- Limite de tentativas no login e no cadastro; validação de entrada (ex.: zod); helmet; CORS só para o site.
- Validar o CPF; nunca devolver o CPF completo, nem mostrá-lo à portaria.
- SQL sempre com parâmetros.
- Total, idade e vagas calculados na API, com transação e `select ... for update` em `configuracao`.
- Baixa em um único `update ... where usado_em is null`.
- Códigos aleatórios sem 0, O, 1 e I, gerados com `crypto`.
- Falha no e-mail não desfaz a aprovação: `email_enviado_em` fica vazio e o admin reenvia. O código também aparece em "Meus ingressos".

## Variáveis de ambiente

`api/.env` (use [`api/.env.example`](../api/.env.example) como modelo)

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

`web/.env.local` (opcional, somente para desenvolvimento local)

```
VITE_API_URL=http://localhost:3000
```

## Desenvolvimento local e publicação no Vercel

O projeto usa um único projeto Vercel: o Express é publicado como Function e o build do Vite é gerado em `public/`, servido no mesmo domínio. O código-fonte da API fica em `backend/`; manter este diretório evita a criação automática de muitas funções independentes a partir de arquivos dentro de `api/`. As credenciais locais ficam em `api/.env` (arquivo ignorado pelo Git). Em produção, o frontend usa a própria origem para chamar a API; não configure `VITE_API_URL` no Vercel. Na raiz, `npm run dev:api` inicia a API e `npm run dev:web` inicia o Vite.

O repositório é `Campel0/AnoNovo`; a configuração versionada em [`vercel.json`](../vercel.json) usa o preset Express e `npm run build`. O build do Vite fica em `public/`, e `index.js` encaminha `/` para o frontend. Não configure `outputDirectory` no painel Vercel. Configure no ambiente **Production** `DATABASE_URL` (string pooled do Neon), `JWT_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `WEB_URL` com o domínio público. `WEB_URL` define a origem dos links de confirmação e recuperação de senha; o código ignora uma URL local em produção e usa o domínio de produção Vercel ou `https://anonovo-mu.vercel.app`. Não cadastre segredos com prefixo `VITE_`, pois essas variáveis são incorporadas ao JavaScript público. O site já teve URLs de produção compartilhadas pelo organizador, mas o acesso público e os fluxos hospedados precisam ser verificados no próprio Vercel após cada alteração de configuração.

O servidor não habilita CORS em produção, pois o site e a API compartilham a mesma origem. As respostas recebem cabeçalhos de segurança, o proxy confiável fica limitado a um salto e o pool PostgreSQL usa até três conexões por instância. O envio SMTP é aguardado antes da resposta da Function. Após cada deploy ou alteração de ambiente, confira `/health` (processo), `/ready` (conexão com o Neon), `/precos` e os fluxos de cadastro, e-mail, login, pedido, aprovação e check-in.

Os limitadores `express-rate-limit` atuais guardam contadores em memória por instância. Em serverless eles são uma proteção básica por instância, não um limite global compartilhado; antes de tráfego público significativo, configure limites no Vercel Firewall ou um armazenamento compartilhado para tentativas de autenticação.

## Estado atual documentado

Atualizado em 17/12/2026. O estado do código abaixo foi conferido no repositório; estados de serviços externos (Neon, SMTP e Vercel) refletem as verificações registradas durante o trabalho e precisam ser confirmados diretamente nos respectivos painéis quando houver mudança de configuração.

- **Navegação do comprador:** a entrada pública agora começa na tela principal com preços e informações do evento; o fluxo autenticado foi dividido em “Início”, “Comprar ingresso” e “Meus pedidos”. A tela de pedidos continua carregando a lista da conta autenticada.
- **Informações do evento:** data, horário (20h), local (SHA – Conjunto 4, Chácara 73, Arniqueiras) e suporte (Wellington Campelo, WhatsApp (61) 99230-8433) foram informados pelo organizador e exibidos na tela principal.
- **UX/UI — compra e acompanhamento:** a compra consulta e exibe o limite restante de ingressos ativos por conta antes de pedir dados; após criar o pedido, mostra uma referência curta copiável. A compra mostra resumo dinâmico, sequência de pagamento e instruções para avisar o Pix; os dados do recebedor e banco vêm acompanhados de orientação para conferência no aplicativo bancário. A lista de pedidos apresenta status legíveis, prazo, ação seguinte e motivo de recusa quando houver. Ações de cópia, atualização e aviso do Pix mostram confirmação acessível. Login, cadastro e redefinição permitem mostrar/ocultar senha; cadastro e recuperação orientam a conferir Spam/Lixo eletrônico sem alterar as respostas genéricas de segurança da API. Formulários usam rótulos e foco visível; botões têm alvos de toque maiores.
- **Responsividade — verificação visual local:** a página inicial e o login foram conferidos no Chrome com emulação de 320×780, 375×812, 430×932, 768×1024 e 1365×900; em todas essas larguras, a largura do documento não excedeu a do viewport. Esta verificação não substitui testes com pessoas em aparelhos físicos. As telas autenticadas de compra e pedidos ainda precisam de validação manual com uma conta apropriada.
- **Portaria:** a tela distingue a entrada registrada na consulta atual (mensagem verde) de um ingresso que já constava como utilizado antes da consulta (mensagem vermelha). A baixa confirmada às 12:24:05 de 15/12/2026 foi preservada; a mensagem anterior estava incorreta apenas na interface.
- **Compra de ingressos:** toda opção representa entrada; open bar é apenas adicional (combo por R$ 35 ou upgrade por R$ 25). Após a aprovação da entrada, “Meus pedidos” permite solicitar o open bar como pedido separado e mostra o preço configurado. A API rejeita compra avulsa de open bar, e as telas de compra, portaria, pedidos, administração e e-mail identificam explicitamente a entrada incluída.

O código-fonte dos fluxos principais está implementado. Isso não confirma, por si só, que os serviços externos estejam operacionais nem que a aplicação esteja publicada.

- **Confirmado no repositório:** API organizada em rotas, controllers, services e repositories; autenticação própria; pedidos, pagamento manual, painel administrativo, e-mail de ingressos e reenvio, upgrade de open bar e check-in da portaria.
- **Confirmado no repositório:** migração SQL versionada, interfaces web para login, pedidos, upgrade, administração e portaria, e endpoints de saúde, preços e sessão.
- **Conexão com o Neon:** a última verificação registrada de `/ready` retornou `200 { ok: true }`, e `/precos` retornou os preços cadastrados. Isso é um registro da verificação anterior, não uma garantia de disponibilidade atual.
- **Limite por conta:** cada conta pode manter até cinco ingressos em pedidos aguardando pagamento ainda válidos, em análise ou aprovados. Pedidos expirados, recusados, cancelados e reembolsados deixam de consumir o limite; upgrades de open bar não criam ingresso adicional.
- **E-mail de verificação:** o acesso ao Neon foi restabelecido (`/ready` respondeu HTTP 200). A causa era `ReferenceError: text is not defined` em `backend/src/config/email.js`; corrigi o mapeamento de `texto` para `text`. Após a correção, o SMTP aceitou a mensagem e o organizador confirmou que o e-mail chegou à caixa de entrada.
- **Painel administrativo:** lista de ingressos aprovados mostra tipo (entrada, combo ou upgrade), valor final do comprovante, participante, código, estado de uso e nome/e-mail do comprador; CPF não é exposto. O resumo financeiro soma os pedidos aprovados, incluindo upgrades de open bar.
- **Recuperação de senha:** fluxo implementado na API e na tela de login; a migration `003_recuperacao_senha.sql` está aplicada no Neon e foram confirmados a coluna `sessao_versao`, a tabela e o índice. Não há tokens de recuperação pendentes.
- **Pix:** a interface usa os dados de pagamento enviados pela API e oferece ação para copiar a chave; os dados bancários não devem ser copiados para documentação ou Git.
- **Deploy:** Vercel está configurado no repositório para uma Function Express e assets estáticos do Vite. Já houve URLs de produção compartilhadas; build bem-sucedido ou existência de URL não comprovam que variáveis, banco, e-mail e acesso público estejam corretos agora.
- **Validação pendente:** os `package.json` não definem script de testes automatizados. Confirmar após deploy `/health`, `/ready`, `/precos`, cadastro, confirmação e recuperação de e-mail, login, pedido, aprovação, reenvio e check-in.
- **Segredos:** nenhum arquivo `.env` foi lido nesta atualização. Confira no provedor de e-mail, Neon e Vercel se as credenciais ativas são as atuais e se qualquer segredo anteriormente exposto foi rotacionado; não registre valores neste documento.

### Implementação registrada no código

- [x] Base visual responsiva para acesso e painel do comprador, com foco visível e suporte à preferência por movimento reduzido
- [x] Separar tela inicial pública, compra de ingressos e visualização dos pedidos; endpoint de preços público sem dados pessoais
- [x] Check-in distingue entrada recém-registrada de ingresso previamente utilizado
- [x] Compra sempre inclui entrada; open bar é adicional e não pode ser vendido como ingresso avulso

- [x] `.gitignore` configurado para ignorar dependências, arquivos `.env` e saídas de build; repositório próprio do projeto
- [x] API conectada ao Neon; `/precos` confirmou entrada, open bar e combo
- [x] Pool PostgreSQL valida certificados TLS e tem limites de conexões
- [x] Migrar autenticação da API e do front-end do Supabase para login próprio
- [x] Tela antiga de login por link removida; interface usa cadastro e senha pela API
- [x] Migração inicial do Neon versionada em `database/migrations/001_inicial.sql`
- [x] Banco Neon criado e migração inicial aplicada
- [x] Migration `002_verificacao_email.sql` aplicada e verificada no Neon; coluna, tabela e índice existem e usuários existentes estão marcados como verificados
- [x] Migration `003_recuperacao_senha.sql` aplicada no Neon; tabela de tokens de recuperação e versão de sessão verificadas
- [x] Migration `004_banco_pix.sql` aplicada no Neon; banco Pix exibido junto ao recebedor e à chave nas telas de compra e upgrade
- [x] Componente compartilhado de dados Pix mostra recebedor, banco e chave, com ação de copiar para a área de transferência
- [x] Dependências base da autenticação instaladas (`bcryptjs`, `jose`, `zod`, `express-rate-limit`, `helmet`)
- [x] Nodemailer instalado na API para envio transacional pelo Gmail SMTP
- [x] Cadastro exige confirmação de e-mail; confirmação por token de uso único com expiração e reenvio genérico limitado, acessível na tela de login sem depender da senha
- [x] Recuperação de senha com resposta anti-enumeração, token aleatório armazenado como hash, validade de uma hora, uso único e limite de tentativas
- [x] Troca de senha usa bcrypt e incrementa a versão de sessão para invalidar JWTs emitidos antes da redefinição
- [x] Tela “Esqueci minha senha” solicita o link por e-mail e permite cadastrar e confirmar uma nova senha
- [x] Cadastro exige CPF válido com 11 dígitos numéricos, sem pontos ou traço, e senha com pelo menos 6 caracteres
- [x] Erros esperados de configuração Pix na criação do pedido retornam HTTP 503 explicativo, sem serem mascarados como erro interno
- [x] Transporte SMTP do Gmail configurado para ler credenciais do ambiente sem registrar segredos
- [x] Repositório busca destinatário e códigos apenas de pedidos aprovados e registra data de envio
- [x] E-mail de upgrade inclui código do ingresso original
- [x] Serviço monta e envia e-mail com códigos, escapando valores no HTML
- [x] Aprovação tenta enviar o e-mail; falha de SMTP não desfaz a decisão
- [x] Serviço permite reenvio manual apenas de pedidos aprovados
- [x] Controller de reenvio retorna o estado do envio sem expor erro SMTP
- [x] Rota admin `POST /admin/pedidos/:id/reenviar-email` criada com limite de tentativas
- [x] Repositório localiza pedidos aprovados sem data de envio registrada
- [x] Serviço da fila de e-mails pendentes criado
- [x] Controller da fila de e-mails pendentes criado
- [x] Rota `GET /admin/pedidos/emails-pendentes` protegida por JWT e papel `admin`
- [x] Painel admin exibe e-mails pendentes e oferece reenvio; falha após aprovação é informada
- [x] Repositório da portaria consulta ingressos aprovados e faz baixa atômica, sem expor CPF ou nascimento
- [x] Serviço da portaria valida e normaliza códigos e diferencia ingresso usado
- [x] Controllers de consulta e baixa usam a identidade autenticada da portaria
- [x] Rotas de consulta e baixa restritas ao papel `portaria`, com limite de tentativas
- [x] Montar `/portaria` no servidor
- [x] Tela de portaria consulta códigos e permite registrar uma única entrada
- [x] Direcionar usuários com papel `portaria` à tela de check-in
- [x] Repositório inicia upgrade de open bar com preço Neon, prazo, titularidade, idade e Pix verificados em transação
- [x] Upgrade vencido é marcado como expirado antes de liberar nova solicitação para o mesmo ingresso
- [x] Serviço de upgrade valida o ingresso e exige aceite explícito da política
- [x] Controller usa comprador autenticado e ID do ingresso da rota
- [x] Rota autenticada `POST /ingressos/:id/open-bar` criada com limite de tentativas
- [x] Montar rota de upgrade no servidor
- [x] Aprovar upgrade ativa open bar no ingresso original e preserva o código existente
- [x] Ajustar listagens e integrar interface do upgrade de open bar
- [x] Repositório SQL de usuários criado com consultas parametrizadas e transações com descarte seguro da conexão após falha de rollback
- [x] Serviço de autenticação implementado (CPF, senha com bcrypt e JWT de curta duração)
- [x] Controller de cadastro e login criado
- [x] Rotas de cadastro/login com limite de tentativas montadas em `/auth`
- [x] Middleware JWT criado; usuário e papel são consultados no Neon
- [x] Servidor da API configurado com Helmet, CORS restrito ao `WEB_URL`, limite no JSON e tratamento de erros
- [x] Cliente HTTP do front-end preparado para enviar o JWT da API durante a sessão do navegador
- [x] Formulário de cadastro/login da interface conectado a `/auth/cadastro` e `/auth/login`
- [x] Estado de sessão do front-end migrado para o JWT da API; `/me` valida a sessão ao abrir a aplicação
- [x] Cadastro e login próprios integrados entre interface e API
- [x] Tela autenticada mostra os preços consultados da API
- [x] Repositório de pedidos grava pedido e ingressos em transação, calcula preços no Neon e reserva vagas com bloqueio da configuração; rollback só ocorre após BEGIN e preserva o erro original
- [x] Repositório da portaria mantém busca e baixa atômica de ingressos aprovados
- [x] Formulário de upgrade solicita aceite e exibe o valor e Pix retornados pela API
- [x] Meus pedidos oferece upgrade só em ingresso aprovado sem open bar e sem solicitação ativa
- [x] Serviço de pedidos valida 1 a 5 ingressos, dados, aceite da política e idade para open bar
- [x] API limita cada conta a cinco ingressos ativos no total, inclusive entre pedidos diferentes
- [x] Painel admin lista todos os ingressos aprovados com dados básicos do comprador e situação do check-in
- [x] Idade de open bar é verificada pelo Neon com a data configurada da festa, sem data fixa no serviço
- [x] Controller de pedidos usa a identidade obtida pelo JWT
- [x] Rotas `POST /pedidos` e `GET /pedidos/meus` protegidas por JWT e montadas no servidor
- [x] Formulário de criação de pedido criado com até cinco ingressos, aceite da política e instruções Pix
- [x] Formulário integrado à tela autenticada com os preços carregados pela API
- [x] Repositório de leitura lista somente pedidos do comprador, com códigos e dados Pix quando aplicável
- [x] Listagem de pedidos associa upgrade ao ingresso original sem duplicar código
- [x] Consulta do comprador retorna o ID do ingresso associado ao pedido de upgrade
- [x] Serviço de consulta dos pedidos criado
- [x] Controller de consulta usa a identidade JWT do comprador
- [x] Componente lista pedidos, status, dados de pagamento pendente e códigos liberados
- [x] Integrar a lista de pedidos à tela autenticada
- [x] Repositório permite informar pagamento uma vez; pedido vencido passa a expirado, sem aprovação automática
- [x] Serviço valida o pedido e só retorna sucesso quando o estado fica em análise
- [x] Controller recebe o pedido pelo parâmetro e usa o comprador autenticado
- [x] Rota `POST /pedidos/:id/pagamento` criada com autenticação e limite de tentativas
- [x] Comprador pode avisar que fez o Pix; a interface atualiza a situação para análise manual
- [x] Middleware de autorização por papel criado; papel vem do usuário carregado pelo JWT no Neon
- [x] Repositório administrativo lista pedidos em análise e dados necessários para conferir o pagamento
- [x] Fila admin inclui o ingresso original quando o pedido é upgrade de open bar
- [x] Repositório decide pedido em transação; aprovação gera códigos únicos e recusa guarda motivo
- [x] Serviço valida decisão, exige motivo para recusa e rejeita pedidos fora de análise
- [x] Controller de decisão usa o ID do administrador autenticado
- [x] Serviço da fila administrativa criado
- [x] Controller da fila administrativa criado
- [x] Rota de listagem protegida por JWT e papel `admin` criada
- [x] Rota admin montada no servidor
- [x] Endpoints de decisão protegidos por JWT e papel `admin`, com limite de tentativas
- [x] Componente do painel lista pagamentos em análise e oferece aprovar ou recusar com motivo
- [x] Integrar painel à tela; a interface só o exibe para papel `admin` e a API também autoriza por papel
- [x] Organizar a API em camadas (`routes`, `controllers`, `services`, `repositories`)
- [x] Pool PostgreSQL registra falhas de clientes ociosos sem registrar dados sensíveis; `/ready` verifica a conexão com o Neon
- [x] Respostas públicas de autenticação e fila administrativa não incluem sexo ou data de nascimento sem necessidade
- [x] Fila de e-mails pendentes associa também o ingresso original de pedidos de upgrade
- [x] Cadastro responde de forma genérica a duplicidades e só libera login após confirmação do e-mail
- [x] Implementar pedido, aviso de pagamento, painel admin, códigos e envio/reenvio de e-mail
- [x] Implementar portaria e upgrade de open bar pós-compra
- [ ] Criar e executar testes automatizados para regras críticas e fluxo ponta a ponta
- [ ] Publicar API e site e validar configuração de produção
- [ ] Confirmar a rotação/invalidação de segredos expostos e cadastrar os segredos atuais no ambiente publicado

## Checklist do code review

| Área          | Estado desta atualização                                                                    |
| ------------- | ------------------------------------------------------------------------------------------- |
| `backend/src` | Revisão estática registrada; não substitui testes automatizados |
| `backend/tests` | Não há pasta nem script de testes automatizados no estado atual do repositório |
| `web/src` | Melhorias de UX e responsividade foram registradas acima; compra e pedidos autenticados ainda precisam de validação manual em aparelho real |
| `database` | Migrations versionadas em `database/migrations/`; validar a versão aplicada diretamente no Neon quando necessário |
| `docs` e raiz | README alinhado à estrutura, rotas e configuração versionadas; snapshots antigos estão identificados como históricos |
| Geral | Validar deploy, credenciais no provedor e fluxos reais antes de considerar operação confirmada |

### Revisão estática da API (`backend/src`) — 15/12/2026

Foram lidos os arquivos versionados de configuração, servidor, rotas, controllers, services e repositories. A migração foi consultada para conferir regras chamadas pela API. Na revisão estática não foram executados testes; depois dela, os achados abaixo foram implementados por solicitação do organizador. As rotas administrativas exigem JWT e papel `admin`; as rotas de portaria exigem JWT e papel `portaria`; as consultas SQL usam parâmetros; criação de usuários, pedidos, upgrades e decisões usam transações.

#### Achados e melhorias implementados no código

1. **Feito — erros de conexão ociosa do pool PostgreSQL.** [`backend/src/config/db.js`](../backend/src/config/db.js) registra o evento `error` sem imprimir segredos. A [documentação do node-postgres sobre eventos do pool](https://node-postgres.com/apis/pool#events) descreve o risco de processo encerrar sem listener.

2. **Feito — rollback e descarte de conexão consistentes.** [`backend/src/repositories/transacao.js`](../backend/src/repositories/transacao.js) centraliza o ciclo das transações, preserva o erro original e descarta a conexão se não conseguir reverter; os repositories transacionais usam esse helper.

3. **Feito — reduzir enumeração de contas.** [`backend/src/services/auth.service.js`](../backend/src/services/auth.service.js) usa resposta genérica no cadastro e no reenvio; login só é liberado depois da confirmação de e-mail. O token é armazenado como hash e só pode ser usado uma vez.

4. **Feito — minimização de dados pessoais.** As respostas de autenticação e fila de administração não retornam sexo ou data de nascimento desnecessariamente; a idade continua validada no banco.

5. **Feito — fila de e-mails para upgrades.** A consulta de pendências inclui o ingresso original associado ao pedido de upgrade.

6. **Feito — prontidão do banco.** [`backend/src/server.js`](../backend/src/server.js) mantém `/health` para o processo e adiciona `/ready`, que consulta o Neon e responde `503` se o banco estiver indisponível.

#### Fora da revisão estática

- Não há pasta `backend/tests` nem script de testes nos `package.json`; regras de idade, vagas, concorrência, papéis, e-mail e check-in ainda precisam de testes automatizados e teste ponta a ponta.
- A migration `002_verificacao_email.sql` foi confirmada no Neon conectado nesta sessão: a coluna, a tabela e o índice existem, e não há usuários existentes sem a marca de verificação.
- Não foram impressos valores de `.env`. Uma execução anterior da API teve falha de acesso ao Neon (`EACCES`); após reiniciar o processo, `/ready` respondeu HTTP 200. O envio inicialmente falhava por `ReferenceError: text is not defined`; corrigi o mapeamento em `backend/src/config/email.js`. O SMTP aceitou a mensagem e o organizador confirmou o recebimento. Por solicitação, as contas de teste e a conta recém-cadastrada foram removidas, sem pedidos ou ingressos vinculados. A migration `003` está aplicada e o fluxo de recuperação já está disponível.

## Documentos anteriores

Os PDFs de arquitetura, requisitos e divulgação são documentos anteriores e ainda citam Supabase ou autenticação por link. Eles não descrevem a implementação atual; este README e o código versionado são as referências do estado do projeto. A atualização dos PDFs não foi incluída nesta revisão.

## Migrações SQL (Neon)

A fonte de verdade do esquema são os arquivos em `database/migrations/`, executados em ordem numérica. `001_inicial.sql` cria as tabelas em um Neon novo e vazio; `002_verificacao_email.sql` adiciona confirmação de e-mail; `003_recuperacao_senha.sql` adiciona tokens de recuperação e versão de sessão; `004_banco_pix.sql` adiciona o banco aos dados de pagamento e valida o conjunto recebedor/banco/chave. No Neon conectado nesta sessão, as migrations `002`, `003` e `004` foram aplicadas e verificadas. Em um banco novo, aplique `001` a `004` nessa ordem; não execute `001` em um banco que já tenha as tabelas do aplicativo. A migration `002` trata contas existentes como verificadas (`email_verificado_em = criado_em`) para preservar o acesso.

A migração cria usuários, preços, configuração, pedidos e ingressos. Também registra os horários da festa, bloqueia open bar para menores de 18 anos na data do evento, exige o registro explícito da versão da política aceita, impede baixa inconsistente e mantém histórico de decisões e reembolsos. Os estados `CANCELADO` e `REEMBOLSADO` cobrem as exceções previstas na política.

O banco Pix, a chave e o nome do recebedor começam como `NULL`, sem placeholders. No Neon conectado nesta sessão, os três campos foram configurados diretamente na linha única de `public.configuracao`; os valores não são registrados neste README, no SQL versionado ou no GitHub. Enquanto qualquer campo estiver nulo, a API bloqueia a criação de pedidos com HTTP 503.

O banco reforça as restrições de cada linha, mas as regras entre vários ingressos precisam ser aplicadas pela API: 1 a 5 ingressos por pedido, no máximo 5 ingressos ativos por conta, limite de 150 pessoas com transação e `SELECT ... FOR UPDATE` na configuração, cálculo de preços pela tabela, transições de status autorizadas por papel e baixa em uma operação atômica. A migração não cria usuários admin: após o cadastro do organizador, o papel deve ser alterado diretamente no banco, nunca pelo cliente.

## Snapshot da implementação anterior (referência histórica)

### API (antiga)

#### `.gitignore`

```
node_modules/
dist/
.env
.env.local
```

#### `backend/package.json`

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

#### `backend/src/server.js`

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

#### `backend/src/config/db.js`

```js
import pg from "pg";

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  // antes de publicar, configurar o certificado
  ssl: { rejectUnauthorized: false },
});
```

#### `backend/src/middlewares/auth.js`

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

### Front-end (antigo)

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
