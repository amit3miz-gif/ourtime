export type ShoppingItem = {
  id: string;
  text: string;
  bought: boolean;
  recipeId?: string; // only on items that came from a recipe
};

// There is one list for the home. recipeIds are the recipes planned for this week. They are
// kept apart from the items, so a recipe stays checked after its bought items are cleared.
export type ShoppingList = { recipeIds: string[]; items: ShoppingItem[] };

export type ItemChange = Partial<Pick<ShoppingItem, "text" | "bought">>;

export interface ShoppingStore {
  // Items are in the order they were added.
  get(): Promise<ShoppingList>;
  // Adds one item per ingredient. Does nothing if the recipe is already checked.
  addRecipe(recipeId: string, ingredients: string[]): Promise<ShoppingList>;
  // Also removes the recipe's items.
  removeRecipe(recipeId: string): Promise<ShoppingList>;
  addItem(text: string): Promise<ShoppingItem>;
  // Changes only the given fields. Resolves to null when there is no item with this id.
  updateItem(id: string, change: ItemChange): Promise<ShoppingItem | null>;
  // Resolves to false when there is no item with this id.
  removeItem(id: string): Promise<boolean>;
  removeBought(): Promise<ShoppingList>;
  // Removes all the items and unchecks all the recipes.
  clear(): Promise<ShoppingList>;
}

// Used by the tests: nothing is saved after the process stops.
export function createMemoryShoppingStore(): ShoppingStore {
  let list: ShoppingList = { recipeIds: [], items: [] };
  let nextId = 1;
  const newItem = (text: string, recipeId?: string): ShoppingItem => ({
    id: String(nextId++),
    text,
    bought: false,
    recipeId,
  });

  return {
    async get() {
      return list;
    },
    async addRecipe(recipeId, ingredients) {
      if (!list.recipeIds.includes(recipeId)) {
        list = {
          recipeIds: [...list.recipeIds, recipeId],
          items: [...list.items, ...ingredients.map((text) => newItem(text, recipeId))],
        };
      }
      return list;
    },
    async removeRecipe(recipeId) {
      list = {
        recipeIds: list.recipeIds.filter((id) => id !== recipeId),
        items: list.items.filter((item) => item.recipeId !== recipeId),
      };
      return list;
    },
    async addItem(text) {
      const item = newItem(text);
      list = { ...list, items: [...list.items, item] };
      return item;
    },
    async updateItem(id, change) {
      const current = list.items.find((item) => item.id === id);
      if (!current) return null;
      const updated = { ...current, ...change };
      list = { ...list, items: list.items.map((item) => (item.id === id ? updated : item)) };
      return updated;
    },
    async removeItem(id) {
      const items = list.items.filter((item) => item.id !== id);
      const removed = items.length < list.items.length;
      list = { ...list, items };
      return removed;
    },
    async removeBought() {
      list = { ...list, items: list.items.filter((item) => !item.bought) };
      return list;
    },
    async clear() {
      list = { recipeIds: [], items: [] };
      return list;
    },
  };
}

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";

// The validators return an error message, or null when the input is valid.
export function validateNewItem(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return "Body must be a JSON object";
  return isText((body as Record<string, unknown>).text) ? null : "text is required";
}

export function validateItemChange(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return "Body must be a JSON object";
  const { text, bought } = body as Record<string, unknown>;
  if (text === undefined && bought === undefined) return "send text, bought or both";
  if (text !== undefined && !isText(text)) return "text must be a non-empty string";
  if (bought !== undefined && typeof bought !== "boolean") return "bought must be true or false";
  return null;
}
