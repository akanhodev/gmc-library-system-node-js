/**
 * Notification Channels — plug into the Observer-driven notification service.
 *
 * Each channel implements NotificationChannel. The NotificationService
 * (below) fans out a single logical message to every registered channel,
 * so adding SMS or push later is a one-liner.
 */

import { NotificationChannel } from "../core/contracts.js";

// ── Console (dev / debug) ──────────────────────

export class ConsoleChannel extends NotificationChannel {
  send(recipient, message) {
    console.log(`  📬  [Console → ${recipient.name}] ${message}`);
    return { delivered: true, channel: "console" };
  }
}

// ── Email stub ─────────────────────────────────

export class EmailChannel extends NotificationChannel {
  send(recipient, message) {
    console.log(`  ✉️   [Email → ${recipient.email}] ${message}`);
    // In production, delegate to an SMTP / SES client here.
    return { delivered: true, channel: "email", to: recipient.email };
  }
}

// ── Notification Service (fan-out) ─────────────

export class NotificationService {
  #channels;
  #eventBus;

  /**
   * @param {object} deps — injected dependencies
   * @param {import('../core/EventBus.js').EventBus} deps.eventBus
   * @param {NotificationChannel[]} deps.channels
   */
  constructor({ eventBus, channels = [] }) {
    this.#channels = channels;
    this.#eventBus = eventBus;
    this.#subscribe();
  }

  #subscribe() {
    this.#eventBus.on("book:checked-out", ({ member, book, loan }) => {
      this.#notify(member, `You checked out "${book.title}" — due ${loan.dueDate.toLocaleDateString()}.`);
    });

    this.#eventBus.on("book:returned", ({ member, book }) => {
      this.#notify(member, `"${book.title}" returned. Thanks!`);
    });

    this.#eventBus.on("loan:overdue", ({ member, book }) => {
      this.#notify(member, `⚠️  "${book.title}" is overdue! Please return it soon.`);
    });
  }

  #notify(recipient, message) {
    for (const channel of this.#channels) {
      try {
        channel.send(recipient, message);
      } catch (err) {
        console.error(`Notification via ${channel.constructor.name} failed`, err);
      }
    }
  }

  addChannel(channel) {
    if (!(channel instanceof NotificationChannel)) {
      throw new TypeError("channel must extend NotificationChannel");
    }
    this.#channels.push(channel);
    return this;
  }
}
