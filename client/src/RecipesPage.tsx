import { useEffect, useState } from "react";

import { allCategories, filterByCategory, groupByCategory, usedCategories } from "./categories";
import CategoryFilter from "./CategoryFilter";
import CategoryTags from "./CategoryTags";
import { NO_SERVER } from "./messages";
import Modal from "./Modal";
import RecipeForm from "./RecipeForm";
import RecipeList from "./RecipeList";

export type Recipe = {
  id: string;
  name: string;
  ingredients: string[];
  prepTimeMinutes?: number;
  categories: string[];
};

const VIEWS = { list: "רשימה", categories: "לפי קטגוריות" } as const;
type View = keyof typeof VIEWS;

type Popup = { kind: "details"; recipe: Recipe } | { kind: "form"; editing: Recipe | null };

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [error, setError] = useState("");
  const [popup, setPopup] = useState<Popup | null>(null);
  // The page stays mounted, so the view is remembered when the tab changes.
  const [view, setView] = useState<View>("list");
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  // Back to all the recipes when the last one in the chosen category is gone.
  const category = usedCategories(recipes).find((used) => used === chosenCategory) ?? null;

  useEffect(() => {
    fetch("/api/recipes")
      .then((res) => res.json())
      .then(setRecipes)
      .catch(() => setError(NO_SERVER));
  }, []);

  // Opens a popup, or closes the open one with null.
  function show(next: Popup | null) {
    setError("");
    setPopup(next);
  }

  const openDetails = (recipe: Recipe) => show({ kind: "details", recipe });

  async function saveRecipe(editing: Recipe | null, fields: Omit<Recipe, "id">): Promise<string | null> {
    try {
      const res = await fetch(editing ? `/api/recipes/${editing.id}` : "/api/recipes", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (res.status === 404) return "המתכון כבר לא קיים. אפשר לרענן את הדף.";
      if (res.status === 400) return "צריך שם למתכון ולפחות מצרך אחד.";
      if (!res.ok) return "השמירה נכשלה. כדאי לנסות שוב.";
      const saved: Recipe = await res.json();
      setRecipes((current) =>
        editing ? current.map((recipe) => (recipe.id === saved.id ? saved : recipe)) : [...current, saved],
      );
      // Otherwise a new recipe could be hidden by the filter, as if it was not saved.
      if (!editing && category !== null && !saved.categories.includes(category)) setChosenCategory(null);
      show(null);
      return null;
    } catch {
      return NO_SERVER;
    }
  }

  async function deleteRecipe(recipe: Recipe) {
    if (!window.confirm(`למחוק את המתכון "${recipe.name}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/recipes/${recipe.id}`, { method: "DELETE" });
      // 404 means it is already gone, so it should leave the list too.
      if (!res.ok && res.status !== 404) {
        setError("המחיקה נכשלה. כדאי לנסות שוב.");
        return;
      }
      setRecipes((current) => current.filter((item) => item.id !== recipe.id));
      show(null);
    } catch {
      setError(NO_SERVER);
    }
  }

  return (
    <div className="recipes-page">
      <div className="recipes-toolbar">
        <button type="button" onClick={() => show({ kind: "form", editing: null })}>
          + מתכון חדש
        </button>
        <div className="view-toggle" role="group" aria-label="תצוגה">
          {(Object.keys(VIEWS) as View[]).map((option) => (
            <button key={option} type="button" aria-pressed={option === view} onClick={() => setView(option)}>
              {VIEWS[option]}
            </button>
          ))}
        </div>
      </div>
      {error && !popup && <p className="error">{error}</p>}

      {view === "list" ? (
        <>
          <CategoryFilter recipes={recipes} selected={category} onSelect={setChosenCategory} />
          <RecipeList recipes={filterByCategory(recipes, category)} onOpen={openDetails} />
        </>
      ) : (
        groupByCategory(recipes).map((group) => (
          <section key={group.category ?? ""}>
            <h2 className="category-title">{group.category ?? "ללא קטגוריה"}</h2>
            <RecipeList recipes={group.recipes} onOpen={openDetails} />
          </section>
        ))
      )}

      {popup?.kind === "details" && (
        <Modal title={popup.recipe.name} onClose={() => show(null)}>
          <CategoryTags categories={popup.recipe.categories} />
          {popup.recipe.prepTimeMinutes !== undefined && <p>זמן הכנה: {popup.recipe.prepTimeMinutes} דק׳</p>}
          <h3>מצרכים</h3>
          <ul>
            {popup.recipe.ingredients.map((ingredient, index) => (
              <li key={index}>{ingredient}</li>
            ))}
          </ul>
          {error && <p className="error">{error}</p>}
          <div className="actions">
            <button type="button" onClick={() => show({ kind: "form", editing: popup.recipe })}>
              עריכה
            </button>
            <button type="button" className="danger" onClick={() => deleteRecipe(popup.recipe)}>
              מחיקה
            </button>
          </div>
        </Modal>
      )}
      {popup?.kind === "form" && (
        <Modal title={popup.editing ? "עריכת מתכון" : "מתכון חדש"} onClose={() => show(null)}>
          <RecipeForm
            editing={popup.editing}
            categoryOptions={allCategories(recipes)}
            onSave={(fields) => saveRecipe(popup.editing, fields)}
            onCancel={() => show(null)}
          />
        </Modal>
      )}
    </div>
  );
}
