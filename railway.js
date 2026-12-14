// Railway entry point: one server for both the website and the API.
require('dotenv').config();
// No login exists, so the hosted copy is view-only unless READ_ONLY=false is set.
process.env.READ_ONLY = process.env.READ_ONLY || 'true';

const path = require('path');
const express = require('express');
const app = require('./backend/src/app');
const { getCollection } = require('./backend/src/db');

app.use(express.static(path.join(__dirname, 'frontend')));

// Fills an empty database with 1000 sample students when SEED_SAMPLE=true.
async function seed(attempt = 1) {
  try {
    const col = getCollection();
    if (await col.countDocuments()) return;
    const docs = Array.from({ length: 1000 }, (_, n) => {
      const i = n + 1;
      return {
        studentId: i,
        name: `Student ${i}`,
        department: i % 2 === 0 ? 'CS' : 'SE',
        semester: (i % 8) + 1,
        email: `student${i}@example.edu`,
        cgpa: Number((2 + Math.random() * 2).toFixed(2))
      };
    });
    await col.createIndex({ studentId: 1 }, { unique: true });
    await col.insertMany(docs);
    console.log(`Inserted ${docs.length} sample students.`);
  } catch (e) {
    console.error('Seeding failed:', e.message);
    if (attempt < 5) setTimeout(() => seed(attempt + 1), 5000);
  }
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`ShardVerse listening on port ${port}`);
  // Prints the database host only, never the user name or password.
  const uri = process.env.MONGODB_URI || process.env.MONGO_URL;
  console.log(uri ? `Database host: ${uri.split('@').pop().replace(/^mongodb(\+srv)?:\/\//, '').split('/')[0]}`
    : 'MONGODB_URI is NOT set, so the app is trying localhost. Add it in Variables and redeploy.');
  if (process.env.SEED_SAMPLE === 'true') seed();
});
