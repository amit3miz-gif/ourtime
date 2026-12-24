import { usedCategories } from "./categories";
import type { Recipe } from "./RecipesPage";

type Props = {
  recipes: Recipe[];
  // null means all the recipes.
  selected: string | null;
  onSelect: (category: string | null) => void;
};

export default function CategoryFilter({ recipes, selected, onSelect }: Props) {
  const categories = usedCategories(recipes);
  if (categories.length === 0) return null;
  return (
    <div className="chips" role="group" aria-label="סינון לפי קטגוריה">
      {[null, ...categories].map((category) => (
        <button
          key={category ?? ""}
          type="button"
          className="chip"
          aria-pressed={category === selected}
          onClick={() => onSelect(category)}
        >
          {category ?? "הכול"}
        </button>
      ))}
    </div>
  );
}
