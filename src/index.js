/**
 * Library Management System — Demo
 *
 * Boots the DI container and walks through the core workflows so you
 * can see every pattern in action from a single entry point.
 */

import { createContainer } from "./container.js";

async function main() {
  console.log("\n┌─────────────────────────────────────────────┐");
  console.log("│     📚  Library Management System  📚       │");
  console.log("└─────────────────────────────────────────────┘\n");

  // ── 1. Wire everything via DI container ─────────
  const { library, eventBus } = createContainer();

  // Attach a quick audit log via the Observer pattern
  eventBus.on("book:added",        ({ book })   => console.log(`  [audit] Book added: ${book.title}`));
  eventBus.on("member:registered", ({ member }) => console.log(`  [audit] Member joined: ${member.name}`));

  // ── 2. Add books (Factory pattern creates them) ─
  console.log("── Adding Books ──\n");

  const dune = await library.addBook({
    title: "Dune", author: "Frank Herbert",
    isbn: "978-0441013593", genre: "Science Fiction", year: 1965, copies: 3,
  });

  const gatsby = await library.addBook({
    title: "The Great Gatsby", author: "F. Scott Fitzgerald",
    isbn: "978-0743273565", genre: "Fiction", year: 1925, copies: 2,
  });

  await library.addBook({
    title: "Dungeon Crawler Carl", author: "Matt Dinniman",
    isbn: "978-1039400290", genre: "LitRPG", year: 2020, copies: 1,
  });

  // ── 3. Register members ─────────────────────────
  console.log("\n── Registering Members ──\n");

  const ada = await library.registerMember({
    name: "Ada Lovelace", email: "ada@example.com", membershipType: "premium",
  });

  const alan = await library.registerMember({
    name: "Alan Turing", email: "alan@example.com",
  });

  // ── 4. Search (Strategy pattern) ────────────────
  console.log("\n── Searching for 'dun' (fuzzy strategy) ──\n");

  const searchResults = await library.searchBooks("dun");
  for (const b of searchResults) {
    console.log(`  → ${b.title} by ${b.author}`);
  }

  // ── 5. Checkout flow ────────────────────────────
  console.log("\n── Checkout ──\n");

  const loan1 = await library.checkoutBook(dune.id, ada.id);
  const loan2 = await library.checkoutBook(gatsby.id, alan.id);

  console.log(`\n  Loan ${loan1.id}: ${ada.name} ← Dune`);
  console.log(`  Loan ${loan2.id}: ${alan.name} ← The Great Gatsby`);

  // ── 6. Return flow ──────────────────────────────
  console.log("\n── Return ──\n");

  await library.returnBook(loan2.id);

  // ── 7. Stats ────────────────────────────────────
  console.log("\n── Library Stats ──\n");

  const stats = await library.getStats();
  console.log(`  Books in catalogue : ${stats.totalBooks}`);
  console.log(`  Registered members : ${stats.totalMembers}`);
  console.log(`  Active loans       : ${stats.activeLoans}`);
  console.log(`  Copies available   : ${stats.totalAvailable}`);

  console.log("\n  Done ✓\n");
}

main().catch(console.error);
