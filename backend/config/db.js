const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sri_rama_kirana';
  const useMemoryFallback = process.env.USE_MEMORY_DB === 'true';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    console.log(`MongoDB connected: ${uri}`);
    return mongoose.connection;
  } catch (err) {
    if (!useMemoryFallback) {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    }
    console.warn('Local MongoDB not reachable. Starting in-memory MongoDB for development/testing...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`In-memory MongoDB connected: ${memUri}`);
    return mongoose.connection;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
