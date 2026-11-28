const mongoose = require('mongoose');

let mongoMemoryServer = null;

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (uri) {
    try {
      console.log(`[Database] Attempting connection to MongoDB at: ${uri}`);
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 4000
      });
      console.log('✅ [Database] Connected successfully to provided MongoDB URI');
      return;
    } catch (err) {
      console.warn(`⚠️ [Database] Connection to MONGODB_URI failed: ${err.message}. Falling back to in-memory instance.`);
    }
  }

  // Attempt standard local mongod first
  try {
    const defaultLocalUri = 'mongodb://127.0.0.1:27017/livestream_db';
    console.log(`[Database] Attempting connection to local MongoDB at: ${defaultLocalUri}`);
    await mongoose.connect(defaultLocalUri, {
      serverSelectionTimeoutMS: 2000
    });
    console.log('✅ [Database] Connected successfully to local MongoDB');
    return;
  } catch (err) {
    console.log(`ℹ️ [Database] Local MongoDB not available: ${err.message}`);
  }

  // Try MongoMemoryServer
  try {
    console.log('[Database] Starting embedded MongoMemoryServer...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongoMemoryServer = await MongoMemoryServer.create();
    const memUri = mongoMemoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`✅ [Database] Connected to embedded MongoMemoryServer at ${memUri}`);
  } catch (err) {
    console.error('❌ [Database] Could not start MongoMemoryServer:', err.message);
    throw err;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
  console.log('[Database] Disconnected');
}

module.exports = { connectDB, disconnectDB };
