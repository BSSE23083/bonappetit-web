import { randomInt } from "node:crypto";

// No 0/O, 1/I/L, so codes are easy to read out over the phone.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Random, hard-to-guess reference such as "BA-7K3Q9". */
export function makeCode(prefix: "BA" | "CR") {
  let s = "";
  for (let i = 0; i < 5; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${s}`;
}

export function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}
