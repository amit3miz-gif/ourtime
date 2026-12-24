import { useEffect, useState, type FormEvent } from "react";

type Recipe = {
  id: number;
  name: string;
  ingredients: string[];
};

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [name, setName] = useState("");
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

    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, ingredients }),
    });
    if (!res.ok) {
      setError("צריך שם למתכון ולפחות מצרך אחד.");
      return;
    }
    const recipe: Recipe = await res.json();
    setRecipes((current) => [...current, recipe]);
    setName("");
    setIngredientsText("");
  }

  return (
    <main>
      <h1>המתכונים שלנו</h1>

      <form onSubmit={addRecipe}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="שם המתכון" />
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
            <p>{recipe.ingredients.join(" · ")}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
