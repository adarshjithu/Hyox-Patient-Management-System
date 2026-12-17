/**
 * Secure CLI helper to create a staff user account in MongoDB.
 * Usage:
 *   node scripts/create-user.mjs "<Full Name>" "<email>" "<password>" "<role>"
 * Roles: admin | physician | clinician | technician | staff
 */
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const [, , name, email, password, role = "clinician"] = process.argv;

if (!name || !email || !password) {
  console.error(
    'Usage: node scripts/create-user.mjs "<Full Name>" "<email>" "<password>" "<role>"'
  );
  process.exit(1);
}

if (password.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}

const allowedRoles = ["admin", "physician", "clinician", "technician", "staff"];
if (!allowedRoles.includes(role)) {
  console.error(`Role must be one of: ${allowedRoles.join(", ")}`);
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "hyox_patient_records";

if (!uri) {
  console.error("MONGODB_URI is not set in .env.local");
  process.exit(1);
}

await mongoose.connect(uri, { dbName });

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true },
    passwordHash: String,
    role: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "users" }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);
const existing = await User.findOne({ email: email.toLowerCase() });

if (existing) {
  console.error("A user with this email already exists.");
  await mongoose.disconnect();
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);
const user = await User.create({
  name,
  email: email.toLowerCase(),
  passwordHash,
  role,
  isActive: true,
});

console.log(`Created user ${user.email} with role ${user.role}.`);
await mongoose.disconnect();
