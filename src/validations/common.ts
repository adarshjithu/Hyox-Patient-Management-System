import { z } from "zod";

export const signatureSchema = z.object({
  dataUrl: z.string().max(500_000).default(""),
  signerName: z.string().trim().max(150).default(""),
  signerRole: z.string().trim().max(150).default(""),
  signedAt: z.string().trim().max(80).default(""),
});

export type SignatureValue = z.infer<typeof signatureSchema>;

export const emptySignature = (): SignatureValue => ({
  dataUrl: "",
  signerName: "",
  signerRole: "",
  signedAt: "",
});

export const yesNoUnselectedSchema = z.enum(["", "Yes", "No"]).default("");
export const yesNoNaUnselectedSchema = z.enum(["", "Yes", "No", "NA"]).default("");

export function hasSignature(sig?: SignatureValue | null): boolean {
  if (!sig) return false;
  return Boolean(sig.dataUrl?.trim() || sig.signerName?.trim());
}
