import mongoose from "mongoose";

function isPlaceholderUri(uri) {
  return (
    !uri ||
    !uri.trim() ||
    uri.includes("<username>") ||
    uri.includes("<password>") ||
    uri.includes("<cluster>")
  );
}

export async function connectDb(uri = process.env.MONGODB_URI) {
  if (isPlaceholderUri(uri)) {
    console.warn(
      "MONGODB_URI is not set in server/.env. Health route is active, but login and report saving require MongoDB."
    );
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    await mongoose.connect(uri.trim(), {
      serverSelectionTimeoutMS: 5000,
    });
    await mongoose.connection.db.admin().ping();
    console.log("Connected to MongoDB and database ping succeeded");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
}

export async function pingDb() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return { ok: false, ping: null };
  }
  const result = await mongoose.connection.db.admin().ping();
  return { ok: result?.ok === 1, ping: result };
}

export function getDbStatus() {
  if (isPlaceholderUri(process.env.MONGODB_URI)) {
    return { dbConnected: false, dbStatus: "not_configured" };
  }

  const isConnected = mongoose.connection.readyState === 1;
  return {
    dbConnected: isConnected,
    dbStatus: isConnected ? "connected" : "disconnected",
  };
}
