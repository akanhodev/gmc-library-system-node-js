/**
 * InMemoryStorage — implements StorageAdapter contract
 *
 * A simple Map-backed store. Swap it for a database adapter without
 * changing any business logic, because everything depends on the
 * StorageAdapter abstraction, not this concrete class.
 */

import { StorageAdapter } from "../core/contracts.js";

/**
 * Safe deep clone that handles Infinity and Date objects
 * (structuredClone chokes on Infinity).
 */
function clone(obj) {
  return JSON.parse(
    JSON.stringify(obj, (_k, v) => (v === Infinity ? "__INF__" : v)),
    (_k, v) => {
      if (v === "__INF__") return Infinity;
      // Revive ISO date strings back to Date objects
      if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return new Date(v);
      return v;
    },
  );
}

export class InMemoryStorage extends StorageAdapter {
  #store = new Map();

  async save(entity) {
    this.#store.set(entity.id, clone(entity));
    return entity;
  }

  async findById(id) {
    const item = this.#store.get(id);
    return item ? clone(item) : null;
  }

  async findAll() {
    return [...this.#store.values()].map(clone);
  }

  async update(id, updates) {
    const existing = this.#store.get(id);
    if (!existing) throw new Error(`Entity ${id} not found`);
    const updated = { ...existing, ...updates, id }; // id is immutable
    this.#store.set(id, updated);
    return clone(updated);
  }

  async delete_(id) {
    const existed = this.#store.delete(id);
    if (!existed) throw new Error(`Entity ${id} not found`);
    return true;
  }

  /**
   * Simple predicate-based query.
   * @param {(item: object) => boolean} predicate
   */
  async query(predicate) {
    return [...this.#store.values()].filter(predicate).map(clone);
  }

  get size() {
    return this.#store.size;
  }
}
