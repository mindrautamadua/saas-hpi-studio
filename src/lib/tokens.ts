import { randomBytes, randomInt } from "node:crypto";

// Alfabet tanpa karakter ambigu (0/O, 1/I/L) agar mudah dibaca/diketik.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Token panjang untuk URL isian (tidak rahasia, tapi sulit ditebak). */
export function genToken(): string {
  return randomBytes(18).toString("hex"); // 36 hex chars
}

/** Secret code pendek (gerbang isian) — default 6 karakter. */
export function genCode(len = 6): string {
  let s = "";
  for (let i = 0; i < len; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}
