/**
 * Contracts — Interface-like Abstractions
 *
 * JavaScript lacks formal interfaces, so we use abstract base classes
 * that throw if a subclass forgets to implement a required method.
 * This gives us clear API boundaries and fail-fast behaviour.
 *
 * Methods live on the prototype (not as class fields) so that
 * subclass method definitions naturally shadow them.
 */

// ──────────────────────────────────────────────
//  Storage contract — anything that persists data
// ──────────────────────────────────────────────

export class StorageAdapter {
  save()     { throw new Error(`${this.constructor.name} must implement save()`); }
  findById() { throw new Error(`${this.constructor.name} must implement findById()`); }
  findAll()  { throw new Error(`${this.constructor.name} must implement findAll()`); }
  update()   { throw new Error(`${this.constructor.name} must implement update()`); }
  delete_()  { throw new Error(`${this.constructor.name} must implement delete_()`); }
  query()    { throw new Error(`${this.constructor.name} must implement query()`); }
}

// ──────────────────────────────────────────────
//  Search strategy contract
// ──────────────────────────────────────────────

export class SearchStrategy {
  /** @returns {string} */
  get name() {
    throw new Error(`${this.constructor.name} must implement get name()`);
  }

  /**
   * @param {Array} items   — the dataset to search
   * @param {string} term   — the search term
   * @param {object} opts   — strategy-specific options
   * @returns {Array}
   */
  search() {
    throw new Error(`${this.constructor.name} must implement search()`);
  }
}

// ──────────────────────────────────────────────
//  Notification channel contract
// ──────────────────────────────────────────────

export class NotificationChannel {
  /**
   * @param {object} recipient
   * @param {string} message
   */
  send() {
    throw new Error(`${this.constructor.name} must implement send()`);
  }
}
