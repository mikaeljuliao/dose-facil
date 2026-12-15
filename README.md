# DoseFácil

Aplicação dividida em duas partes:

- `frontend/`: Next.js e interface React
- `backend/`: API Node.js simples com Express

Esta implementação não usa banco externo, ORM ou login. A API persiste os dados em `backend/data/store.json`.

## Banco PostgreSQL

Esta versão usa Prisma com PostgreSQL. Não há Docker nem banco criado automaticamente.

Crie o PostgreSQL em um provedor (como Supabase ou Neon) ou instale PostgreSQL diretamente no computador. Depois, configure `DATABASE_URL` em `.env` e execute:

```powershell
Copy-Item .env.example .env
npm --prefix backend install
npm --prefix backend run db:generate
npm --prefix backend run db:migrate
```

O último comando cria e aplica a migration inicial no banco configurado.

## Executar

Opcionalmente, crie `.env` na raiz apenas para configurar o endereço da API:

```text
DOSEFACIL_API_URL=http://localhost:4000
```

Instale e execute:

```powershell
npm install
npm run install:all
npm run dev
```

- Frontend: `http://localhost:3000`
- API: `http://localhost:4000`

## Operações da API

- Medicamentos: `GET|POST|PUT|DELETE /api/medications/:id`
- Tratamentos: `GET|POST|PUT|DELETE /api/treatments/:id`
- Histórico: `GET|POST|PUT|DELETE /api/history/:id`
- Medidas de saúde: `GET|POST|PUT|DELETE /api/health-measures/:id`
- Contatos: `GET|POST|PUT|DELETE /api/emergency-contacts/:id`
- Doses: `GET|PUT /api/doses/:date`
- Estado completo: `PUT /api/state`
