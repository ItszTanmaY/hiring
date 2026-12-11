import dns from "node:dns";
import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.__mongooseCache = cached;

async function connectWithSrvFallback(uri: string): Promise<typeof mongoose> {
  const options = {
    maxPoolSize: 10,
    bufferCommands: false,
    serverSelectionTimeoutMS: 6_000,
    connectTimeoutMS: 6_000,
  };

  try {
    return await mongoose.connect(uri, options);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    if (
      uri.startsWith("mongodb+srv://") &&
      /querySrv|ECONNREFUSED|ENOTFOUND/i.test(errMsg)
    ) {
      // Some local Windows/ISP DNS resolvers refuse SRV queries; retry once with public DNS
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      return await mongoose.connect(uri, options);
    }
    throw error;
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined in the server environment."
    );
  }

  if (!cached.promise) {
    cached.promise = connectWithSrvFallback(uri)
      .then((instance) => instance)
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
