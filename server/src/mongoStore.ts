import mongoose from "mongoose";

import type { NewRecipe, Recipe, RecipeStore } from "./recipes.js";

const recipeSchema = new mongoose.Schema<NewRecipe>(
  {
    name: { type: String, required: true },
    ingredients: { type: [String], required: true },
    prepTimeMinutes: Number,
    categories: [String],
  },
  { versionKey: false },
);

const RecipeModel = mongoose.model("Recipe", recipeSchema);

// The rest of the app knows only "id", so MongoDB's _id stays inside this file.
function toRecipe(doc: NewRecipe & { _id: mongoose.Types.ObjectId }): Recipe {
  // Recipes saved before there were categories do not have the field.
  const categories: string[] | undefined = doc.categories;
  return {
    id: doc._id.toString(),
    name: doc.name,
    ingredients: [...doc.ingredients],
    prepTimeMinutes: doc.prepTimeMinutes,
    categories: [...(categories ?? [])],
  };
}

// Uses the default Mongoose connection, so call mongoose.connect() first.
export function createMongoRecipeStore(): RecipeStore {
  return {
    async list() {
      // Oldest first, like the in-memory store.
      const docs = await RecipeModel.find().sort({ _id: 1 }).lean();
      return docs.map(toRecipe);
    },
    async get(id) {
      // Mongoose throws on an id it cannot convert; for us it is just a missing recipe.
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await RecipeModel.findById(id).lean();
      return doc && toRecipe(doc);
    },
    async add(input) {
      return toRecipe(await RecipeModel.create(input));
    },
    async update(id, input) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await RecipeModel.findOneAndReplace({ _id: id }, input, { returnDocument: "after" }).lean();
      return doc && toRecipe(doc);
    },
    async remove(id) {
      if (!mongoose.isValidObjectId(id)) return false;
      const result = await RecipeModel.deleteOne({ _id: id });
      return result.deletedCount === 1;
    },
  };
}
