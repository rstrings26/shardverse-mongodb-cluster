require('dotenv').config();
const app = require('./app');
const { close } = require('./db');

const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  console.log(`Students API listening on http://localhost:${port}  (MongoDB via ${process.env.MONGODB_URI})`);
});

const shutdown = async () => {
  server.close();
  await close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
