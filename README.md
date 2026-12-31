# Sistema de Gestão Escolar

Aplicação web para administração académica e financeira de uma instituição escolar. O projeto reúne matrícula, notas, faltas, horários, turmas, gestão de utilizadores, propinas e avisos num painel adaptado ao perfil de cada utilizador.

## Funcionalidades

- Inscrição e acompanhamento do estado de matrícula
- Perfis de administrador, direção, matrícula, professor, financeiro e aluno
- Gestão de cursos, turmas, disciplinas, horários e professores
- Registo de notas e faltas
- Histórico académico e acompanhamento de presença
- Gestão de propinas, pagamentos e adiantamentos
- Aprovação de comprovativos e geração de faturas
- Envio de avisos e recuperação de senha por e-mail
- Relatórios e exportações em PDF/Excel
- Controle de acesso por cookie JWT e autorização por perfil

## Arquitetura

O repositório contém duas aplicações independentes:

```text
gestao-escolar/
├── backend/   API Express, Sequelize e PostgreSQL
└── frontend/  Interface React com Vite
```

### Tecnologias

**Backend**

- Node.js e Express
- PostgreSQL via Supabase
- Sequelize
- JWT, cookies e bcrypt
- Supabase Storage
- PDFKit, ExcelJS e XLSX
- Nodemailer
- Helmet, CORS e rate limiting

**Frontend**

- React 19
- Vite 7
- React Router
- Axios
- Recharts
- React Icons

## Pré-requisitos

- Node.js 18 ou superior
- npm
- PostgreSQL ou projeto Supabase
- Conta Supabase, quando armazenamento de ficheiros for necessário
- Conta de e-mail para recuperação de senha, quando usada

## Configuração

### 1. Clonar o projeto

```bash
git clone https://github.com/Mussussa/gestao-escolar.git
cd gestao-escolar
```

### 2. Configurar o backend

```bash
cd backend
npm install
```

Crie `backend/.env` com as variáveis necessárias:

```env
DATABASE_URL=postgresql://usuario:senha@host:5432/postgres
JWT_SECRET=troque-por-uma-chave-secreta-forte

SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-de-servico

EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app

NODE_ENV=development
PORT=5000
```

A aplicação sincroniza as tabelas automaticamente ao iniciar, usando `sequelize.sync({ force: false, alter: true })`.

Inicie o backend:

```bash
node server.js
```

O servidor ficará disponível em `http://localhost:5000`. A rota de saúde é `GET /ping`.

### 3. Configurar o frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A interface ficará disponível em `http://localhost:5173`.

Em desenvolvimento local, a API configurada em `frontend/src/api/api.js` utiliza `/api`. Para apontar o frontend diretamente para `http://localhost:5000`, configure um proxy em `frontend/vite.config.js` ou adapte `baseURL` no ficheiro da API.

## Scripts

### Backend

Não há scripts npm definidos no `package.json`; execute diretamente:

```bash
cd backend
node server.js
node teste-conexao.js
```

### Frontend

```bash
cd frontend
npm run dev      # Ambiente de desenvolvimento
npm run build    # Build de produção
npm run lint     # Análise estática
npm run preview  # Pré-visualização do build
```

## Estrutura do backend

```text
backend/
├── config/       Conexões e configurações
├── controllers/  Regras de negócio
├── jobs/         Tarefas agendadas
├── middleware/   Autenticação e tratamento de erros
├── models/       Modelos Sequelize
├── routes/       Endpoints da API
├── uploads/      Ficheiros enviados
└── utils/        Cálculos e geradores de documentos
```

## Principais grupos de rotas

| Prefixo | Responsabilidade |
|---|---|
| `/api/auth` | Login, logout, cadastro e recuperação de senha |
| `/api/matricula` | Inscrição e gestão de matrículas |
| `/api/aluno` | Painel, notas, faltas e pagamentos do aluno |
| `/api/professor` | Horários, turmas, presenças e notas |
| `/api/diretor` | Administração académica e utilizadores |
| `/api/configuracoes` | Cursos, turmas, disciplinas e configuração da escola |
| `/validar` | Validações públicas |
| `/ping` | Verificação de disponibilidade |

Os endpoints privados dependem de autenticação por cookie JWT e, em vários casos, de autorização pelo perfil do utilizador.

## Perfis de utilizador

- `admin`: administração geral e financeiro
- `diretor`: direção, estrutura académica e pessoas
- `matricula`: inscrição, matrícula e dados académicos
- `professor`: turmas, notas e presenças
- `propina`: gestão financeira
- `configuracoes`: estrutura da instituição
- `aluno`: consulta do próprio percurso académico

## Deploy

O frontend inclui `frontend/vercel.json`, configurado para encaminhar `/api/*` ao backend publicado no Render e retornar `index.html` nas rotas do React Router.

Antes do deploy:

1. Configure `DATABASE_URL`, `JWT_SECRET`, Supabase e e-mail no serviço do backend.
2. Publique o diretório `backend`.
3. Publique o diretório `frontend` na Vercel.
4. Confirme que o destino de `/api/*` no `vercel.json` corresponde à URL do backend.
5. Atualize a lista de origens CORS permitidas em `backend/server.js`, se necessário.

## Segurança

- Não versão ficheiros `.env`
- Rotacione imediatamente quaisquer credenciais já expostas
- Use uma chave JWT longa e aleatória
- Restrinja o acesso da chave de serviço Supabase ao backend
- Defina a variável `NODE_ENV=production` em produção
- Revise CORS, uploads e limites de requisição antes de publicar
