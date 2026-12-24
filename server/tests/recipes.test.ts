import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryRecipeStore } from "../src/recipes.js";
import { createMemoryScheduleStore } from "../src/schedule.js";
import { createMemoryShoppingStore } from "../src/shopping.js";

const newApp = () =>
  createApp({
    recipes: createMemoryRecipeStore(),
    schedule: createMemoryScheduleStore(),
    shopping: createMemoryShoppingStore(),
  });

describe("recipes API", () => {
  it("starts with no recipes", async () => {
    const res = await request(newApp()).get("/api/recipes");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("adds a recipe and lists it", async () => {
    const app = newApp();
    const created = await request(app)
      .post("/api/recipes")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים", "6 עגבניות"] });
    expect(created.status).toBe(201);
    expect(created.body.id).toBe("1");

    const list = await request(app).get("/api/recipes");
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe("שקשוקה");
  });

  it("refuses a recipe with no name", async () => {
    const res = await request(newApp())
      .post("/api/recipes")
      .send({ name: "", ingredients: ["ביצה"] });
    expect(res.status).toBe(400);
  });

  it("refuses a recipe with no ingredients", async () => {
    const res = await request(newApp())
      .post("/api/recipes")
      .send({ name: "סלט", ingredients: [] });
    expect(res.status).toBe(400);
  });

  it("saves the prep time and lists it", async () => {
    const app = newApp();
    const created = await request(app)
      .post("/api/recipes")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים"], prepTimeMinutes: 25 });
    expect(created.status).toBe(201);
    expect(created.body.prepTimeMinutes).toBe(25);

    const list = await request(app).get("/api/recipes");
    expect(list.body[0].prepTimeMinutes).toBe(25);
  });

  it.each([0, -5, 2.5, "20", null])("refuses a prep time of %j", async (prepTimeMinutes) => {
    const res = await request(newApp())
      .post("/api/recipes")
      .send({ name: "סלט", ingredients: ["מלפפון"], prepTimeMinutes });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("prepTimeMinutes");
  });

  it("replaces a recipe and leaves the others alone", async () => {
    const app = newApp();
    await request(app)
      .post("/api/recipes")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים"], prepTimeMinutes: 25 });
    await request(app).post("/api/recipes").send({ name: "סלט", ingredients: ["מלפפון"] });

    const updated = await request(app)
      .put("/api/recipes/1")
      .send({ name: " חביתה ", ingredients: ["2 ביצים"] });
    expect(updated.status).toBe(200);
    // The prep time was not sent, so it is gone.
    expect(updated.body).toEqual({ id: "1", name: "חביתה", ingredients: ["2 ביצים"], categories: [] });

    const list = await request(app).get("/api/recipes");
    expect(list.body).toEqual([updated.body, { id: "2", name: "סלט", ingredients: ["מלפפון"], categories: [] }]);
  });

  it("refuses an invalid update and keeps the recipe as it was", async () => {
    const app = newApp();
    const created = await request(app)
      .post("/api/recipes")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים"], prepTimeMinutes: 25 });

    const res = await request(app)
      .put("/api/recipes/1")
      .send({ name: "שקשוקה", ingredients: ["4 ביצים"], prepTimeMinutes: 0 });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("prepTimeMinutes");

    const list = await request(app).get("/api/recipes");
    expect(list.body).toEqual([created.body]);
  });

  it("deletes only the chosen recipe", async () => {
    const app = newApp();
    await request(app).post("/api/recipes").send({ name: "שקשוקה", ingredients: ["4 ביצים"] });
    await request(app).post("/api/recipes").send({ name: "סלט", ingredients: ["מלפפון"] });

    const res = await request(app).delete("/api/recipes/1");
    expect(res.status).toBe(204);

    const list = await request(app).get("/api/recipes");
    expect(list.body).toEqual([{ id: "2", name: "סלט", ingredients: ["מלפפון"], categories: [] }]);
  });

  it.each(["99", "abc"])("returns 404 for a missing recipe (id %s)", async (id) => {
    const app = newApp();
    await request(app).post("/api/recipes").send({ name: "סלט", ingredients: ["מלפפון"] });

    const updated = await request(app)
      .put(`/api/recipes/${id}`)
      .send({ name: "חביתה", ingredients: ["2 ביצים"] });
    expect(updated.status).toBe(404);

    const deleted = await request(app).delete(`/api/recipes/${id}`);
    expect(deleted.status).toBe(404);

    const list = await request(app).get("/api/recipes");
    expect(list.body).toHaveLength(1);
  });

  it("saves categories without extra spaces or repeats", async () => {
    const app = newApp();
    const created = await request(app)
      .post("/api/recipes")
      .send({ name: "עוגת גבינה", ingredients: ["גבינה"], categories: [" חלבי ", "קינוחים", "חלבי", "ימי  הולדת"] });
    expect(created.status).toBe(201);
    expect(created.body.categories).toEqual(["חלבי", "קינוחים", "ימי הולדת"]);

    const list = await request(app).get("/api/recipes");
    expect(list.body[0].categories).toEqual(["חלבי", "קינוחים", "ימי הולדת"]);
  });

  it("returns an empty list for a recipe with no categories", async () => {
    const res = await request(newApp())
      .post("/api/recipes")
      .send({ name: "סלט", ingredients: ["מלפפון"] });
    expect(res.status).toBe(201);
    expect(res.body.categories).toEqual([]);
  });

  it("replaces the categories in an update, and clears them when they are not sent", async () => {
    const app = newApp();
    const recipe = { name: "סלט", ingredients: ["מלפפון"] };
    const { body } = await request(app)
      .post("/api/recipes")
      .send({ ...recipe, categories: ["סלטים"] });

    const changed = await request(app)
      .put(`/api/recipes/${body.id}`)
      .send({ ...recipe, categories: ["פרווה", "יום יומי"] });
    expect(changed.body.categories).toEqual(["פרווה", "יום יומי"]);

    const cleared = await request(app).put(`/api/recipes/${body.id}`).send(recipe);
    expect(cleared.body.categories).toEqual([]);
  });

  it.each(["חלבי", null, [""], ["  "], [5], ["א".repeat(31)]])("refuses the categories %j", async (categories) => {
    const res = await request(newApp())
      .post("/api/recipes")
      .send({ name: "סלט", ingredients: ["מלפפון"], categories });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("categories");
  });
});
