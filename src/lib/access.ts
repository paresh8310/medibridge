import type { SectionId } from "./extract";
import type { DocumentCategory, FileKind } from "./types";

export type GrantDuration = "10m" | "1h" | "1d";

export const GRANT_DURATIONS: Array<{ value: GrantDuration; ms: number }> = [
  { value: "10m", ms: 10 * 60 * 1000 },
  { value: "1h", ms: 60 * 60 * 1000 },
  { value: "1d", ms: 24 * 60 * 60 * 1000 },
];

export interface SharedRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  date: string;
  hospital: string;
  doctor: string;
  summary: string;
  fileName: string;
  fileKind: FileKind;
  storagePath?: string;
}

export interface DoctorIdentity {
  name: string;
  registration: string;
}

export type GrantStatus = "active" | "used" | "expired" | "revoked";

export interface AccessGrant {
  id: string;
  /** Six digits, typed by the doctor when the QR cannot be scanned. */
  code: string;
  createdAt: string;
  expiresAt: string;
  duration: GrantDuration;
  patientName: string;
  sectionIds: SectionId[];
  records: SharedRecord[];
  openedAt: string | null;
  openedBy: DoctorIdentity | null;
  revokedAt: string | null;
  oneTime: boolean;
}

function randomHex(bytes: number) {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (value) => value.toString(16).padStart(2, "0")).join("");
}

export function newToken() {
  return randomHex(32);
}

export function newCode() {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(value).padStart(6, "0");
}

/** A random v4-shaped id. Works over http, where `crypto.randomUUID` is not available. */
export function newId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const SHA_CONSTANTS = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotateRight(value: number, bits: number) {
  return (value >>> bits) | (value << (32 - bits));
}

function sha256HexOfBytes(message: Uint8Array) {
  const bitLength = message.length * 8;
  const padded = new Uint8Array((((message.length + 8) >> 6) + 1) * 64);
  padded.set(message);
  padded[message.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLength / 4294967296));
  view.setUint32(padded.length - 4, bitLength >>> 0);

  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const words = new Uint32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) words[index] = view.getUint32(offset + index * 4);
    for (let index = 16; index < 64; index += 1) {
      const s0 = rotateRight(words[index - 15], 7) ^ rotateRight(words[index - 15], 18) ^ (words[index - 15] >>> 3);
      const s1 = rotateRight(words[index - 2], 17) ^ rotateRight(words[index - 2], 19) ^ (words[index - 2] >>> 10);
      words[index] = (words[index - 16] + s0 + words[index - 7] + s1) >>> 0;
    }

    let a = hash[0];
    let b = hash[1];
    let c = hash[2];
    let d = hash[3];
    let e = hash[4];
    let f = hash[5];
    let g = hash[6];
    let h = hash[7];

    for (let index = 0; index < 64; index += 1) {
      const S1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choice = (e & f) ^ (~e & g);
      const t1 = (h + S1 + choice + SHA_CONSTANTS[index] + words[index]) >>> 0;
      const S0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + majority) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }

    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }

  return Array.from(hash, (word) => word.toString(16).padStart(8, "0")).join("");
}

/** SHA-256 with a local fallback, because a phone opens the app over plain http. */
export async function sha256Hex(value: string) {
  const bytes = new TextEncoder().encode(value);
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  }
  return sha256HexOfBytes(bytes);
}

export function grantStatus(grant: AccessGrant, now = Date.now()): GrantStatus {
  if (grant.revokedAt) return "revoked";
  if (grant.oneTime && grant.openedAt) return "used";
  if (new Date(grant.expiresAt).getTime() <= now) return "expired";
  return "active";
}

export type TimeLeftKey =
  | "closed"
  | "soon"
  | "oneMinute"
  | "minutes"
  | "oneHour"
  | "hours"
  | "oneDay"
  | "days";

export interface TimeLeft {
  key: TimeLeftKey;
  count: number;
}

/** How long a link has left. Use one helper so the doctor page and list agree. */
export function timeLeft(expiresAt: string, now = Date.now()): TimeLeft {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return { key: "closed", count: 0 };
  if (ms < 60 * 1000) return { key: "soon", count: 0 };
  const minutes = Math.ceil(ms / (60 * 1000));
  if (minutes < 60) return { key: minutes === 1 ? "oneMinute" : "minutes", count: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { key: hours === 1 ? "oneHour" : "hours", count: hours };
  const days = Math.floor(hours / 24);
  return { key: days === 1 ? "oneDay" : "days", count: days };
}

export function durationMs(duration: GrantDuration) {
  return GRANT_DURATIONS.find((item) => item.value === duration)?.ms ?? GRANT_DURATIONS[0].ms;
}

export function durationFor(createdAt: string, expiresAt: string): GrantDuration {
  const span = new Date(expiresAt).getTime() - new Date(createdAt).getTime();
  const match = GRANT_DURATIONS.find((item) => Math.abs(item.ms - span) < 60 * 1000);
  return match?.value ?? "1h";
}

export function doctorAccessPath(code: string) {
  return `/doctor/access?code=${code}`;
}

export function emergencyPath(publicId: string) {
  return `/emergency/${publicId}`;
}

/** Base for links that a phone must reach. 127.0.0.1 on a phone means the phone itself. */
const publicBaseUrl = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim();

export function absoluteUrl(path: string) {
  if (typeof window === "undefined") return path;
  const origin = publicBaseUrl ? publicBaseUrl.replace(/\/$/, "") : window.location.origin;
  return `${origin}${path}`;
}
