const express = require('express');
const cors = require('cors');
const { ping } = require('./db');
const studentRoutes = require('./routes/students');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '100kb' }));

// The online (Vercel) copy has no login, so it is view-only unless READ_ONLY=false is set.
const readOnly = process.env.READ_ONLY ? process.env.READ_ONLY === 'true' : Boolean(process.env.VERCEL);

app.get('/api/health', async (req, res) => {
  try {
    await ping();
    res.status(200).json({ status: 'ok', api: 'running', mongodb: 'reachable', readOnly });
  } catch (e) {
    res.status(503).json({ status: 'degraded', api: 'running', mongodb: 'unreachable', readOnly });
  }
});

app.use('/api/students', (req, res, next) => {
  if (readOnly && !['GET', 'HEAD', 'OPTIONS'].includes(req.method))
    return res.status(403).json({ error: 'This online demo is view-only.' });
  next();
}, studentRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint not found.' }));

// Central error handler: logs details server-side, returns only safe messages to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed')
    return res.status(400).json({ error: 'Malformed JSON in request body.' });
  if (err.type === 'entity.too.large')
    return res.status(400).json({ error: 'Request body too large.' });
  if (err.code === 11000)
    return res.status(409).json({ error: 'Duplicate studentId.' });

  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}:`, err.name, err.message);

  const dbDown = ['MongoServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError', 'MongoTopologyClosedError']
    .includes(err.name);
  if (dbDown)
    return res.status(503).json({ error: 'Database is temporarily unavailable. Please try again shortly.' });

  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
