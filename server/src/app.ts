import cors from "cors";
import express from "express";

import { mergeItems } from "./ingredients.js";
import { cleanCategories, validateRecipe, type NewRecipe, type RecipeStore } from "./recipes.js";
import {
  addDays,
  expandWeek,
  occursOn,
  toOccurrence,
  validateDone,
  validateScheduleItem,
  validateWeekStart,
  type NewScheduleItem,
  type ScheduleStore,
} from "./schedule.js";
import {
  validateBoughtChange,
  validateIds,
  validateItemChange,
  validateNewItem,
  type ItemChange,
  type ShoppingStore,
} from "./shopping.js";

// Keeps only the known fields of a validated body and trims the text.
function toNewRecipe(body: Omit<NewRecipe, "categories"> & { categories?: string[] }): NewRecipe {
  const { name, ingredients, prepTimeMinutes, categories = [] } = body;
  return {
    name: name.trim(),
    ingredients: ingredients.map((item) => item.trim()),
    prepTimeMinutes,
    categories: cleanCategories(categories),
  };
}

function toNewScheduleItem({ title, date, time, type, assignee, repeat }: NewScheduleItem): NewScheduleItem {
  return { title: title.trim(), date, time, type, assignee, repeat };
}

type Stores = { recipes: RecipeStore; schedule: ScheduleStore; shopping: ShoppingStore };

// The stores are passed in, so each test can start with fresh, empty ones.
export function createApp({ recipes, schedule, shopping }: Stores) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/api/recipes", async (_req, res) => {
    res.json(await recipes.list());
  });

  app.post("/api/recipes", async (req, res) => {
    const error = validateRecipe(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const recipe = await recipes.add(toNewRecipe(req.body));
    res.status(201).json(recipe);
  });

  app.put("/api/recipes/:id", async (req, res) => {
    const error = validateRecipe(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const recipe = await recipes.update(req.params.id, toNewRecipe(req.body));
    if (!recipe) {
      res.status(404).json({ error: "recipe not found" });
      return;
    }
    res.json(recipe);
  });

  app.delete("/api/recipes/:id", async (req, res) => {
    const removed = await recipes.remove(req.params.id);
    if (!removed) {
      res.status(404).json({ error: "recipe not found" });
      return;
    }
    // Nobody could uncheck a deleted recipe, so it leaves the shopping list too.
    await shopping.removeRecipe(req.params.id);
    res.status(204).end();
  });

  app.get("/api/schedule", async (req, res) => {
    const error = validateWeekStart(req.query.weekStart);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const weekStart = req.query.weekStart as string;
    const items = await schedule.listBetween(weekStart, addDays(weekStart, 6));
    res.json(expandWeek(items, weekStart));
  });

  app.post("/api/schedule", async (req, res) => {
    const error = validateScheduleItem(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const item = await schedule.add(toNewScheduleItem(req.body));
    res.status(201).json(item);
  });

  app.put("/api/schedule/:id", async (req, res) => {
    const error = validateScheduleItem(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const item = await schedule.update(req.params.id, toNewScheduleItem(req.body));
    if (!item) {
      res.status(404).json({ error: "schedule item not found" });
      return;
    }
    res.json(item);
  });

  // Marks one day of a task as done or not done.
  app.put("/api/schedule/:id/done", async (req, res) => {
    const error = validateDone(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const { date, done } = req.body as { date: string; done: boolean };
    const item = await schedule.get(req.params.id);
    if (!item) {
      res.status(404).json({ error: "schedule item not found" });
      return;
    }
    if (item.type !== "task") {
      res.status(400).json({ error: "only a task can be marked as done" });
      return;
    }
    if (!occursOn(item, date)) {
      res.status(400).json({ error: `this task does not occur on ${date}` });
      return;
    }
    const updated = await schedule.setDone(item.id, date, done);
    if (!updated) {
      res.status(404).json({ error: "schedule item not found" });
      return;
    }
    res.json(toOccurrence(updated, date));
  });

  app.delete("/api/schedule/:id", async (req, res) => {
    const removed = await schedule.remove(req.params.id);
    if (!removed) {
      res.status(404).json({ error: "schedule item not found" });
      return;
    }
    res.status(204).end();
  });

  app.get("/api/shopping", async (_req, res) => {
    const list = await shopping.get();
    // Items are saved one by one and merged only here, so unchecking a recipe removes just its part.
    res.json({ ...list, rows: mergeItems(list.items) });
  });

  // Checks a recipe for this week and adds its ingredients to the list.
  app.put("/api/shopping/recipes/:recipeId", async (req, res) => {
    const recipe = await recipes.get(req.params.recipeId);
    if (!recipe) {
      res.status(404).json({ error: "recipe not found" });
      return;
    }
    res.json(await shopping.addRecipe(recipe.id, recipe.ingredients));
  });

  // Unchecks a recipe and removes its items. Fine to repeat, so there is no 404 here.
  app.delete("/api/shopping/recipes/:recipeId", async (req, res) => {
    res.json(await shopping.removeRecipe(req.params.recipeId));
  });

  app.post("/api/shopping/items", async (req, res) => {
    const error = validateNewItem(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const { text } = req.body as { text: string };
    res.status(201).json(await shopping.addItem(text.trim()));
  });

  // PATCH and not PUT: marking an item as bought must not undo a text edit from another phone.
  app.patch("/api/shopping/items/:id", async (req, res) => {
    const error = validateItemChange(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const { text, bought } = req.body as ItemChange;
    const change: ItemChange = {};
    if (text !== undefined) change.text = text.trim();
    if (bought !== undefined) change.bought = bought;
    const item = await shopping.updateItem(req.params.id, change);
    if (!item) {
      res.status(404).json({ error: "shopping item not found" });
      return;
    }
    res.json(item);
  });

  // Marks all the items of a merged row.
  app.patch("/api/shopping/items", async (req, res) => {
    const error = validateBoughtChange(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const { ids, bought } = req.body as { ids: string[]; bought: boolean };
    if (!(await shopping.setBought(ids, bought))) {
      res.status(404).json({ error: "shopping items not found" });
      return;
    }
    res.status(204).end();
  });

  // Deletes all the items of a merged row.
  app.delete("/api/shopping/items", async (req, res) => {
    const error = validateIds(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    if (!(await shopping.removeItems(req.body.ids))) {
      res.status(404).json({ error: "shopping items not found" });
      return;
    }
    res.status(204).end();
  });

  app.delete("/api/shopping/items/:id", async (req, res) => {
    const removed = await shopping.removeItems([req.params.id]);
    if (!removed) {
      res.status(404).json({ error: "shopping item not found" });
      return;
    }
    res.status(204).end();
  });

  app.delete("/api/shopping/bought", async (_req, res) => {
    res.json(await shopping.removeBought());
  });

  app.delete("/api/shopping", async (_req, res) => {
    res.json(await shopping.clear());
  });

  return app;
}
