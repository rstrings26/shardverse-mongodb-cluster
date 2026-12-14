# Backend – Students REST API (Node.js / Express)

Connects to the sharded cluster **through mongos** (`localhost:27017`), never to a shard directly.

## Setup

```powershell
cd backend
npm install
copy .env.example .env     # then edit if needed (.env is git-ignored)
npm start                  # http://localhost:3000
```

Environment variables (`.env`):

| Variable | Default | Purpose |
|---|---|---|
| MONGODB_URI | mongodb://localhost:27017 | mongos address |
| DATABASE_NAME | UniversityDB | database |
| COLLECTION_NAME | students | collection |
| PORT | 3000 | API port |
| CORS_ORIGIN | * | allowed frontend origin |

## Structure

```
src/server.js              process entry, graceful shutdown
src/app.js                 express app, /api/health, central error handler
src/db.js                  MongoDB connection (short timeouts, auto-reconnect)
src/routes/students.js     route table
src/controllers/students.js  CRUD handlers
src/validation.js          input validation rules
```

## Endpoints

See [../docs/API.md](../docs/API.md). Status codes used: 200, 201, 400, 404, 409, 500, plus 503 when MongoDB is unreachable.

## Notes

- Duplicate `studentId` is rejected with 409. A unique index cannot be created on a collection sharded by a *hashed* key, so uniqueness is enforced in the API.
- Stack traces and driver errors are logged on the server only; clients get generic messages.
