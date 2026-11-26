import { logger } from "../logger";
import * as menuItems from "../repositories/menuItems";
import * as restaurants from "../repositories/restaurants";
import * as translationsRepo from "../repositories/translations";
import { translateMenu } from "../services/translationService";
import { PREWARM_DEBOUNCE_MS } from "./types";

/**
 * `translation.prewarm` (08A Part F.2).
 *
 * A menu edit only knows that *something* changed, so the worker translates all
 * current texts for every language the restaurant has already served. Warming a
 * language nobody asked for would spend Gemini quota for nothing.
 */
export async function prewarmRestaurant(restaurantId: string): Promise<number> {
  const restaurant = await restaurants.getById(restaurantId);
  if (!restaurant) {
    logger.warn({ restaurantId }, "prewarm skipped: restaurant no longer exists");
    return 0;
  }

  const languages = (await translationsRepo.listLanguages(restaurantId)).filter(
    (language) => language !== restaurant.defaultLanguage
  );
  if (languages.length === 0) return 0;

  const categories = await menuItems.getMenu(restaurantId, { onlyAvailable: false });
  let warmed = 0;
  for (const language of languages) {
    const result = await translateMenu(
      restaurantId,
      restaurant.defaultLanguage,
      language,
      categories
    );
    if (result.warnings.length > 0) {
      logger.warn({ restaurantId, language }, "prewarm left a language on source text");
    } else {
      warmed += 1;
    }
  }
  logger.info({ restaurantId, languages: languages.length, warmed }, "translation prewarm done");
  return warmed;
}

/** `translation.purge-stale`: daily, delete rows whose source text changed. */
export async function purgeStaleTranslations(): Promise<number> {
  const deleted = await translationsRepo.purgeStale();
  logger.info({ deleted }, "stale translations purged");
  return deleted;
}

export type PrewarmEnqueue = (restaurantId: string) => Promise<unknown>;

export interface PrewarmScheduler {
  /** Arms (or re-arms) the debounce timer for one restaurant. */
  schedule(restaurantId: string): void;
  /** Restaurants currently waiting; used by tests and shutdown. */
  pending(): string[];
  /** Cancels every timer without enqueuing. */
  reset(): void;
}

/**
 * Debounces bursts of edits: 30 seconds after the last change, one job.
 * Timers are unref'd so a pending edit never keeps the process alive.
 */
export function createPrewarmScheduler(
  enqueue: PrewarmEnqueue,
  debounceMs = PREWARM_DEBOUNCE_MS
): PrewarmScheduler {
  const timers = new Map<string, NodeJS.Timeout>();

  const reset = (): void => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
  };

  return {
    schedule(restaurantId: string): void {
      const existing = timers.get(restaurantId);
      if (existing) clearTimeout(existing);

      const timer = setTimeout(() => {
        timers.delete(restaurantId);
        enqueue(restaurantId).catch((error: unknown) => {
          logger.warn({ err: error, restaurantId }, "translation prewarm enqueue failed");
        });
      }, debounceMs);
      timer.unref?.();
      timers.set(restaurantId, timer);
    },

    pending(): string[] {
      return [...timers.keys()];
    },

    reset,
  };
}
