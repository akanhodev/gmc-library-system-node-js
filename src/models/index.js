/**
 * Domain Models
 *
 * Plain data-carrying classes. No I/O, no side-effects — just state and
 * domain logic that belongs on the entity itself (e.g. "is this book available?").
 */

import { generateId } from "../utils/helpers.js";

// ── Book ───────────────────────────────────────

export class Book {
  constructor({ id, title, author, isbn, genre, year, copies = 1 }) {
    this.id     = id ?? generateId("book");
    this.title  = title;
    this.author = author;
    this.isbn   = isbn;
    this.genre  = genre;
    this.year   = year;
    this.totalCopies     = copies;
    this.availableCopies = copies;
    this.createdAt       = new Date();
  }

  get isAvailable() {
    return this.availableCopies > 0;
  }

  checkout() {
    if (!this.isAvailable) throw new Error(`"${this.title}" has no available copies`);
    this.availableCopies--;
  }

  returnCopy() {
    if (this.availableCopies >= this.totalCopies) {
      throw new Error(`All copies of "${this.title}" are already in`);
    }
    this.availableCopies++;
  }

  toJSON() {
    return { ...this };
  }
}

// ── Member ─────────────────────────────────────

export class Member {
  static MAX_LOANS = 5;

  constructor({ id, name, email, membershipType = "standard" }) {
    this.id             = id ?? generateId("mem");
    this.name           = name;
    this.email          = email;
    this.membershipType = membershipType;
    this.activeLoans    = 0;
    this.joinedAt       = new Date();
  }

  get canBorrow() {
    const limit =
      this.membershipType === "premium" ? Member.MAX_LOANS * 2 : Member.MAX_LOANS;
    return this.activeLoans < limit;
  }

  toJSON() {
    return { ...this };
  }
}

// ── Loan ───────────────────────────────────────

export class Loan {
  constructor({ id, bookId, memberId, dueDate }) {
    this.id         = id ?? generateId("loan");
    this.bookId     = bookId;
    this.memberId   = memberId;
    this.checkoutDate = new Date();
    this.dueDate      = dueDate;
    this.returnedDate = null;
    this.status       = "active"; // active | returned | overdue
  }

  markReturned() {
    this.returnedDate = new Date();
    this.status       = "returned";
  }

  markOverdue() {
    this.status = "overdue";
  }

  toJSON() {
    return { ...this };
  }
}
