const { MongoClient } = require('mongodb');

let client;

// Connects through mongos (MONGODB_URI -> localhost:27017), never to a shard directly.
// Short timeouts so a stopped mongos produces a fast, graceful error instead of hanging.
function getClient() {
  if (!client) {
    client = new MongoClient(process.env.MONGODB_URI || process.env.MONGO_URL || 'mongodb://localhost:27017', {
      // An online database needs longer to connect on a cold start.
      serverSelectionTimeoutMS: process.env.VERCEL ? 8000 : 3000,
      connectTimeoutMS: process.env.VERCEL ? 8000 : 3000
    });
    // If the first connection fails the driver closes this client for good,
    // so forget it and make a new one on the next request.
    const created = client;
    created.on('topologyClosed', () => { if (client === created) client = undefined; });
  }
  return client;
}

// The driver connects lazily and reconnects automatically once mongos is back,
// so no restart of the API is needed after the cluster is restored.
function getCollection() {
  const c = getClient();
  return c
    .db(process.env.DATABASE_NAME || 'UniversityDB')
    .collection(process.env.COLLECTION_NAME || 'students');
}

async function ping() {
  await getClient().db('admin').command({ ping: 1 });
}

async function close() {
  if (client) await client.close();
}

module.exports = { getCollection, ping, close };
