import crypto from "crypto";

interface DemoTokenEntry {
  email: string;
  expiresAt: number;
}

declare global {
  var demoLoginTokens: Map<string, DemoTokenEntry> | undefined;
}

const tokenStore = globalThis.demoLoginTokens ?? new Map<string, DemoTokenEntry>();
globalThis.demoLoginTokens = tokenStore;

export function isDemoLoginEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ENABLE_DEMO_LOGIN === "true"
  );
}

export function issueDemoToken(email: string): string {
  const now = Date.now();
  for (const [k, v] of tokenStore.entries()) {
    if (v.expiresAt <= now) {
      tokenStore.delete(k);
    }
  }

  const token = crypto.randomBytes(32).toString("hex");
  tokenStore.set(token, {
    email: email.toLowerCase(),
    expiresAt: now + 60_000,
  });
  return token;
}

export function consumeDemoToken(email: string, token: string): boolean {
  const entry = tokenStore.get(token);
  if (!entry) return false;
  tokenStore.delete(token);
  if (entry.expiresAt <= Date.now()) return false;
  return entry.email === email.toLowerCase();
}
