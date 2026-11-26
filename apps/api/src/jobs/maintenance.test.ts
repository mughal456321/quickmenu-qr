import { randomUUID } from "crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashToken } from "../lib/tokens";
import { setTranslationProvider } from "../lib/translation";
import { cleanupMedia } from "./mediaJobs";
import { prewarmRestaurant, purgeStaleTranslations } from "./translationJobs";
import { prewarm, schedulePrewarm } from "./index";
import { truncateAll } from "../repositories/testing";
import * as categories from "../repositories/categories";
import * as menuItems from "../repositories/menuItems";
import * as restaurants from "../repositories/restaurants";
import * as translationsRepo from "../repositories/translations";

let restaurantId: string;
let categoryId: string;
let itemId: string;
let variantId: string;

async function seedMenu(): Promise<void> {
  const restaurant = await restaurants.create({
    name: "Cafe Aroma",
    slug: `jobs-${randomUUID().slice(0, 8)}`,
  });
  restaurantId = restaurant.id;
  const category = await categories.create(restaurantId, { name: "Mains" });
  categoryId = category.id;
  const item = await menuItems.create(restaurantId, {
    categoryId,
    name: "Biryani",
    description: "Slow-cooked rice",
    basePrice: 500,
    isAvailable: true,
    dietaryTags: ["halal"],
    allergens: [],
    displayOrder: 0,
    variants: [],
    images: [],
  } as Parameters<typeof menuItems.create>[1]);
  itemId = item.id;
  const variant = await menuItems.addVariant(restaurantId, itemId, { name: "Large", price: 650 });
  variantId = variant!.id;
}

beforeEach(async () => {
  await truncateAll();
  await seedMenu();
});

afterEach(() => {
  setTranslationProvider(null);
});

describe("translation purge (08A-F)", () => {
  it("deletes rows whose source text changed and keeps current rows", async () => {
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: itemId,
      field: "name",
      language: "ur",
      sourceHash: hashToken("Biryani"),
      translatedText: "بریانی",
    });
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: itemId,
      field: "description",
      language: "ur",
      sourceHash: hashToken("An old description"),
      translatedText: "پرانی تفصیل",
    });
    await translationsRepo.upsert({
      restaurantId,
      entityType: "category",
      entityId: categoryId,
      field: "name",
      language: "ur",
      sourceHash: hashToken("Mains"),
      translatedText: "مین کورس",
    });
    await translationsRepo.upsert({
      restaurantId,
      entityType: "variant",
      entityId: variantId,
      field: "name",
      language: "ur",
      sourceHash: hashToken("Large"),
      translatedText: "بڑا",
    });

    expect(await purgeStaleTranslations()).toBe(1);

    const current = await translationsRepo.lookup({
      entityType: "item",
      entityId: itemId,
      field: "name",
      language: "ur",
      sourceHash: hashToken("Biryani"),
    });
    expect(current).toBe("بریانی");

    const categoriesLeft = await translationsRepo.listByEntity(
      restaurantId,
      "category",
      categoryId
    );
    expect(categoriesLeft).toHaveLength(1);
  });

  it("removes translations whose entity was deleted", async () => {
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: randomUUID(),
      field: "name",
      language: "ar",
      sourceHash: hashToken("Ghost item"),
      translatedText: "شبح",
    });

    expect(await purgeStaleTranslations()).toBe(1);
  });

  it("matches Node's SHA-256 for non-ASCII source text", async () => {
    const name = "Crème brûlée";
    await menuItems.update(restaurantId, itemId, { name });
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: itemId,
      field: "name",
      language: "fr",
      sourceHash: hashToken(name),
      translatedText: "Crème brûlée",
    });

    expect(await purgeStaleTranslations()).toBe(0);
  });
});

describe("translation prewarm (08A-F)", () => {
  it("lists only languages the restaurant has served", async () => {
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: itemId,
      field: "name",
      language: "ur",
      sourceHash: hashToken("Biryani"),
      translatedText: "بریانی",
    });
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: itemId,
      field: "name",
      language: "ar",
      sourceHash: hashToken("Biryani"),
      translatedText: "برياني",
    });

    expect(await translationsRepo.listLanguages(restaurantId)).toEqual(["ar", "ur"]);
  });

  it("fills cache misses for served languages in the background", async () => {
    // A stale row proves the language was served before.
    await translationsRepo.upsert({
      restaurantId,
      entityType: "item",
      entityId: itemId,
      field: "name",
      language: "ur",
      sourceHash: hashToken("Old name"),
      translatedText: "پرانا نام",
    });
    setTranslationProvider({
      name: "fake",
      translate: async (texts) => texts.map((text) => `ur:${text}`),
    });

    const warmed = await prewarmRestaurant(restaurantId);
    expect(warmed).toBe(1);

    expect(
      await translationsRepo.lookup({
        entityType: "item",
        entityId: itemId,
        field: "name",
        language: "ur",
        sourceHash: hashToken("Biryani"),
      })
    ).toBe("ur:Biryani");
  });

  it("is a no-op when no language has been served", async () => {
    setTranslationProvider({
      name: "fake",
      translate: async (texts) => texts.map((text) => `x:${text}`),
    });
    expect(await prewarmRestaurant(restaurantId)).toBe(0);
  });

  it("does nothing when the restaurant disappeared", async () => {
    expect(await prewarmRestaurant(randomUUID())).toBe(0);
  });
});

describe("media cleanup (08A-F)", () => {
  it("is log-only in this version and reports referenced images", async () => {
    expect(await cleanupMedia()).toEqual({ referencedImages: 0 });
  });
});

describe("prewarm scheduling without a worker", () => {
  it("does not arm timers when pg-boss is not running", () => {
    schedulePrewarm(restaurantId);
    expect(prewarm.pending()).toEqual([]);
  });
});
