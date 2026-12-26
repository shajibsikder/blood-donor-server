const { MongoClient } = require('mongodb');

// One shared MongoDB connection for the whole server (singleton).
let client = null;
let db = null;
let connectingPromise = null;

async function connectDB() {
  if (db) return db;
  if (connectingPromise) return connectingPromise;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn(
      '⚠️  MONGODB_URI is not set. Server will start, but database routes will return 503.'
    );
    return null;
  }

  connectingPromise = (async () => {
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 });
    await client.connect();
    db = client.db(process.env.MONGODB_DB_NAME || 'roktosetu');
    console.log(`✅ Connected to MongoDB database "${db.databaseName}"`);
    return db;
  })();

  try {
    return await connectingPromise;
  } catch (error) {
    // Do not crash the server if the database is unreachable.
    console.error('❌ MongoDB connection failed:', error.message);
    client = null;
    db = null;
    return null;
  } finally {
    connectingPromise = null;
  }
}

function getDB() {
  if (!db) {
    const error = new Error('Database is not connected. Please try again later.');
    error.statusCode = 503;
    throw error;
  }
  return db;
}

function isConnected() {
  return Boolean(db);
}

// Shortcut for the collections used in this project.
// Note: BetterAuth (in the Next.js client) owns the `user` collection.
function collections() {
  const database = getDB();
  return {
    users: database.collection('user'),
    donationRequests: database.collection('donationRequests'),
    funds: database.collection('funds'),
    contactMessages: database.collection('contactMessages'),
  };
}

async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

module.exports = { connectDB, getDB, isConnected, collections, closeDB };
