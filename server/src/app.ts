import cors from "cors";
import express from "express";

import { validateRecipe, type NewRecipe, type RecipeStore } from "./recipes.js";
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

// Keeps only the known fields of a validated body and trims the text.
function toNewRecipe({ name, ingredients, prepTimeMinutes }: NewRecipe): NewRecipe {
  return {
    name: name.trim(),
    ingredients: ingredients.map((item) => item.trim()),
    prepTimeMinutes,
  };
}

function toNewScheduleItem({ title, date, time, type, assignee, repeat }: NewScheduleItem): NewScheduleItem {
  return { title: title.trim(), date, time, type, assignee, repeat };
}

type Stores = { recipes: RecipeStore; schedule: ScheduleStore };

// The stores are passed in, so each test can start with fresh, empty ones.
export function createApp({ recipes, schedule }: Stores) {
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

  return app;
}
