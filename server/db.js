const { MongoClient, ServerApiVersion } = require('mongodb');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const uri = (process.env.MONGODB_URI || '').trim();
const dbName = (process.env.DB_NAME || 'careledger_db').trim();

let client = null;
let db = null;

function validateUri() {
  if (!uri) {
    throw new Error(
      'MONGODB_URI is missing in .env. Copy .env.example to .env and paste your MongoDB Atlas connection string.'
    );
  }
  if (
    uri.includes('<username>') ||
    uri.includes('<password>') ||
    uri.includes('<db_password>') ||
    uri.includes('<cluster-url>')
  ) {
    throw new Error(
      'MONGODB_URI in .env still contains placeholder text (<username>, <password>, or <cluster-url>). Replace it with your real MongoDB Atlas credentials.'
    );
  }
}

async function connectDB() {
  if (db) return db;
  validateUri();

  client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: false,
      deprecationErrors: true,
    },
    connectTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await client.connect();
    await client.db('admin').command({ ping: 1 });
    db = client.db(dbName);
    return db;
  } catch (err) {
    const msg = err.message || '';
    if (msg.includes('IP') || msg.includes('whitelist') || err.name === 'MongoServerSelectionError') {
      throw new Error(
        `Could not reach MongoDB Atlas (${msg}). In Atlas -> Security -> Network Access, add 0.0.0.0/0 (Allow Access from Anywhere) and wait ~60 seconds.`
      );
    }
    if (msg.includes('bad auth') || msg.includes('Authentication failed')) {
      throw new Error(
        'MongoDB Atlas authentication failed. Check your database username/password in .env (and URL-encode special characters like @, #, %, : in the password).'
      );
    }
    throw err;
  }
}

async function getDB() {
  if (!db) {
    return connectDB();
  }
  return db;
}

async function getNextSequence(name) {
  const database = await getDB();
  const res = await database.collection('counters').findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return res.seq;
}

async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

module.exports = { connectDB, getDB, getNextSequence, closeDB };
