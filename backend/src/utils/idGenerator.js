import crypto from "crypto";

export function generatePrefixedId(prefix, randomLength = 8) {
  const year = new Date().getFullYear();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(randomLength);
  let suffix = "";
  for (let i = 0; i < randomLength; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${year}-${suffix}`;
}

export async function generateUniqueModelId(
  Model,
  field,
  prefix,
  randomLength = 6,
) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generatePrefixedId(prefix, randomLength);
    const exists = await Model.exists({ [field]: candidate });
    if (!exists) return candidate;
  }
  throw new Error(`Unable to generate unique ${field} for ${prefix}`);
}
