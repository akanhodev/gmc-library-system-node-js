/**
 * LibraryService — Application Service Layer
 *
 * Orchestrates domain operations by composing injected dependencies:
 *   • storage adapters  (persist books, members, loans)
 *   • search engine     (find books by different strategies)
 *   • event bus         (broadcast domain events)
 *
 * Nothing here instantiates its own dependencies — they're all passed
 * in through the constructor, making the class easy to test with stubs.
 */

import { createLibraryItem } from "../factory/LibraryItemFactory.js";
import { isOverdue } from "../utils/helpers.js";

export class LibraryService {
  #books;
  #members;
  #loans;
  #searchEngine;
  #eventBus;

  /**
   * @param {object} deps
   * @param {import('../storage/InMemoryStorage.js').InMemoryStorage} deps.bookStorage
   * @param {import('../storage/InMemoryStorage.js').InMemoryStorage} deps.memberStorage
   * @param {import('../storage/InMemoryStorage.js').InMemoryStorage} deps.loanStorage
   * @param {import('../search/strategies.js').SearchEngine}          deps.searchEngine
   * @param {import('../core/EventBus.js').EventBus}                  deps.eventBus
   */
  constructor({ bookStorage, memberStorage, loanStorage, searchEngine, eventBus }) {
    this.#books        = bookStorage;
    this.#members      = memberStorage;
    this.#loans        = loanStorage;
    this.#searchEngine = searchEngine;
    this.#eventBus     = eventBus;
  }

  // ── Catalogue ──────────────────────────────────

  async addBook(data) {
    const book = createLibraryItem("book", data);
    await this.#books.save(book);
    this.#eventBus.emit("book:added", { book });
    return book;
  }

  async getBook(id) {
    return this.#books.findById(id);
  }

  async listBooks() {
    return this.#books.findAll();
  }

  async searchBooks(term, opts) {
    const all = await this.#books.findAll();
    return this.#searchEngine.search(all, term, opts);
  }

  // ── Members ────────────────────────────────────

  async registerMember(data) {
    const member = createLibraryItem("member", data);
    await this.#members.save(member);
    this.#eventBus.emit("member:registered", { member });
    return member;
  }

  async getMember(id) {
    return this.#members.findById(id);
  }

  // ── Checkout / Return ──────────────────────────

  async checkoutBook(bookId, memberId, { loanDays = 14 } = {}) {
    const book   = await this.#books.findById(bookId);
    const member = await this.#members.findById(memberId);

    if (!book)   throw new Error(`Book ${bookId} not found`);
    if (!member) throw new Error(`Member ${memberId} not found`);
    if (book.availableCopies <= 0) throw new Error(`"${book.title}" is not available`);

    const memberLimit = member.membershipType === "premium" ? 10 : 5;
    if (member.activeLoans >= memberLimit) {
      throw new Error(`${member.name} has reached the borrowing limit`);
    }

    // Persist updated state
    await this.#books.update(bookId, { availableCopies: book.availableCopies - 1 });
    await this.#members.update(memberId, { activeLoans: member.activeLoans + 1 });

    // Create loan record
    const loan = createLibraryItem("loan", { bookId, memberId, loanDays });
    await this.#loans.save(loan);

    this.#eventBus.emit("book:checked-out", { book, member, loan });
    return loan;
  }

  async returnBook(loanId) {
    const loan = await this.#loans.findById(loanId);
    if (!loan) throw new Error(`Loan ${loanId} not found`);
    if (loan.status === "returned") throw new Error("Book already returned");

    const book   = await this.#books.findById(loan.bookId);
    const member = await this.#members.findById(loan.memberId);

    // Update domain state
    const updatedLoan = { returnedDate: new Date(), status: "returned" };
    const updatedBook = { availableCopies: book.availableCopies + 1 };
    const updatedMember = { activeLoans: Math.max(0, member.activeLoans - 1) };

    // Persist
    await this.#loans.update(loanId, updatedLoan);
    await this.#books.update(loan.bookId, updatedBook);
    await this.#members.update(loan.memberId, updatedMember);

    this.#eventBus.emit("book:returned", { book, member, loan });
    return { ...loan, ...updatedLoan };
  }

  // ── Overdue check ──────────────────────────────

  async findOverdueLoans() {
    const activeLoans = await this.#loans.query(
      (l) => l.status === "active" && isOverdue(l.dueDate)
    );

    for (const loan of activeLoans) {
      loan.status = "overdue";
      await this.#loans.update(loan.id, loan);

      const book   = await this.#books.findById(loan.bookId);
      const member = await this.#members.findById(loan.memberId);
      this.#eventBus.emit("loan:overdue", { book, member, loan });
    }

    return activeLoans;
  }

  // ── Stats ──────────────────────────────────────

  async getStats() {
    const [books, members, loans] = await Promise.all([
      this.#books.findAll(),
      this.#members.findAll(),
      this.#loans.findAll(),
    ]);

    return {
      totalBooks:       books.length,
      totalMembers:     members.length,
      activeLoans:      loans.filter((l) => l.status === "active").length,
      overdueLoans:     loans.filter((l) => l.status === "overdue").length,
      totalAvailable:   books.reduce((s, b) => s + b.availableCopies, 0),
    };
  }
}
