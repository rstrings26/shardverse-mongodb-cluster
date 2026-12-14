# Frontend – Student Manager (HTML/CSS/JS)

No build step. Start the backend first (see `../backend/README.md`), then serve this folder:

```powershell
cd frontend
python -m http.server 5500
```

Open http://localhost:5500

The API base URL is the `API` constant at the top of `app.js` (default `http://localhost:3000/api`).

## Design

Green gradient hero with a live student counter, a dark side panel with live department allocation (click a row to filter), and a white records card. Plain CSS, no external fonts or libraries.

## Features

- Header with live API / MongoDB status (polls `/api/health` every 10 s)
- Student table, name search, department filter, pagination with page size
- Add student, edit student (pre-filled), view details, delete with confirmation dialog
- Success/error banner, backend validation errors shown in the form
- Loading indicator; buttons are disabled while a request runs (no double submits)
