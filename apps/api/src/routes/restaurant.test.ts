import { randomUUID } from "crypto";
import type { Application } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../server";
import { menuCache } from "../lib/menuCache";
import { signAccessToken } from "../lib/tokens";
import { truncateAll } from "../repositories/testing";
import * as categories from "../repositories/categories";
import * as menuItems from "../repositories/menuItems";
import * as restaurants from "../repositories/restaurants";
import * as tables from "../repositories/tables";
import * as users from "../repositories/users";
import { buildDirectionsUrl } from "../services/publicMenuService";

const API = "/api/v1";

let app: Application;
let ownerToken: string;
let qrToken: string;

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

describe("restaurant location and Directions (08A-D, FR-01)", () => {
  beforeEach(async () => {
    await truncateAll();
    menuCache.clear();
    app = createApp();

    const restaurant = await restaurants.create({
      name: "Cafe Aroma",
      slug: `tenant-${randomUUID().slice(0, 8)}`,
    });
    const owner = await users.create(restaurant.id, {
      email: `owner-${restaurant.id}@example.com`,
      name: "Owner",
      passwordHash: "x".repeat(60),
      role: "owner",
    });
    ownerToken = signAccessToken({ id: owner.id, restaurantId: restaurant.id, role: "owner" });

    const category = await categories.create(restaurant.id, { name: "Mains" });
    await menuItems.create(restaurant.id, {
      categoryId: category.id,
      name: "Biryani",
      description: null,
      basePrice: 500,
      isAvailable: true,
      dietaryTags: ["halal"],
      allergens: [],
      displayOrder: 0,
      variants: [],
      images: [],
    } as Parameters<typeof menuItems.create>[1]);

    const table = await tables.create(restaurant.id, {
      tableNumber: "1",
      qrToken: `qr-${randomUUID()}`,
    });
    qrToken = table.qrToken;
  });

  it("stores an address and coordinates and exposes them on the menu", async () => {
    const patch = await request(app)
      .patch(`${API}/restaurant`)
      .set(bearer(ownerToken))
      .send({ address: "12 Mall Road, Lahore", latitude: 31.5204, longitude: 74.3587 });

    expect(patch.status).toBe(200);
    expect(patch.body.data).toMatchObject({
      address: "12 Mall Road, Lahore",
      latitude: 31.5204,
      longitude: 74.3587,
    });

    const menu = await request(app).get(`${API}/public/menu/${qrToken}`);
    expect(menu.status).toBe(200);
    expect(menu.body.data.restaurant.location).toMatchObject({
      address: "12 Mall Road, Lahore",
      latitude: 31.5204,
      longitude: 74.3587,
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=31.5204,74.3587",
    });
  });

  it("hides the location when none is set", async () => {
    const menu = await request(app).get(`${API}/public/menu/${qrToken}`);
    expect(menu.body.data.restaurant.location).toBeNull();
  });

  it("rejects coordinates outside their valid range", async () => {
    const badLatitude = await request(app)
      .patch(`${API}/restaurant`)
      .set(bearer(ownerToken))
      .send({ latitude: 91, longitude: 74.3 });
    expect(badLatitude.status).toBe(400);

    const badLongitude = await request(app)
      .patch(`${API}/restaurant`)
      .set(bearer(ownerToken))
      .send({ latitude: 31.5, longitude: 181 });
    expect(badLongitude.status).toBe(400);
  });

  it("requires latitude and longitude to be set or cleared together", async () => {
    const response = await request(app)
      .patch(`${API}/restaurant`)
      .set(bearer(ownerToken))
      .send({ latitude: 31.52 });
    expect(response.status).toBe(400);
  });

  it("clears the location and the Directions link with nulls", async () => {
    await request(app)
      .patch(`${API}/restaurant`)
      .set(bearer(ownerToken))
      .send({ address: "12 Mall Road", latitude: 31.52, longitude: 74.35 });

    const cleared = await request(app)
      .patch(`${API}/restaurant`)
      .set(bearer(ownerToken))
      .send({ address: null, latitude: null, longitude: null });
    expect(cleared.status).toBe(200);

    const menu = await request(app).get(`${API}/public/menu/${qrToken}`);
    expect(menu.body.data.restaurant.location).toBeNull();
  });

  it("builds the Directions URL from the address when coordinates are absent", () => {
    expect(
      buildDirectionsUrl({ address: "12 Mall Road, Lahore", latitude: null, longitude: null }),
    ).toBe("https://www.google.com/maps/search/?api=1&query=12%20Mall%20Road%2C%20Lahore");
    expect(buildDirectionsUrl({ address: null, latitude: null, longitude: null })).toBeNull();
  });
});
