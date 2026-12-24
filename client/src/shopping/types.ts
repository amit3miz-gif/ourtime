export type ShoppingItem = {
  id: string;
  text: string;
  bought: boolean;
  recipeId?: string; // only on items that came from a recipe
};

// recipeIds are the recipes checked for this week.
export type ShoppingList = { recipeIds: string[]; items: ShoppingItem[] };
