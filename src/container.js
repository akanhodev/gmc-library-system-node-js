/**
 * DI Container — Composition Root
 *
 * The single place where concrete implementations are chosen and wired
 * together. No other module imports a concrete class it doesn't own;
 * everything flows through here.
 *
 * To swap, say, InMemoryStorage for a PostgresStorage, change ONE line
 * in this file. The rest of the system never notices.
 */

import { EventBus } from "./core/EventBus.js";
import { InMemoryStorage } from "./storage/InMemoryStorage.js";
import { SearchEngine, FuzzySearchStrategy } from "./search/strategies.js";
import { NotificationService, ConsoleChannel, EmailChannel } from "./notifications/channels.js";
import { LibraryService } from "./services/LibraryService.js";

/**
 * Build a fully-wired LibraryService and its collaborators.
 *
 * @param {object} [overrides] — replace any dependency for testing
 * @returns {{ library: LibraryService, eventBus: EventBus, notifications: NotificationService }}
 */
export function createContainer(overrides = {}) {
  const eventBus      = overrides.eventBus      ?? new EventBus();
  const bookStorage   = overrides.bookStorage   ?? new InMemoryStorage();
  const memberStorage = overrides.memberStorage ?? new InMemoryStorage();
  const loanStorage   = overrides.loanStorage   ?? new InMemoryStorage();
  const searchEngine  = overrides.searchEngine  ?? new SearchEngine(new FuzzySearchStrategy());

  const notifications = overrides.notifications ?? new NotificationService({
    eventBus,
    channels: [new ConsoleChannel(), new EmailChannel()],
  });

  const library = new LibraryService({
    bookStorage,
    memberStorage,
    loanStorage,
    searchEngine,
    eventBus,
  });

  return { library, eventBus, notifications };
}
