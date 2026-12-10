const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  const isProduction = process.env.NODE_ENV === 'production';

  const getSanitizedHost = (uri) => {
    if (!uri) return 'unknown';
    try {
      const match = uri.match(/@([^/?]+)/);
      if (match) return match[1];
      const direct = uri.replace(/mongodb(\+srv)?:\/\//, '').split('/')[0];
      return direct.replace(/.*@/, '');
    } catch {
      return 'cluster-host';
    }
  };

  const expectedHost = 'cluster0.mbqrblk.mongodb.net';
  const actualHost = getSanitizedHost(mongoUri);
  const hostMatches = actualHost === expectedHost;

  console.log(`[Database] MongoDB URI configured: ${!!mongoUri}`);
  console.log(`[Database] Expected host matched: ${hostMatches} (expected: ${expectedHost}, actual: ${actualHost})`);
  console.log(`[Database] Environment: ${isProduction ? 'production' : 'development'}`);

  if (!mongoUri) {
    const msg = 'MONGO_URI environment variable is not set.';
    console.error(`[Database Error] ${msg}`);
    throw new Error(msg);
  }

  const hasPlaceholder =
    mongoUri.includes('<db_password>') ||
    mongoUri.includes('<password>') ||
    mongoUri.includes('YOUR_PASSWORD');

  if (hasPlaceholder) {
    const msg = 'MONGO_URI contains an unreplaced password placeholder.';
    console.error(`[Database Error] ${msg}`);
    throw new Error(msg);
  }

  // Connection options optimized for serverless environments (Render, Vercel, etc.)
  const connectionOptions = {
    dbName: 'labloop_db',
    // Connection pool settings
    maxPoolSize: 10, // Maintain up to 10 socket connections
    minPoolSize: 2,  // Keep at least 2 connections open
    // Timeout settings
    serverSelectionTimeoutMS: isProduction ? 10000 : 5000,
    socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    // Heartbeat settings
    heartbeatFrequencyMS: 10000,
    // Retry settings
    retryWrites: true,
    retryReads: true,
  };

  if (isProduction) {
    console.log('[Database] Production mode: attempting MongoDB Atlas connection only...');
    try {
      const conn = await mongoose.connect(mongoUri, connectionOptions);
      console.log(`[Database] MongoDB Atlas Connected Successfully to: ${actualHost}`);
      console.log(`[Database] Active Database: ${conn.connection.name}`);
      return conn;
    } catch (err) {
      console.error(`[Database Error] Atlas authentication/connection failed: ${err.message}`);
      console.error('[Database Error] Production deployment requires valid MongoDB Atlas credentials.');
      throw err;
    }
  }

  console.log('[Database] Development mode: attempting Atlas, then local, then in-memory fallback...');

  if (!hasPlaceholder) {
    try {
      const conn = await mongoose.connect(mongoUri, connectionOptions);
      console.log(`[Database] MongoDB Atlas Connected Successfully to: ${actualHost}`);
      console.log(`[Database] Active Database: ${conn.connection.name}`);
      return conn;
    } catch (atlasErr) {
      console.warn(`[Database Warning] Atlas connection to ${actualHost} failed (${atlasErr.message}). Trying local...`);
    }
  }

  const localUri = 'mongodb://127.0.0.1:27017/labloop_db';
  try {
    const conn = await mongoose.connect(localUri, {
      ...connectionOptions,
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[Database] Connected to Local MongoDB: ${conn.connection.host}`);
    console.log(`[Database] Active Database: ${conn.connection.name}`);
    return conn;
  } catch (localErr) {
    console.warn(`[Database Warning] Local MongoDB on 27017 unavailable (${localErr.message}).`);
  }

  console.warn('[Database Fallback] Starting MongoMemoryServer for local development only...');
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const mongod = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '8.2.6' },
  });
  const memUri = mongod.getUri();
  const conn = await mongoose.connect(memUri, { dbName: 'labloop_db' });
  console.log(`[Database] Connected to In-Memory MongoDB at: ${memUri}`);
  console.log(`[Database] Active Database: ${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;