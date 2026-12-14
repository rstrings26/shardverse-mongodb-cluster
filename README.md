# Assignment 3 – MongoDB Sharded Cluster + Full-Stack CRUD

```
cluster/    PowerShell + mongosh scripts to start/initialise the sharded cluster
backend/    Node.js / Express REST API (connects via mongos :27017)
frontend/   Plain HTML/CSS/JS single-page CRUD UI
docs/       API reference, test table, screenshots
```

## Ports

| Process | Replica set | Port | Data folder |
|---|---|---|---|
| Config server 1 | cfgRS | 27019 | C:\mongo-cluster\cfg1 |
| Config server 2 | cfgRS | 27020 | C:\mongo-cluster\cfg2 |
| Config server 3 | cfgRS | 27021 | C:\mongo-cluster\cfg3 |
| Shard 1 | shard1RS | 27018 | C:\mongo-cluster\shard1 |
| Shard 2 | shard2RS | 27022 | C:\mongo-cluster\shard2 |
| mongos router | – | 27017 | – |
| Backend API | – | 3000 | – |
| Frontend (static) | – | 5500 | – |

## Quick start

Easiest way after first-time setup: double-click `START-ALL.bat` to start the cluster and app, and `STOP-ALL.bat` to stop them.

1. Install MongoDB Community Server + mongosh (add to PATH).
2. **First time only** (PowerShell):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\cluster\start-cluster.ps1
   powershell -ExecutionPolicy Bypass -File .\cluster\init-cluster.ps1
   ```
   This initiates the 3 replica sets, starts mongos, adds both shards, shards `UniversityDB.students` on a hashed `studentId`, and seeds 1000 students.
3. **Later runs:** `.\cluster\start-cluster.ps1 -WithMongos`
4. **App (API + frontend together):**
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\start-app.ps1
   ```
   Opens http://localhost:5500. Stop with `.\stop-app.ps1` (leaves MongoDB running).
   Or run them separately: [backend/README.md](backend/README.md), [frontend/README.md](frontend/README.md)

## Gotchas we hit

- **`mongos.exe` missing:** the MongoDB Windows installer treats the router as an optional feature. If a silent/winget install skips it, run the MSI interactively and tick "Router (mongos)", or install with `ADDLOCAL=ServerNoService,Router,MiscellaneousTools`.
- **Default `MongoDB` service holds port 27017:** stop it (Administrator PowerShell) and set it to Manual before starting mongos.
- **Keep ~1 GB of free disk space.** `sh.shardCollection` refuses to run with under 500 MB free, and each of the 5 mongod nodes pre-allocates ~200 MB.
- **Shard the collection while it is still empty, then insert.** With a hashed key this pre-splits chunks across both shards (we saw 520/480 docs); inserting first leaves everything on one shard.

See [docs/](docs/) for the API reference, test table and screenshots.

## Deploying the online demo (Vercel + MongoDB Atlas)

The sharded cluster runs locally. The hosted copy is a view-only demo backed by a free, non-sharded Atlas database.

1. Create a free Atlas cluster and a database user; under Network Access allow `0.0.0.0/0` (use a strong password).
2. Load sample data: `mongosh "<connection string>" --username <user> --file cluster/js/seed-online.js`
3. Import this repository in Vercel and add the environment variable `MONGODB_URI`.

Set `READ_ONLY=false` only if you want visitors to be able to change records (there is no login).

## Deploying the online demo on Railway

One Railway service runs both the website and the API (`npm start`).

1. New Project, Deploy from GitHub repo, pick this repository.
2. In the same project add a database: New, Database, MongoDB.
3. In the app service add variables: `MONGODB_URI=${{MongoDB.MONGO_URL}}` and `SEED_SAMPLE=true`.
4. Under Settings, Networking, choose Generate Domain.

The hosted database is not sharded, and there is no login: set `READ_ONLY=true` to make it view-only.
