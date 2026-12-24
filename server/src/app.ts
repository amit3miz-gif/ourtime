import cors from "cors";
import express from "express";

import { validateRecipe, type NewRecipe, type RecipeStore } from "./recipes.js";

// Keeps only the known fields of a validated body and trims the text.
function toNewRecipe({ name, ingredients, prepTimeMinutes }: NewRecipe): NewRecipe {
  return {
    name: name.trim(),
    ingredients: ingredients.map((item) => item.trim()),
    prepTimeMinutes,
  };
}

// The store is passed in, so each test can start with a fresh, empty one.
export function createApp(store: RecipeStore) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/api/recipes", async (_req, res) => {
    res.json(await store.list());
  });

  app.post("/api/recipes", async (req, res) => {
    const error = validateRecipe(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const recipe = await store.add(toNewRecipe(req.body));
    res.status(201).json(recipe);
  });

  // An id that is not a number becomes NaN, which matches no recipe, so it is a 404 too.
  app.put("/api/recipes/:id", async (req, res) => {
    const error = validateRecipe(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const recipe = await store.update(Number(req.params.id), toNewRecipe(req.body));
    if (!recipe) {
      res.status(404).json({ error: "recipe not found" });
      return;
    }
    res.json(recipe);
  });

  app.delete("/api/recipes/:id", async (req, res) => {
    const removed = await store.remove(Number(req.params.id));
    if (!removed) {
      res.status(404).json({ error: "recipe not found" });
      return;
    }
    res.status(204).end();
  });

  return app;
}
