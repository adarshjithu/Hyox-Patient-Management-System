import mongoose from "mongoose";

export class DatabaseConfigError extends Error {
  readonly code = "MONGODB_URI_MISSING";
  constructor(
    message = "MONGODB_URI is not configured. Please add your MongoDB Atlas connection string to .env.local."
  ) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export class DatabaseConnectionError extends Error {
  readonly code = "MONGODB_CONNECTION_FAILED";
  constructor(
    message = "Unable to connect to the database. Please check the configuration."
  ) {
    super(message);
    this.name = "DatabaseConnectionError";
  }
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};
globalThis.mongooseCache = cached;

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "hyox_patient_records";

  if (!uri) {
    throw new DatabaseConfigError();
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        dbName,
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      })
      .then((instance) => {
        cached.conn = instance;
        return instance;
      })
      .catch((error) => {
        cached.promise = null;
        cached.conn = null;
        throw error;
      });
  }

  try {
    return await cached.promise;
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      throw err;
    }
    throw new DatabaseConnectionError();
  }
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  configured: boolean;
  errorCode?: string;
  message: string;
}> {
  if (!isMongoConfigured()) {
    return {
      ok: false,
      configured: false,
      errorCode: "MONGODB_URI_MISSING",
      message:
        "Database connection string is missing. Configure MONGODB_URI in .env.local to connect to MongoDB Atlas.",
    };
  }

  try {
    const conn = await connectToDatabase();
    const admin = conn.connection.db?.admin();
    if (admin) {
      await admin.ping();
    }
    return {
      ok: true,
      configured: true,
      message: "Connected to MongoDB",
    };
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return {
        ok: false,
        configured: false,
        errorCode: err.code,
        message: err.message,
      };
    }
    return {
      ok: false,
      configured: true,
      errorCode: "MONGODB_CONNECTION_FAILED",
      message: "Unable to connect to the database. Please check the configuration.",
    };
  }
}
