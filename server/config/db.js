const mongoose = require('mongoose');
const { getEnv } = require('./env');

// Cache connection across serverless invocations (Vercel)
let cached = global.__dineqrMongoose;
if (!cached) {
  cached = global.__dineqrMongoose = { conn: null, promise: null };
}

async function connectDB(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cached.conn) {
    return cached.conn;
  }

  const { mongodbUri } = getEnv();
  const targetUri = uriOverride || mongodbUri;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(targetUri, {
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
}

module.exports = { connectDB };
