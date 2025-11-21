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
- Docker (if you want to run Postgres locally)
- A Neon database (or any PostgreSQL connection string)

### 1. Start a Local Postgres Instance (optional)

If you do not already have a Postgres server, the repo ships with a ready-to-use Docker setup. **Ensure Docker Desktop / the Docker daemon is running before executing the command below**, otherwise you will see `Cannot connect to the Docker daemon`.

```bash
docker compose up -d postgres
```

This exposes a database at `postgresql://postgres:postgres@localhost:5432/todo`. Skip this step if you plan to use a managed provider such as Neon.

### 2. Configure Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

`backend/.env` defaults to the local Docker credentials. Replace `DATABASE_URL` with your Neon connection string (remember `?sslmode=require`) when deploying. While you’re there, set the auth knobs:

```
JWT_SECRET="super-secret-change-me"
JWT_EXPIRES_IN="7d"
BCRYPT_ROUNDS="10"
```

`frontend/.env` can point to any reachable GraphQL endpoint:

```
PUBLIC_GRAPHQL_ENDPOINT="http://localhost:3000/graphql"
```

### 3. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Create the Database Schema

Run the Prisma migrations after exporting the Neon credentials:

```bash
cd backend
npx prisma migrate deploy        # or `prisma migrate dev --name init`
npm run prisma:generate
```

> Seeing `The table "Todo" does not exist`? It means the migrations haven’t been applied to your database yet—rerun `npx prisma migrate deploy` (or `prisma migrate dev`) against the target Postgres instance. The API now auto-creates the table as a safety net, but running the migration keeps your schema versioned.

### 5. Run the Stack

Start the API (exposes GraphQL at `http://localhost:3000/graphql`):

```bash
cd backend
npm run start:dev
```

> If port `3000` is already in use, the server will automatically try `3001` and `3002` (unless you set `PORT` explicitly). Check the console log for the final URL.

In a second terminal start the Qwik dev server:

```bash
cd frontend
npm start
```

Visit `http://localhost:5173` for the UI. Create an account or log in to receive a JWT; the frontend stores it in `localStorage` and sends it via `Authorization: Bearer <token>` for every GraphQL request.

### 6. Useful Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| backend | `npm run prisma:migrate` | Runs pending Prisma migrations (deploy safe) |
| backend | `npm run prisma:studio` | Launches Prisma Studio against Neon |
| backend | `npm run test` | Executes Jest unit tests |
| frontend | `npm run lint` | Qwik ESLint checks |
| frontend | `npm run build` | Generates a production build |

### 7. Sample GraphQL Operations

```graphql
mutation Register {
  register(input: { email: "you@example.com", password: "P@ssword1" }) {
    accessToken
    user {
      id
      email
    }
  }
}

mutation Login {
  login(input: { email: "you@example.com", password: "P@ssword1" }) {
    accessToken
  }
}

query Me {
  me {
    id
    email
  }
}

# Include the Authorization header (Bearer <token>) for the secured operations below.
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

