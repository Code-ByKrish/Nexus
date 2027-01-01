import mongoose from 'mongoose';

let usingMongo = false;

export async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    console.log('[NEXUS DB] No MONGO_URI configured — using persistent local JSON store (server/src/data/nexus-db.json).');
    usingMongo = false;
    return false;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    usingMongo = true;
    console.log('[NEXUS DB] Connected to MongoDB.');
    return true;
  } catch (err) {
    console.warn(`[NEXUS DB] MongoDB connection failed (${err.message}). Falling back to persistent local JSON store.`);
    usingMongo = false;
    return false;
  }
}

export function isMongoConnected() {
  return usingMongo && mongoose.connection.readyState === 1;
}
