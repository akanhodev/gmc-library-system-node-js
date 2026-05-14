/**
 * EventBus — Observer Pattern
 *
 * Decouples components by letting them communicate through named events.
 * Any module can emit or subscribe without knowing who's on the other end.
 */

export class EventBus {
  #listeners = new Map();

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   * @param {string} event
   * @param {Function} callback
   * @returns {() => void} unsubscribe
   */
  on(event, callback) {
    if (!this.#listeners.has(event)) {
      this.#listeners.set(event, new Set());
    }
    this.#listeners.get(event).add(callback);

    return () => this.off(event, callback);
  }

  /**
   * Subscribe to an event once — auto-removes after the first firing.
   */
  once(event, callback) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      callback(...args);
    };
    return this.on(event, wrapper);
  }

  off(event, callback) {
    this.#listeners.get(event)?.delete(callback);
  }

  /**
   * Emit an event to all subscribers.
   * @param {string} event
   * @param {*} payload
   */
  emit(event, payload) {
    for (const cb of this.#listeners.get(event) ?? []) {
      try {
        cb(payload);
      } catch (err) {
        console.error(`EventBus: listener for "${event}" threw`, err);
      }
    }
  }

  /** List all events that currently have subscribers. */
  get activeEvents() {
    return [...this.#listeners.entries()]
      .filter(([, s]) => s.size > 0)
      .map(([e]) => e);
  }
}
