import CategoryTags from "./CategoryTags";
import type { Recipe } from "./RecipesPage";

type Props = { recipes: Recipe[]; onOpen: (recipe: Recipe) => void };

export default function RecipeList({ recipes, onOpen }: Props) {
  return (
    <ul className="recipes">
      {recipes.map((recipe) => (
        <li key={recipe.id} onClick={() => onOpen(recipe)}>
          <h2>
            {/* A real button for the keyboard; its click reaches the <li>. */}
            <button type="button" className="link">
              {recipe.name}
            </button>
          </h2>
          <CategoryTags categories={recipe.categories} />
          {recipe.prepTimeMinutes !== undefined && <p>זמן הכנה: {recipe.prepTimeMinutes} דק׳</p>}
          <p>{recipe.ingredients.join(" · ")}</p>
        </li>
      ))}
    </ul>
  );
}
