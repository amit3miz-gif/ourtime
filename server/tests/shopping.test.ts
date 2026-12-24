import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import type { ShoppingRow } from "../src/ingredients.js";
import { createMemoryRecipeStore } from "../src/recipes.js";
import { createMemoryScheduleStore } from "../src/schedule.js";
import { createMemoryShoppingStore, type ShoppingItem, type ShoppingList } from "../src/shopping.js";

describe("shopping API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp({
      recipes: createMemoryRecipeStore(),
      schedule: createMemoryScheduleStore(),
      shopping: createMemoryShoppingStore(),
    });
  });

  async function addRecipe(name: string, ingredients: string[]): Promise<string> {
    const res = await request(app).post("/api/recipes").send({ name, ingredients });
    expect(res.status).toBe(201);
    return res.body.id;
  }

  async function addItem(text: string): Promise<ShoppingItem> {
    const res = await request(app).post("/api/shopping/items").send({ text });
    expect(res.status).toBe(201);
    return res.body;
  }

  async function getAll(): Promise<ShoppingList & { rows: ShoppingRow[] }> {
    const res = await request(app).get("/api/shopping");
    expect(res.status).toBe(200);
    return res.body;
  }

  // The list as it is saved, without the merged rows.
  async function getList(): Promise<ShoppingList> {
    const { recipeIds, items } = await getAll();
    return { recipeIds, items };
  }

  const rowTexts = async () => (await getAll()).rows.map((row) => row.text);

  const texts = async () => (await getList()).items.map((item) => item.text);
  const check = (id: string) => request(app).put(`/api/shopping/recipes/${id}`);
  const uncheck = (id: string) => request(app).delete(`/api/shopping/recipes/${id}`);
  const change = (id: string, body: object) => request(app).patch(`/api/shopping/items/${id}`).send(body);

  it("starts empty", async () => {
    expect(await getList()).toEqual({ recipeIds: [], items: [] });
  });

  it("adds each ingredient of a checked recipe as a linked item", async () => {
    const id = await addRecipe("שקשוקה", ["4 ביצים", "6 עגבניות"]);
    const res = await check(id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      recipeIds: [id],
      items: [
        { id: expect.any(String), text: "4 ביצים", bought: false, recipeId: id },
        { id: expect.any(String), text: "6 עגבניות", bought: false, recipeId: id },
      ],
    });
    expect(await getList()).toEqual(res.body);
  });

  it("does not add the items twice, even when checked at the same time", async () => {
    const id = await addRecipe("סלט", ["מלפפון"]);
    await Promise.all([check(id), check(id), check(id)]);
    const list = await getList();
    expect(list.recipeIds).toEqual([id]);
    expect(list.items).toHaveLength(1);
  });

  it("saves the same ingredient of two recipes as two items", async () => {
    await check(await addRecipe("שקשוקה", ["ביצים"]));
    await check(await addRecipe("חביתה", ["ביצים"]));
    expect(await texts()).toEqual(["ביצים", "ביצים"]);
  });

  it("unchecking removes only that recipe's items, bought ones too", async () => {
    const first = await addRecipe("שקשוקה", ["ביצים", "עגבניות"]);
    const second = await addRecipe("סלט", ["מלפפון"]);
    await check(first);
    await check(second);
    await addItem("נייר טואלט");
    await change((await getList()).items[0].id, { bought: true });

    const res = await uncheck(first);
    expect(res.status).toBe(200);
    expect(res.body.recipeIds).toEqual([second]);
    expect(await texts()).toEqual(["מלפפון", "נייר טואלט"]);
  });

  it("returns 404 when checking a recipe that does not exist", async () => {
    expect((await check("99")).status).toBe(404);
    expect(await getList()).toEqual({ recipeIds: [], items: [] });
  });

  it("deleting a recipe removes it from the list", async () => {
    const id = await addRecipe("סלט", ["מלפפון"]);
    await check(id);
    await addItem("חלב");
    expect((await request(app).delete(`/api/recipes/${id}`)).status).toBe(204);
    expect((await getList()).recipeIds).toEqual([]);
    expect(await texts()).toEqual(["חלב"]);
  });

  it("adds a free item with trimmed text and no recipe", async () => {
    const item = await addItem("  נייר טואלט ");
    expect(item).toEqual({ id: expect.any(String), text: "נייר טואלט", bought: false });
    expect((await getList()).items).toEqual([item]);
  });

  it("changes only the fields that were sent", async () => {
    const { id } = await addItem("חלב");
    await addItem("לחם");
    expect((await change(id, { bought: true })).body).toEqual({ id, text: "חלב", bought: true });
    expect((await change(id, { text: " חלב 3% " })).body).toEqual({ id, text: "חלב 3%", bought: true });
    expect((await change(id, { bought: false })).body.bought).toBe(false);
    expect(await texts()).toEqual(["חלב 3%", "לחם"]);
  });

  it("deletes one item", async () => {
    const { id } = await addItem("חלב");
    await addItem("לחם");
    expect((await request(app).delete(`/api/shopping/items/${id}`)).status).toBe(204);
    expect(await texts()).toEqual(["לחם"]);
  });

  it("returns 404 for a missing item", async () => {
    expect((await change("99", { bought: true })).status).toBe(404);
    expect((await request(app).delete("/api/shopping/items/99")).status).toBe(404);
  });

  it("clears the bought items and keeps the recipe checked", async () => {
    const id = await addRecipe("סלט", ["מלפפון"]);
    await check(id);
    await addItem("חלב");
    await change((await getList()).items[0].id, { bought: true });

    const res = await request(app).delete("/api/shopping/bought");
    expect(res.status).toBe(200);
    expect(res.body.recipeIds).toEqual([id]);
    expect(await texts()).toEqual(["חלב"]);
  });

  it("starts a new list, after which a recipe can be checked again", async () => {
    const id = await addRecipe("סלט", ["מלפפון"]);
    await check(id);
    await addItem("חלב");

    const res = await request(app).delete("/api/shopping");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ recipeIds: [], items: [] });
    await check(id);
    expect(await texts()).toEqual(["מלפפון"]);
  });

  it("shows merged rows, and unchecking a recipe takes away only its part", async () => {
    const first = await addRecipe("שקשוקה", ["4 ביצים", "מלח"]);
    const second = await addRecipe("חביתה", ["2 ביצים"]);
    await check(first);
    await check(second);
    await addItem("ביצים");

    const { rows, items } = await getAll();
    expect(rows.map((row) => row.text)).toEqual(["ביצים: 6 + ללא כמות", "מלח"]);
    expect(rows[0].items).toEqual([items[0], items[2], items[3]]);
    expect(rows[0].items.map((item) => item.recipeId)).toEqual([first, second, undefined]);

    await uncheck(first);
    expect(await rowTexts()).toEqual(["ביצים: 2 + ללא כמות"]);
  });

  it("marks all the items of a merged row, and only them", async () => {
    const eggs = [(await addItem("4 ביצים")).id, (await addItem("2 ביצים")).id];
    await addItem("חלב");
    const mark = (bought: boolean) => request(app).patch("/api/shopping/items").send({ ids: eggs, bought });

    expect((await mark(true)).status).toBe(204);
    expect((await getAll()).rows.map(({ text, bought }) => [text, bought])).toEqual([
      ["6 ביצים", true],
      ["חלב", false],
    ]);

    // A new part is still needed, so it does not join the bought row.
    await addItem("3 ביצים");
    expect(await rowTexts()).toEqual(["6 ביצים", "חלב", "3 ביצים"]);

    expect((await mark(false)).status).toBe(204);
    expect(await rowTexts()).toEqual(["9 ביצים", "חלב"]);
  });

  it("deletes all the items of a merged row, and skips ids that are gone", async () => {
    const eggs = [(await addItem("4 ביצים")).id, (await addItem("2 ביצים")).id];
    await addItem("חלב");
    const res = await request(app)
      .delete("/api/shopping/items")
      .send({ ids: [...eggs, "gone"] });
    expect(res.status).toBe(204);
    expect(await texts()).toEqual(["חלב"]);
  });

  it("returns 404 when none of the ids exist", async () => {
    await addItem("חלב");
    const ids = ["99", "abc"];
    expect((await request(app).patch("/api/shopping/items").send({ ids, bought: true })).status).toBe(404);
    expect((await request(app).delete("/api/shopping/items").send({ ids })).status).toBe(404);
    expect((await getList()).items[0].bought).toBe(false);
  });

  it.each([{}, { ids: [], bought: true }, { ids: "1", bought: true }, { ids: [1], bought: true }])(
    "refuses the ids in %j",
    async (body) => {
      await addItem("חלב");
      expect((await request(app).patch("/api/shopping/items").send(body)).status).toBe(400);
      expect((await request(app).delete("/api/shopping/items").send(body)).status).toBe(400);
      expect(await texts()).toEqual(["חלב"]);
    },
  );

  it("refuses to mark items without true or false", async () => {
    const { id } = await addItem("חלב");
    const res = await request(app)
      .patch("/api/shopping/items")
      .send({ ids: [id], bought: "yes" });
    expect(res.status).toBe(400);
  });

  it.each([{}, { text: " " }, { text: 5 }])("refuses a new item %j", async (body) => {
    const res = await request(app).post("/api/shopping/items").send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("text");
  });

  it.each([{}, { text: "" }, { text: null }, { bought: "yes" }, { text: "לחם", bought: 1 }])(
    "refuses the change %j",
    async (body) => {
      const item = await addItem("חלב");
      expect((await change(item.id, body)).status).toBe(400);
      expect((await getList()).items).toEqual([item]);
    },
  );
});
