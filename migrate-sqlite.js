"use strict";

require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { MongoClient } = require("mongodb");

async function main() {
  const sqlitePath = path.join(__dirname, "data", "curesync.sqlite");
  if (!fs.existsSync(sqlitePath)) {
    console.error("No data/curesync.sqlite file found. Nothing to migrate.");
    process.exitCode = 1;
    return;
  }

  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  let rows;
  try {
    rows = sqlite.prepare("SELECT key, value FROM app_data").all();
  } catch (error) {
    sqlite.close();
    console.error("Could not read SQLite table app_data:", error.message);
    process.exitCode = 1;
    return;
  }
  sqlite.close();

  const client = new MongoClient(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017");
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "curesync");
    const collection = db.collection("app_data");
    if (rows.length) {
      const operations = rows.map(row => ({
        updateOne: {
          filter: { _id: row.key },
          update: { $setOnInsert: { value: row.value, updatedAt: new Date() } },
          upsert: true
        }
      }));
      const result = await collection.bulkWrite(operations, { ordered: false });
      console.log(`SQLite rows read: ${rows.length}`);
      console.log(`MongoDB documents inserted: ${result.upsertedCount}`);
      console.log("Existing MongoDB records were preserved.");
    } else {
      console.log("SQLite app_data table is empty; nothing to migrate.");
    }
  } finally {
    await client.close();
  }
}

main().catch(error => {
  console.error("SQLite to MongoDB migration failed:", error.message);
  process.exitCode = 1;
});
