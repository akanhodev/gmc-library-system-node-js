/**
 * Search Strategies — Strategy Pattern
 *
 * Each strategy implements SearchStrategy and provides a different
 * algorithm for finding books. The SearchEngine (below) accepts any
 * strategy at runtime, so callers never couple to a specific algorithm.
 */

import { SearchStrategy } from "../core/contracts.js";

// ── Exact-match search ─────────────────────────

export class ExactSearchStrategy extends SearchStrategy {
  get name() {
    return "exact";
  }

  search(items, term, { field = "title" } = {}) {
    const lower = term.toLowerCase();
    return items.filter((item) => {
      const value = item[field];
      return typeof value === "string" && value.toLowerCase() === lower;
    });
  }
}

// ── Fuzzy / substring search ───────────────────

export class FuzzySearchStrategy extends SearchStrategy {
  get name() {
    return "fuzzy";
  }

  search(items, term, { fields = ["title", "author", "genre"] } = {}) {
    const lower = term.toLowerCase();
    return items
      .map((item) => {
        const score = fields.reduce((acc, field) => {
          const value = String(item[field] ?? "").toLowerCase();
          if (value === lower) return acc + 3;        // exact match on field
          if (value.startsWith(lower)) return acc + 2; // prefix
          if (value.includes(lower)) return acc + 1;   // substring
          return acc;
        }, 0);
        return { item, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);
  }
}

// ── Regex search ───────────────────────────────

export class RegexSearchStrategy extends SearchStrategy {
  get name() {
    return "regex";
  }

  search(items, pattern, { field = "title", flags = "i" } = {}) {
    const re = new RegExp(pattern, flags);
    return items.filter((item) => re.test(String(item[field] ?? "")));
  }
}

// ── Search Engine (context for strategies) ─────

export class SearchEngine {
  #strategy;

  /**
   * @param {SearchStrategy} strategy — injected at construction time
   */
  constructor(strategy) {
    if (!(strategy instanceof SearchStrategy)) {
      throw new TypeError("strategy must extend SearchStrategy");
    }
    this.#strategy = strategy;
  }

  /** Swap strategy at runtime. */
  setStrategy(strategy) {
    if (!(strategy instanceof SearchStrategy)) {
      throw new TypeError("strategy must extend SearchStrategy");
    }
    this.#strategy = strategy;
    return this;
  }

  get currentStrategy() {
    return this.#strategy.name;
  }

  search(items, term, opts) {
    return this.#strategy.search(items, term, opts);
  }
}
