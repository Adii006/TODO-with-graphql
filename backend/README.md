# Backend · Nest GraphQL API

This service exposes the todo GraphQL schema, talks to Postgres through Prisma, and is consumed by the Qwik frontend.

## Prerequisites

- Node.js 20+
- npm 10+
- A Postgres instance. You can either:
- run `docker compose up -d postgres` from the repository root (uses `postgres:postgres@localhost:5432/todo`) **after starting Docker Desktop / the Docker daemon**, or
  - point `DATABASE_URL` to a managed database such as Neon (remember `?sslmode=require`).

## Environment

```bash
cp .env.example .env
```

The sample file targets the local Docker database. Update `DATABASE_URL` when using Neon or any other remote Postgres. Configure the auth bits at the same time:

- `JWT_SECRET` – random string used for signing tokens
- `JWT_EXPIRES_IN` – defaults to `7d`
- `BCRYPT_ROUNDS` – defaults to `10`

## Install & Database

```bash
npm install
npx prisma migrate deploy   # or `prisma migrate dev --name init`
npm run prisma:generate
```

If you see errors like `The table "Todo" does not exist`, the migrations haven’t been executed against your database yet—rerun `npx prisma migrate deploy`. The service will attempt to create the `Todo` table automatically as a fallback, but keeping migrations in sync is recommended.

## Development

```bash
npm run start:dev   # http://localhost:3000/graphql
```

Useful scripts:

| Command | Description |
| --- | --- |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start:prod` | Run the compiled server |
| `npm run prisma:migrate` | Deploy migrations to the current database |
| `npm run prisma:studio` | Open Prisma Studio for inspecting data |
| `npm test` / `npm run test:watch` | Jest test suites |

## Troubleshooting

- **`Can't reach database server at localhost:5432`** – ensure `docker compose up -d postgres` is running, or update `DATABASE_URL` to a reachable Neon connection string.
- **SSL errors with Neon** – append `?sslmode=require` (already present in the example snippet).
- **`Unauthorized` GraphQL errors** – clients must send `Authorization: Bearer <token>` headers obtained via the `register` or `login` mutations.

## Technologies

- [NestJS](https://nestjs.com/) with Apollo GraphQL
- [Prisma](https://www.prisma.io/) ORM
- Postgres (Neon friendly, works locally via Docker)
