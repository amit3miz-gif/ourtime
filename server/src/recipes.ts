export type Recipe = {
  id: string;
  name: string;
  ingredients: string[];
  prepTimeMinutes?: number;
};

export type NewRecipe = Omit<Recipe, "id">;

// The methods are async so that a database can implement the same interface.
export interface RecipeStore {
  list(): Promise<Recipe[]>;
  // Resolves to null when there is no recipe with this id.
  get(id: string): Promise<Recipe | null>;
  add(input: NewRecipe): Promise<Recipe>;
  // Replaces the whole recipe. Resolves to null when there is no recipe with this id.
  update(id: string, input: NewRecipe): Promise<Recipe | null>;
  // Resolves to false when there is no recipe with this id.
  remove(id: string): Promise<boolean>;
}

// Used by the tests: nothing is saved after the process stops.
export function createMemoryRecipeStore(): RecipeStore {
  const recipes: Recipe[] = [];
  let nextId = 1;

  return {
    async list() {
      return [...recipes];
    },
    async get(id) {
      return recipes.find((recipe) => recipe.id === id) ?? null;
    },
    async add(input) {
      const recipe = { id: String(nextId++), ...input };
      recipes.push(recipe);
      return recipe;
    },
    async update(id, input) {
      const index = recipes.findIndex((recipe) => recipe.id === id);
      if (index === -1) return null;
      const recipe = { id, ...input };
      recipes[index] = recipe;
      return recipe;
    },
    async remove(id) {
      const index = recipes.findIndex((recipe) => recipe.id === id);
      if (index === -1) return false;
      recipes.splice(index, 1);
      return true;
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
