import type { Recipe } from "../RecipesPage";

type Props = {
  recipes: Recipe[];
  checkedIds: string[];
  onToggle: (recipe: Recipe, checked: boolean) => void;
};

export default function RecipeChecklist({ recipes, checkedIds, onToggle }: Props) {
  if (recipes.length === 0) return <p className="note">אין עדיין מתכונים. אפשר להוסיף בטאב "מתכונים".</p>;
  return (
    <ul className="recipe-checklist">
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <label>
            <input
              type="checkbox"
              checked={checkedIds.includes(recipe.id)}
              onChange={(e) => onToggle(recipe, e.target.checked)}
            />
            <span>{recipe.name}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
