import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";

describe("recipes API", () => {
  it("starts with no recipes", async () => {
    const res = await request(createApp()).get("/api/recipes");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("adds a recipe and lists it", async () => {
    const app = createApp();
    const created = await request(app)
      .post("/api/recipes")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים", "6 עגבניות"] });
    expect(created.status).toBe(201);
    expect(created.body.id).toBe(1);

    const list = await request(app).get("/api/recipes");
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe("שקשוקה");
  });

  it("refuses a recipe with no name", async () => {
    const res = await request(createApp())
      .post("/api/recipes")
      .send({ name: "", ingredients: ["ביצה"] });
    expect(res.status).toBe(400);
  });

  it("refuses a recipe with no ingredients", async () => {
    const res = await request(createApp())
      .post("/api/recipes")
      .send({ name: "סלט", ingredients: [] });
    expect(res.status).toBe(400);
  });

  it("saves the prep time and lists it", async () => {
    const app = createApp();
    const created = await request(app)
      .post("/api/recipes")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים"], prepTimeMinutes: 25 });
    expect(created.status).toBe(201);
    expect(created.body.prepTimeMinutes).toBe(25);

    const list = await request(app).get("/api/recipes");
    expect(list.body[0].prepTimeMinutes).toBe(25);
  });

  it.each([0, -5, 2.5, "20", null])("refuses a prep time of %j", async (prepTimeMinutes) => {
    const res = await request(createApp())
      .post("/api/recipes")
      .send({ name: "סלט", ingredients: ["מלפפון"], prepTimeMinutes });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("prepTimeMinutes");
  });
});
