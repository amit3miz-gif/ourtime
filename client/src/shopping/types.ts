export type ShoppingItem = {
  id: string;
  text: string;
  bought: boolean;
  recipeId?: string; // only on items that came from a recipe
};

// One line in the list: an item, or several items with the same name that the server merged.
export type ShoppingRow = { text: string; bought: boolean; items: ShoppingItem[] };

// recipeIds are the recipes checked for this week.
export type ShoppingList = { recipeIds: string[]; rows: ShoppingRow[] };
