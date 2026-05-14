/**
 * LibraryItemFactory — Factory Pattern
 *
 * Centralises object creation so the rest of the codebase never calls
 * `new Book(...)` directly. This lets us add new item types (DVD,
 * magazine, audiobook) without touching existing service code.
 */

import { Book, Member, Loan } from "../models/index.js";
import { requireFields, daysFromNow } from "../utils/helpers.js";

// ── Catalogue of creators keyed by type string ──

const bookDefaults = { genre: "General", copies: 1 };

const creators = {
  // ---------- Books ----------
  book(data) {
    requireFields(data, ["title", "author", "isbn"]);
    return new Book({ ...bookDefaults, ...data });
  },

  ebook(data) {
    requireFields(data, ["title", "author", "isbn"]);
    // E-books have unlimited copies by convention.
    return new Book({ ...bookDefaults, ...data, copies: Infinity });
  },

  reference(data) {
    requireFields(data, ["title", "author", "isbn"]);
    // Reference books can't be checked out — 0 "borrowable" copies.
    return new Book({ ...bookDefaults, ...data, copies: 0 });
  },

  // ---------- Members ----------
  member(data) {
    requireFields(data, ["name", "email"]);
    return new Member(data);
  },

  // ---------- Loans ----------
  loan(data) {
    requireFields(data, ["bookId", "memberId"]);
    const loanDays = data.loanDays ?? 14;
    return new Loan({ ...data, dueDate: daysFromNow(loanDays) });
  },
};

// ── Public factory function ────────────────────

/**
 * Create a library entity by type.
 *
 * @param {"book"|"ebook"|"reference"|"member"|"loan"} type
 * @param {object} data
 */
export function createLibraryItem(type, data) {
  const creator = creators[type];
  if (!creator) {
    throw new Error(
      `Unknown item type "${type}". Valid types: ${Object.keys(creators).join(", ")}`
    );
  }
  return creator(data);
}

/**
 * Register a custom creator at runtime (open/closed principle).
 *
 * @param {string} type
 * @param {(data: object) => object} creatorFn
 */
export function registerItemType(type, creatorFn) {
  if (creators[type]) throw new Error(`Type "${type}" is already registered`);
  creators[type] = creatorFn;
}
