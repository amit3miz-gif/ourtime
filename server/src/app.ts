import cors from "cors";
import express from "express";

import { createRecipeStore, validateRecipe, type NewRecipe } from "./recipes.js";

// Building the app in a function lets each test start with a fresh, empty store.
export function createApp() {
  const app = express();
  const store = createRecipeStore();

  app.use(cors());
  app.use(express.json());

  app.get("/api/recipes", (_req, res) => {
    res.json(store.list());
  });

  app.post("/api/recipes", (req, res) => {
    const error = validateRecipe(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const { name, ingredients, prepTimeMinutes } = req.body as NewRecipe;
    const recipe = store.add({
      name: name.trim(),
      ingredients: ingredients.map((item) => item.trim()),
      prepTimeMinutes,
    });
    res.status(201).json(recipe);
  });

  return app;
}
