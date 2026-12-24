import { useEffect, useState } from "react";

import { NO_SERVER } from "./messages";
import Modal from "./Modal";
import RecipeForm from "./RecipeForm";

export type Recipe = {
  id: string;
  name: string;
  ingredients: string[];
  prepTimeMinutes?: number;
};

type Popup = { kind: "details"; recipe: Recipe } | { kind: "form"; editing: Recipe | null };

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [error, setError] = useState("");
  const [popup, setPopup] = useState<Popup | null>(null);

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
      <button type="button" onClick={() => show({ kind: "form", editing: null })}>
        + מתכון חדש
      </button>
      {error && !popup && <p className="error">{error}</p>}

      <ul className="recipes">
        {recipes.map((recipe) => (
          <li key={recipe.id} onClick={() => show({ kind: "details", recipe })}>
            <h2>
              {/* A real button for the keyboard; its click reaches the <li>. */}
              <button type="button" className="link">
                {recipe.name}
              </button>
            </h2>
            {recipe.prepTimeMinutes !== undefined && <p>זמן הכנה: {recipe.prepTimeMinutes} דק׳</p>}
            <p>{recipe.ingredients.join(" · ")}</p>
          </li>
        ))}
      </ul>

      {popup?.kind === "details" && (
        <Modal title={popup.recipe.name} onClose={() => show(null)}>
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
            onSave={(fields) => saveRecipe(popup.editing, fields)}
            onCancel={() => show(null)}
          />
        </Modal>
      )}
    </div>
  );
}
