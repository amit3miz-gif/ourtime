import { useState, type FormEvent } from "react";

import { addCategory } from "./categories";
import CategoryPicker from "./CategoryPicker";
import type { Recipe } from "./RecipesPage";

type Props = {
  // The recipe being edited, or null when the form adds a new one.
  editing: Recipe | null;
  categoryOptions: string[];
  // Resolves to an error message, or null when the recipe was saved.
  onSave: (fields: Omit<Recipe, "id">) => Promise<string | null>;
  onCancel: () => void;
};

export default function RecipeForm({ editing, categoryOptions, onSave, onCancel }: Props) {
  const [name, setName] = useState(editing?.name ?? "");
  const [prepTime, setPrepTime] = useState(editing?.prepTimeMinutes?.toString() ?? "");
  const [ingredientsText, setIngredientsText] = useState(editing?.ingredients.join("\n") ?? "");
  const [categories, setCategories] = useState(editing?.categories ?? []);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    // One ingredient per line in the text box.
    const ingredients = ingredientsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    // Prep time is optional: JSON.stringify leaves out undefined fields.
    const prepTimeMinutes = prepTime === "" ? undefined : Number(prepTime);
    // A category that was typed but not added yet is saved too.
    const allSelected = addCategory(categories, newCategory, categoryOptions);
    setError((await onSave({ name, ingredients, prepTimeMinutes, categories: allSelected })) ?? "");
  }

  return (
    <form onSubmit={submit}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="שם המתכון"
        aria-label="שם המתכון"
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
        aria-label="מצרכים, אחד בכל שורה"
        rows={5}
      />
      <CategoryPicker
        options={categoryOptions}
        selected={categories}
        onChange={setCategories}
        newCategory={newCategory}
        onNewCategoryChange={setNewCategory}
      />
      <div className="actions">
        <button type="submit">{editing ? "שמירה" : "הוספת מתכון"}</button>
        <button type="button" className="secondary" onClick={onCancel}>
          ביטול
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
