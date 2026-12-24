// Recipes are kept in memory for now. Session 2 moves them to a database.
export type Recipe = {
  id: number;
  name: string;
  ingredients: string[];
  prepTimeMinutes?: number;
};

export type NewRecipe = Omit<Recipe, "id">;

export function createRecipeStore() {
  const recipes: Recipe[] = [];
  let nextId = 1;

  return {
    list(): Recipe[] {
      return recipes;
    },
    add(input: NewRecipe): Recipe {
      const recipe = { id: nextId++, ...input };
      recipes.push(recipe);
      return recipe;
    },
  };
}

// Returns an error message, or null when the input is a valid recipe.
export function validateRecipe(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return "Body must be a JSON object";
  const { name, ingredients, prepTimeMinutes } = body as Record<string, unknown>;
  if (typeof name !== "string" || name.trim() === "") return "name is required";
  if (!Array.isArray(ingredients) || ingredients.length === 0) return "ingredients must be a non-empty list";
  if (!ingredients.every((item) => typeof item === "string" && item.trim() !== "")) {
    return "every ingredient must be a non-empty string";
  }
  // Prep time is optional, but when it is sent it must make sense.
  if (prepTimeMinutes !== undefined && (!Number.isInteger(prepTimeMinutes) || (prepTimeMinutes as number) < 1)) {
    return "prepTimeMinutes must be a whole number of at least 1";
  }
  return null;
}
