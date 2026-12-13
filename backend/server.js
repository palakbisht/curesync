'use strict';

// CureSync API — MongoDB-backed compatibility layer for the existing UI.
// The current frontend uses CureSyncDB's synchronous key/value interface;
// this API persists those records in MongoDB without forcing a rewrite of
// every legacy page at once.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.DB_NAME || 'CureSync';
const COLLECTION_NAME = 'curesync_records';

app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '5mb' }));

let client;
let records;

function requireDatabase(req, res, next) {
  if (!records) return res.status(503).json({ error: 'Database is not connected. Check backend/.env and restart the backend.' });
  next();
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'CureSync API', database: records ? 'connected' : 'disconnected' });
});

// Return the full key/value snapshot expected by public/legacy/db.js.
app.get('/api/db/snapshot', requireDatabase, async (req, res, next) => {
  try {
    const docs = await records.find({}, { projection: { _id: 1, value: 1 } }).toArray();
    const data = Object.create(null);
    for (const doc of docs) data[String(doc._id)] = doc.value;
    res.json({ data });
  } catch (error) { next(error); }
});

// One-time import of older browser data. Do not import login credentials.
app.post('/api/db/bootstrap', requireDatabase, async (req, res, next) => {
  try {
    const input = req.body && typeof req.body === 'object' ? req.body : {};
    const entries = Object.entries(input).filter(([key]) => key !== 'loggedInUser');
    if (entries.length) {
      await records.bulkWrite(entries.map(([key, value]) => ({
        updateOne: { filter: { _id: key }, update: { $setOnInsert: { value: String(value) } }, upsert: true }
      })), { ordered: false });
    }
    res.json({ ok: true, imported: entries.length });
  } catch (error) { next(error); }
});

app.put('/api/db/item/:key', requireDatabase, async (req, res, next) => {
  try {
    const key = String(req.params.key || '');
    if (!key || key.length > 180) return res.status(400).json({ error: 'Invalid record key.' });
    if (!Object.prototype.hasOwnProperty.call(req.body || {}, 'value')) return res.status(400).json({ error: 'Missing value.' });
    await records.updateOne({ _id: key }, { $set: { value: String(req.body.value) } }, { upsert: true });
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.delete('/api/db/item/:key', requireDatabase, async (req, res, next) => {
  try {
    await records.deleteOne({ _id: String(req.params.key || '') });
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.delete('/api/db/all', requireDatabase, async (req, res, next) => {
  try {
    // Intentionally requires an explicit confirmation header to prevent an
    // accidental click from wiping all hospital records.
    if (req.get('x-curesync-confirm') !== 'DELETE-ALL-RECORDS') {
      return res.status(403).json({ error: 'Bulk deletion is disabled unless explicitly confirmed by an administrator.' });
    }
    await records.deleteMany({});
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.use((error, req, res, next) => {
  console.error('[CureSync API]', error.message);
  res.status(500).json({ error: 'CureSync API request failed.' });
});

async function start() {
  if (!MONGO_URI) {
    console.error('Missing MONGO_URI. Copy backend/.env.example to backend/.env and add your MongoDB connection string.');
    process.exit(1);
  }
  client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(DB_NAME);
  records = db.collection(COLLECTION_NAME);
  await records.createIndex({ updatedAt: 1 }).catch(() => {});
  app.listen(PORT, () => console.log(`CureSync API connected to MongoDB and listening at http://localhost:${PORT}`));
}

start().catch(async (error) => {
  console.error('Could not connect to MongoDB:', error.message);
  console.error('Check your Atlas Network Access IP allowlist, database username/password, and MONGO_URI.');
  if (client) await client.close().catch(() => {});
  process.exit(1);
});

process.on('SIGINT', async () => { if (client) await client.close().catch(() => {}); process.exit(0); });
process.on('SIGTERM', async () => { if (client) await client.close().catch(() => {}); process.exit(0); });
