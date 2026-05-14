/**
 * Reusable Utilities
 */

import { randomUUID } from "node:crypto";

// ── ID Generation ──────────────────────────────

export function generateId(prefix = "") {
  const uuid = randomUUID().split("-")[0]; // short 8-char hex
  return prefix ? `${prefix}_${uuid}` : uuid;
}

// ── Date Helpers ───────────────────────────────

export function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

export function daysBetween(a, b) {
  const ms = Math.abs(new Date(b) - new Date(a));
  return Math.ceil(ms / 86_400_000);
}

export function isOverdue(dueDate) {
  return new Date(dueDate) < new Date();
}

// ── Validation ─────────────────────────────────

export function requireFields(obj, fields) {
  const missing = fields.filter((f) => obj[f] == null || obj[f] === "");
  if (missing.length) {
    throw new Error(`Missing required fields: ${missing.join(", ")}`);
  }
}

// ── Deep Freeze ────────────────────────────────

export function deepFreeze(obj) {
  for (const val of Object.values(obj)) {
    if (val && typeof val === "object") deepFreeze(val);
  }
  return Object.freeze(obj);
}
