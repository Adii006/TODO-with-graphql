## Full-Stack Qwik + Nest Todo App

This repository contains a two-app workspace that demonstrates a modern todo experience with a **Qwik** frontend, a **NestJS** GraphQL API, and **Neon** (hosted PostgreSQL) for data storage. Prisma handles the database schema/migrations and powers the data layer.

### Project Layout

```
.
├── backend/   # NestJS GraphQL API + Prisma + Neon
└── frontend/  # Qwik client that talks to the GraphQL API
```

### Requirements

- Node.js 20+
- npm 10+
- A Neon database (or any PostgreSQL connection string)

### 1. Configure Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

`backend/.env` needs a valid `DATABASE_URL`, e.g.

```
DATABASE_URL="postgresql://<user>:<pw>@<neon-host>/<db>?sslmode=require"
FRONTEND_URL="http://localhost:5173"
```

`frontend/.env` can point to any reachable GraphQL endpoint:

```
PUBLIC_GRAPHQL_ENDPOINT="http://localhost:3000/graphql"
```

### 2. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Create the Database Schema

Run the Prisma migrations after exporting the Neon credentials:

```bash
cd backend
npx prisma migrate deploy        # or `prisma migrate dev --name init`
npm run prisma:generate
```

### 4. Run the Stack

Start the API (exposes GraphQL at `http://localhost:3000/graphql`):

```bash
cd backend
npm run start:dev
```

In a second terminal start the Qwik dev server:

```bash
cd frontend
npm start
```

Visit `http://localhost:5173` for the UI. All todo mutations go through the Nest GraphQL API which persists data in Neon.

### 5. Useful Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| backend | `npm run prisma:migrate` | Runs pending Prisma migrations (deploy safe) |
| backend | `npm run prisma:studio` | Launches Prisma Studio against Neon |
| backend | `npm run test` | Executes Jest unit tests |
| frontend | `npm run lint` | Qwik ESLint checks |
| frontend | `npm run build` | Generates a production build |

### 6. Sample GraphQL Operations

```graphql
query Dashboard {
  todos {
    id
    title
    completed
    updatedAt
  }
  todoStats {
    total
    completed
    active
  }
}

mutation CreateTodo {
  createTodo(input: { title: "Ship GraphQL stack" }) {
    id
    title
  }
}
```

### Deployment Notes

- Set `FRONTEND_URL` on the API to the deployed host (comma separated for multiple origins).
- Neon requires TLS, so keep `?sslmode=require` in the Postgres URL.
- The frontend only needs the `PUBLIC_GRAPHQL_ENDPOINT` to point at the deployed API; no database credentials live in the browser.

Happy shipping!

