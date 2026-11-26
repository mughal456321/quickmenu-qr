import { randomUUID } from "crypto";
import type { Application } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../server";
import { signAccessToken } from "../lib/tokens";
import { MENU_CSV_HEADER, MAX_IMPORT_ROWS } from "../services/menuCsv";
import { truncateAll } from "../repositories/testing";
import * as categories from "../repositories/categories";
import * as menuItems from "../repositories/menuItems";
import * as restaurants from "../repositories/restaurants";
import * as users from "../repositories/users";

const API = "/api/v1";

let app: Application;
let ownerToken: string;
let restaurantId: string;
let categoryId: string;
let otherItemId: string;
let otherCategoryId: string;
let itemA: string;
let itemB: string;

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function createItemInput(category: string, name: string, basePrice: number) {
  return {
    categoryId: category,
    name,
    description: null,
    basePrice,
    isAvailable: true,
    dietaryTags: [],
    allergens: [],
    displayOrder: 0,
    variants: [],
    images: [],
  } as Parameters<typeof menuItems.create>[1];
}

async function tenant(label: string) {
  const restaurant = await restaurants.create({
    name: `Tenant ${label}`,
    slug: `batch-${label}-${randomUUID().slice(0, 8)}`,
  });
  const owner = await users.create(restaurant.id, {
    email: `owner-${restaurant.id}@example.com`,
    name: "Owner",
    passwordHash: "x".repeat(60),
    role: "owner",
  });
  const category = await categories.create(restaurant.id, { name: "Mains" });
  return {
    restaurantId: restaurant.id,
    token: signAccessToken({ id: owner.id, restaurantId: restaurant.id, role: "owner" }),
    categoryId: category.id,
  };
}

function csv(rows: string[]): string {
  return [MENU_CSV_HEADER.join(","), ...rows].join("\r\n") + "\r\n";
}

function cell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

beforeEach(async () => {
  await truncateAll();
  app = createApp();

  const primary = await tenant("primary");
  restaurantId = primary.restaurantId;
  ownerToken = primary.token;
  categoryId = primary.categoryId;

  const other = await tenant("other");
  otherCategoryId = other.categoryId;
  const otherItem = await menuItems.create(
    other.restaurantId,
    createItemInput(otherCategoryId, "Other Biryani", 100)
  );
  otherItemId = otherItem.id;

  itemA = (
    await menuItems.create(restaurantId, createItemInput(categoryId, "Biryani", 100))
  ).id;
  itemB = (
    await menuItems.create(restaurantId, createItemInput(categoryId, "Karahi", 200))
  ).id;
});

describe("batch availability (08A-G, FR-07)", () => {
  it("marks many items available or unavailable", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/availability`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, itemB], isAvailable: false });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { id: itemA, isAvailable: false },
      { id: itemB, isAvailable: false },
    ]);

    const item = await menuItems.getById(restaurantId, itemA);
    expect(item?.isAvailable).toBe(false);
  });

  it("returns 404 for an id from another restaurant and changes nothing", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/availability`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, otherItemId], isAvailable: false });

    expect(response.status).toBe(404);
    expect((await menuItems.getById(restaurantId, itemA))?.isAvailable).toBe(true);
  });

  it("rejects an empty list and more than 200 ids", async () => {
    const empty = await request(app)
      .patch(`${API}/items/batch/availability`)
      .set(bearer(ownerToken))
      .send({ ids: [], isAvailable: false });
    expect(empty.status).toBe(400);

    const tooMany = await request(app)
      .patch(`${API}/items/batch/availability`)
      .set(bearer(ownerToken))
      .send({
        ids: Array.from({ length: 201 }, () => randomUUID()),
        isAvailable: false,
      });
    expect(tooMany.status).toBe(400);
  });
});

describe("batch price (08A-G, FR-08)", () => {
  it("raises prices by a percentage and rounds to 2 decimals", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/price`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA], mode: "percent", value: 12.5 });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{ id: itemA, basePrice: 112.5 }]);
    expect((await menuItems.getById(restaurantId, itemA))?.basePrice).toBe(112.5);
  });

  it("lowers prices by a fixed amount", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/price`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA], mode: "fixed", value: -0.05 });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{ id: itemA, basePrice: 99.95 }]);
  });

  it("rejects a change that would go below zero", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/price`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, itemB], mode: "fixed", value: -150 });

    expect(response.status).toBe(400);
    expect((await menuItems.getById(restaurantId, itemA))?.basePrice).toBe(100);
    expect((await menuItems.getById(restaurantId, itemB))?.basePrice).toBe(200);
  });

  it("rolls back every price when one id belongs to another restaurant", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/price`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, otherItemId], mode: "percent", value: 10 });

    expect(response.status).toBe(404);
    expect((await menuItems.getById(restaurantId, itemA))?.basePrice).toBe(100);
  });

  it("rejects more than 2 decimal places", async () => {
    const response = await request(app)
      .patch(`${API}/items/batch/price`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA], mode: "fixed", value: 1.234 });

    expect(response.status).toBe(400);
  });
});

describe("batch move and delete (08A-G)", () => {
  it("moves items to another category", async () => {
    const target = await categories.create(restaurantId, { name: "Grills" });
    const response = await request(app)
      .post(`${API}/items/batch/move`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, itemB], categoryId: target.id });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { id: itemA, categoryId: target.id },
      { id: itemB, categoryId: target.id },
    ]);
    expect((await menuItems.getById(restaurantId, itemA))?.categoryId).toBe(target.id);
  });

  it("returns 404 when the target category belongs to another restaurant", async () => {
    const response = await request(app)
      .post(`${API}/items/batch/move`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA], categoryId: otherCategoryId });

    expect(response.status).toBe(404);
  });

  it("deletes several items at once", async () => {
    const response = await request(app)
      .delete(`${API}/items/batch`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, itemB] });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ deleted: [itemA, itemB] });
    expect(await menuItems.getById(restaurantId, itemA)).toBeNull();
  });

  it("does not delete anything when one id is foreign", async () => {
    const response = await request(app)
      .delete(`${API}/items/batch`)
      .set(bearer(ownerToken))
      .send({ ids: [itemA, otherItemId] });

    expect(response.status).toBe(404);
    expect(await menuItems.getById(restaurantId, itemA)).not.toBeNull();
  });
});

describe("CSV export (08A-G)", () => {
  it("exports the whole menu with a fixed header and variants", async () => {
    await menuItems.addVariant(restaurantId, itemA, { name: "Large", price: 150 });

    const response = await request(app)
      .get(`${API}/menu/export.csv`)
      .set(bearer(ownerToken));

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain("menu.csv");

    const text = response.text as string;
    expect(text.replace(/^\uFEFF/, "").split("\r\n")[0]).toBe(MENU_CSV_HEADER.join(","));
    expect(text).toContain("Biryani");
    expect(text).toContain("Large");
  });

  it("neutralises spreadsheet formulas", async () => {
    await menuItems.update(restaurantId, itemA, { name: "=SUM(A1:A2)" });

    const response = await request(app)
      .get(`${API}/menu/export.csv`)
      .set(bearer(ownerToken));

    expect(response.text).toContain("'=SUM(A1:A2)");
  });

  it("is owner-only", async () => {
    const response = await request(app).get(`${API}/menu/export.csv`);
    expect(response.status).toBe(401);
  });
});

describe("CSV import (08A-G)", () => {
  it("previews per-row errors without saving in dry-run mode", async () => {
    const body = csv([
      ["Mains", "Valid Dish", "", "450.00", "true", "", "", "[]", "0"].map(cell).join(","),
      ["Missing Category", "Bad Dish", "", "450.00", "true", "", "", "[]", "0"]
        .map(cell)
        .join(","),
      ["Mains", "", "", "-5", "maybe", "", "", "not-json", "x"].map(cell).join(","),
    ]);

    const response = await request(app)
      .post(`${API}/menu/import`)
      .query({ dryRun: "true" })
      .set(bearer(ownerToken))
      .set("Content-Type", "text/csv")
      .send(body);

    expect(response.status).toBe(200);
    expect(response.body.data.dryRun).toBe(true);
    expect(response.body.data.imported).toBe(0);
    expect(response.body.data.errors.length).toBeGreaterThan(0);
    expect(
      response.body.data.errors.some(
        (error: { field: string }) => error.field === "category"
      )
    ).toBe(true);
    expect(await menuItems.listByCategory(restaurantId, categoryId)).toHaveLength(2);
  });

  it("imports valid rows with variants", async () => {
    const variants = JSON.stringify([{ name: "Large", price: 650 }]);
    const body = csv([
      ["Mains", "Imported Biryani", "Fragrant rice", "550.00", "true", "halal", "nuts", variants, "1"]
        .map(cell)
        .join(","),
    ]);

    const response = await request(app)
      .post(`${API}/menu/import`)
      .set(bearer(ownerToken))
      .set("Content-Type", "text/csv")
      .send(body);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ dryRun: false, imported: 1, errors: [] });

    const items = (await menuItems.getMenu(restaurantId)).flatMap((category) => category.items);
    const imported = items.find((item) => item.name === "Imported Biryani");
    expect(imported).toMatchObject({ basePrice: 550, isAvailable: true });
    expect(imported?.variants[0]).toMatchObject({ name: "Large", price: 650 });
  });

  it("round-trips an export through dry-run validation", async () => {
    const exported = await request(app)
      .get(`${API}/menu/export.csv`)
      .set(bearer(ownerToken));

    const response = await request(app)
      .post(`${API}/menu/import`)
      .query({ dryRun: "true" })
      .set(bearer(ownerToken))
      .set("Content-Type", "text/csv")
      .send(exported.text as string);

    expect(response.status).toBe(200);
    expect(response.body.data.errors).toEqual([]);
    expect(response.body.data.rows).toBe(2);
  });

  it("saves nothing when a real import has any invalid row", async () => {
    const body = csv([
      ["Mains", "Good Dish", "", "450.00", "true", "", "", "[]", "0"].map(cell).join(","),
      ["Nope", "Bad Dish", "", "450.00", "true", "", "", "[]", "0"].map(cell).join(","),
    ]);

    const response = await request(app)
      .post(`${API}/menu/import`)
      .set(bearer(ownerToken))
      .set("Content-Type", "text/csv")
      .send(body);

    expect(response.status).toBe(400);
    expect((await menuItems.listByCategory(restaurantId, categoryId)).map((i) => i.name)).toEqual([
      "Biryani",
      "Karahi",
    ]);
  });

  it("rejects an unknown header", async () => {
    const response = await request(app)
      .post(`${API}/menu/import`)
      .query({ dryRun: "true" })
      .set(bearer(ownerToken))
      .set("Content-Type", "text/csv")
      .send("wrong,header\r\n1,2\r\n");

    expect(response.status).toBe(200);
    expect(response.body.data.errors[0].field).toBe("header");
  });

  it("caps a file at 1,000 rows", async () => {
    const rows = Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, index) =>
      ["Mains", `Dish ${index}`, "", "100.00", "true", "", "", "[]", "0"].map(cell).join(",")
    );
    const response = await request(app)
      .post(`${API}/menu/import`)
      .query({ dryRun: "true" })
      .set(bearer(ownerToken))
      .set("Content-Type", "text/csv")
      .send(csv(rows));

    expect(response.status).toBe(200);
    expect(response.body.data.errors[0].issue).toContain("At most");
  });

  it("requires authentication", async () => {
    const response = await request(app)
      .post(`${API}/menu/import`)
      .set("Content-Type", "text/csv")
      .send(csv([]));
    expect(response.status).toBe(401);
  });
});
