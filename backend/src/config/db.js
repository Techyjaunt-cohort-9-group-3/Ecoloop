import mongoose from "mongoose";

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error(
      "MONGO_URI is not set. Add it to backend/.env (see backend/.env.example).",
    );
  }

  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}
