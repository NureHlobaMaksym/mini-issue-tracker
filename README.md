# Mini Issue Tracker

A project and issue tracker with account registration, invitations, member management, a drag-and-drop board, assignment and comments.

Built with NestJS, TypeORM, SQLite, Vue 3 and TypeScript. Requires Node.js 24+ and Docker Compose.

## Setup

```sh
npm ci
npm run setup:env
```

Configuration is stored in `.env`; available settings are listed in `.env.example`. The setup command generates the private invitation encryption key. Keep `.env` out of Git.

## Run

```sh
docker compose up -d --build
npm run dev
```

Open http://127.0.0.1:5173. The backend and database run in Docker; the client runs locally. Stop the backend with `docker compose down`. Data persists in the `tracker-data` volume.

## Checks

```sh
npm run check
npm run lint
npm test
npm run build
```
