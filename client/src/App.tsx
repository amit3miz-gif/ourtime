import { useEffect, useState, type FormEvent } from "react";

type Recipe = {
  id: string;
  name: string;
  ingredients: string[];
  prepTimeMinutes?: number;
};

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [name, setName] = useState("");
  const [prepTime, setPrepTime] = useState("");
  const [ingredientsText, setIngredientsText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/recipes")
      .then((res) => res.json())
      .then(setRecipes)
      .catch(() => setError("אין חיבור לשרת. בדקי שהוא רץ."));
  }, []);

  async function addRecipe(event: FormEvent) {
    event.preventDefault();
    setError("");
    // One ingredient per line in the text box.
    const ingredients = ingredientsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    // Prep time is optional: JSON.stringify leaves out undefined fields.
    const prepTimeMinutes = prepTime === "" ? undefined : Number(prepTime);

    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, ingredients, prepTimeMinutes }),
    });
    if (!res.ok) {
      setError("צריך שם למתכון ולפחות מצרך אחד.");
      return;
    }
    const recipe: Recipe = await res.json();
    setRecipes((current) => [...current, recipe]);
    setName("");
    setPrepTime("");
    setIngredientsText("");
  }

  return (
    <main>
      <h1>המתכונים שלנו</h1>

      <form onSubmit={addRecipe}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="שם המתכון" />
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
        <button type="submit">הוספת מתכון</button>
        {error && <p className="error">{error}</p>}
      </form>

      <ul className="recipes">
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            <h2>{recipe.name}</h2>
            {recipe.prepTimeMinutes !== undefined && <p>זמן הכנה: {recipe.prepTimeMinutes} דק׳</p>}
            <p>{recipe.ingredients.join(" · ")}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
