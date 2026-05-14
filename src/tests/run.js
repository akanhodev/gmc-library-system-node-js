/**
 * Test Suite — no external test framework needed.
 *
 * Each test function exercises a component or integration path.
 * Run with: node src/tests/run.js
 */

import { strict as assert } from "node:assert";
import { EventBus } from "../core/EventBus.js";
import { InMemoryStorage } from "../storage/InMemoryStorage.js";
import {
  SearchEngine,
  ExactSearchStrategy,
  FuzzySearchStrategy,
  RegexSearchStrategy,
} from "../search/strategies.js";
import { createLibraryItem, registerItemType } from "../factory/LibraryItemFactory.js";
import { createContainer } from "../container.js";
import { daysBetween, daysFromNow, isOverdue } from "../utils/helpers.js";

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✅  ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ❌  ${name}`);
    console.log(`      ${err.message}`);
    failed++;
  }
}

console.log("\n╔══════════════════════════════════════════════╗");
console.log("║       Library Management System Tests       ║");
console.log("╚══════════════════════════════════════════════╝\n");

// ── EventBus (Observer) ───────────────────────────

console.log("── Observer Pattern: EventBus ──");

await test("emits events to subscribers", () => {
  const bus = new EventBus();
  let received = null;
  bus.on("test", (data) => { received = data; });
  bus.emit("test", { value: 42 });
  assert.deepStrictEqual(received, { value: 42 });
});

await test("once() fires only once", () => {
  const bus = new EventBus();
  let count = 0;
  bus.once("ping", () => count++);
  bus.emit("ping");
  bus.emit("ping");
  assert.equal(count, 1);
});

await test("unsubscribe stops delivery", () => {
  const bus = new EventBus();
  let count = 0;
  const unsub = bus.on("x", () => count++);
  bus.emit("x");
  unsub();
  bus.emit("x");
  assert.equal(count, 1);
});

// ── Factory Pattern ───────────────────────────────

console.log("\n── Factory Pattern: createLibraryItem ──");

await test("creates a book with defaults", () => {
  const book = createLibraryItem("book", {
    title: "Dune", author: "Frank Herbert", isbn: "978-0441013593",
  });
  assert.equal(book.title, "Dune");
  assert.equal(book.availableCopies, 1);
  assert.ok(book.id.startsWith("book_"));
});

await test("creates an ebook with infinite copies", () => {
  const ebook = createLibraryItem("ebook", {
    title: "Digital Fortress", author: "Dan Brown", isbn: "978-0312995423",
  });
  assert.equal(ebook.availableCopies, Infinity);
});

await test("rejects unknown types", () => {
  assert.throws(() => createLibraryItem("vinyl", {}), /Unknown item type/);
});

await test("registerItemType extends the factory", () => {
  registerItemType("magazine", (data) => ({ type: "magazine", ...data }));
  const mag = createLibraryItem("magazine", { title: "Nature", issue: 42 });
  assert.equal(mag.type, "magazine");
  assert.equal(mag.issue, 42);
});

// ── Strategy Pattern: Search ──────────────────────

console.log("\n── Strategy Pattern: SearchEngine ──");

const sampleBooks = [
  { title: "The Great Gatsby", author: "F. Scott Fitzgerald", genre: "Fiction" },
  { title: "Great Expectations", author: "Charles Dickens",    genre: "Fiction" },
  { title: "A Brief History of Time", author: "Stephen Hawking", genre: "Science" },
  { title: "The Grapes of Wrath", author: "John Steinbeck",   genre: "Fiction" },
];

await test("ExactSearchStrategy matches exactly", () => {
  const engine = new SearchEngine(new ExactSearchStrategy());
  const results = engine.search(sampleBooks, "The Great Gatsby");
  assert.equal(results.length, 1);
  assert.equal(results[0].author, "F. Scott Fitzgerald");
});

await test("FuzzySearchStrategy ranks by relevance", () => {
  const engine = new SearchEngine(new FuzzySearchStrategy());
  const results = engine.search(sampleBooks, "great");
  assert.ok(results.length >= 2);
  // "Great Expectations" has "great" as a prefix — should score higher
  assert.equal(results[0].title, "Great Expectations");
});

await test("RegexSearchStrategy uses patterns", () => {
  const engine = new SearchEngine(new RegexSearchStrategy());
  const results = engine.search(sampleBooks, "^The", { field: "title" });
  assert.equal(results.length, 2); // Great Gatsby, Grapes of Wrath
});

await test("setStrategy swaps at runtime", () => {
  const engine = new SearchEngine(new ExactSearchStrategy());
  assert.equal(engine.currentStrategy, "exact");
  engine.setStrategy(new FuzzySearchStrategy());
  assert.equal(engine.currentStrategy, "fuzzy");
});

// ── Storage ───────────────────────────────────────

console.log("\n── StorageAdapter: InMemoryStorage ──");

await test("CRUD lifecycle", async () => {
  const store = new InMemoryStorage();
  const item = { id: "t1", name: "Test" };

  await store.save(item);
  assert.deepStrictEqual(await store.findById("t1"), item);

  await store.update("t1", { name: "Updated" });
  assert.equal((await store.findById("t1")).name, "Updated");

  await store.delete_("t1");
  assert.equal(await store.findById("t1"), null);
});

await test("query filters by predicate", async () => {
  const store = new InMemoryStorage();
  await store.save({ id: "a", score: 10 });
  await store.save({ id: "b", score: 50 });
  await store.save({ id: "c", score: 30 });
  const high = await store.query((i) => i.score >= 30);
  assert.equal(high.length, 2);
});

await test("returns clones, not references", async () => {
  const store = new InMemoryStorage();
  await store.save({ id: "x", value: 1 });
  const a = await store.findById("x");
  const b = await store.findById("x");
  assert.notStrictEqual(a, b); // different objects
  assert.deepStrictEqual(a, b); // same content
});

// ── Integration: full checkout / return flow ──────

console.log("\n── Integration: Checkout & Return ──");

await test("full checkout → return lifecycle", async () => {
  const events = [];
  const { library, eventBus } = createContainer();

  eventBus.on("book:checked-out", (e) => events.push(e));
  eventBus.on("book:returned", (e) => events.push(e));

  const book = await library.addBook({
    title: "Neuromancer", author: "William Gibson", isbn: "978-0441569595", copies: 2,
  });
  const member = await library.registerMember({
    name: "Ada Lovelace", email: "ada@example.com",
  });

  // Checkout
  const loan = await library.checkoutBook(book.id, member.id);
  assert.equal(loan.status, "active");

  const updatedBook = await library.getBook(book.id);
  assert.equal(updatedBook.availableCopies, 1);

  // Return
  await library.returnBook(loan.id);
  const finalBook = await library.getBook(book.id);
  assert.equal(finalBook.availableCopies, 2);

  // Both events fired
  assert.equal(events.length, 2);
});

await test("blocks checkout when no copies available", async () => {
  const { library } = createContainer();

  const book = await library.addBook({
    title: "Snow Crash", author: "Neal Stephenson", isbn: "978-0553380958", copies: 1,
  });
  const m1 = await library.registerMember({ name: "A", email: "a@x.com" });
  const m2 = await library.registerMember({ name: "B", email: "b@x.com" });

  await library.checkoutBook(book.id, m1.id);
  await assert.rejects(
    () => library.checkoutBook(book.id, m2.id),
    /not available/
  );
});

await test("search finds books via the injected engine", async () => {
  const { library } = createContainer();
  await library.addBook({ title: "Dune",        author: "Frank Herbert",   isbn: "978-1" });
  await library.addBook({ title: "Dune Messiah", author: "Frank Herbert",  isbn: "978-2" });
  await library.addBook({ title: "Neuromancer",  author: "William Gibson",  isbn: "978-3" });

  const results = await library.searchBooks("dune");
  assert.equal(results.length, 2);
});

await test("getStats returns correct counts", async () => {
  const { library } = createContainer();
  await library.addBook({ title: "Book A", author: "A", isbn: "1", copies: 3 });
  await library.registerMember({ name: "M", email: "m@x.com" });

  const stats = await library.getStats();
  assert.equal(stats.totalBooks, 1);
  assert.equal(stats.totalMembers, 1);
  assert.equal(stats.totalAvailable, 3);
});

// ── Utility helpers ───────────────────────────────

console.log("\n── Utilities ──");

await test("daysFromNow / daysBetween / isOverdue", () => {
  const future = daysFromNow(10);
  assert.equal(isOverdue(future), false);

  const past = daysFromNow(-3);
  assert.equal(isOverdue(past), true);

  assert.equal(daysBetween("2025-01-01", "2025-01-11"), 10);
});

// ── Dependency Injection: override demo ───────────

console.log("\n── Dependency Injection: overrides ──");

await test("container accepts overridden dependencies", async () => {
  // Provide a spy storage to prove DI works
  const saveCalls = [];
  const spyStorage = {
    save: async (e) => { saveCalls.push(e); return e; },
    findById: async () => null,
    findAll: async () => [],
    update: async () => ({}),
    delete_: async () => true,
    query: async () => [],
  };

  const { library } = createContainer({ bookStorage: spyStorage });
  await library.addBook({ title: "Test", author: "X", isbn: "0" });
  assert.equal(saveCalls.length, 1);
  assert.equal(saveCalls[0].title, "Test");
});

// ── Summary ───────────────────────────────────────

console.log("\n══════════════════════════════════════════════");
console.log(`  Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log("══════════════════════════════════════════════\n");

process.exit(failed > 0 ? 1 : 0);
