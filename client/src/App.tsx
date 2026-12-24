import { useEffect, useRef, useState, type FormEvent } from "react";

type Recipe = {
  id: string;
  name: string;
  ingredients: string[];
  prepTimeMinutes?: number;
};

const NO_SERVER = "אין חיבור לשרת. בדקי שהוא רץ.";

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [name, setName] = useState("");
  const [prepTime, setPrepTime] = useState("");
  const [ingredientsText, setIngredientsText] = useState("");
  const [error, setError] = useState("");
  // The id of the recipe being edited, or null when the form adds a new one.
  const [editingId, setEditingId] = useState<string | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/recipes")
      .then((res) => res.json())
      .then(setRecipes)
      .catch(() => setError(NO_SERVER));
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setPrepTime("");
    setIngredientsText("");
    setError("");
  }

  function startEdit(recipe: Recipe) {
    setEditingId(recipe.id);
    setName(recipe.name);
    setPrepTime(recipe.prepTimeMinutes?.toString() ?? "");
    setIngredientsText(recipe.ingredients.join("\n"));
    setError("");
    // The form is above the list, so focusing it also scrolls it into view.
    nameInput.current?.focus();
  }

  async function saveRecipe(event: FormEvent) {
    event.preventDefault();
    setError("");
    // One ingredient per line in the text box.
    const ingredients = ingredientsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    // Prep time is optional: JSON.stringify leaves out undefined fields.
    const prepTimeMinutes = prepTime === "" ? undefined : Number(prepTime);

    try {
      const res = await fetch(editingId ? `/api/recipes/${editingId}` : "/api/recipes", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, ingredients, prepTimeMinutes }),
      });
      if (res.status === 404) {
        setError("המתכון כבר לא קיים. אפשר לרענן את הדף.");
        return;
      }
      if (res.status === 400) {
        setError("צריך שם למתכון ולפחות מצרך אחד.");
        return;
      }
      if (!res.ok) {
        setError("השמירה נכשלה. כדאי לנסות שוב.");
        return;
      }
      const saved: Recipe = await res.json();
      setRecipes((current) =>
        editingId ? current.map((recipe) => (recipe.id === saved.id ? saved : recipe)) : [...current, saved],
      );
      resetForm();
    } catch {
      setError(NO_SERVER);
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
      if (editingId === recipe.id) resetForm();
    } catch {
      setError(NO_SERVER);
    }
  }

  return (
    <main>
      <h1>המתכונים שלנו</h1>

      <form onSubmit={saveRecipe}>
        <input
          ref={nameInput}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="שם המתכון"
        />
        <input
          type="number"
          min={1}
          step={1}
          value={prepTime}
          onChange={(e) => setPrepTime(e.target.value)}
          placeholder="זמן הכנה בדקות (לא חובה)"
          aria-label="זמן הכנה בדקות"
        />
        <textarea
          value={ingredientsText}
          onChange={(e) => setIngredientsText(e.target.value)}
          placeholder={"מצרך בכל שורה, למשל:\n4 ביצים\n6 עגבניות"}
          rows={5}
        />
        <div className="actions">
          <button type="submit">{editingId ? "שמירה" : "הוספת מתכון"}</button>
          {editingId && (
            <button type="button" className="secondary" onClick={resetForm}>
              ביטול
            </button>
          )}
        </div>
        {error && <p className="error">{error}</p>}
      </form>

      <ul className="recipes">
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            <h2>{recipe.name}</h2>
            {recipe.prepTimeMinutes !== undefined && <p>זמן הכנה: {recipe.prepTimeMinutes} דק׳</p>}
            <p>{recipe.ingredients.join(" · ")}</p>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                aria-label={`עריכה: ${recipe.name}`}
                onClick={() => startEdit(recipe)}
              >
                עריכה
              </button>
              <button
                type="button"
                className="danger"
                aria-label={`מחיקה: ${recipe.name}`}
                onClick={() => deleteRecipe(recipe)}
              >
                מחיקה
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
