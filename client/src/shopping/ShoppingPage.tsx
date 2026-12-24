import { useEffect, useRef, useState, type FormEvent } from "react";

import { filterByCategory, usedCategories } from "../categories";
import CategoryFilter from "../CategoryFilter";
import { NO_SERVER } from "../messages";
import Modal from "../Modal";
import type { Recipe } from "../RecipesPage";
import EditItemForm from "./EditItemForm";
import RecipeChecklist from "./RecipeChecklist";
import RowParts from "./RowParts";
import ShoppingItemRow from "./ShoppingItemRow";
import type { ShoppingItem, ShoppingList, ShoppingRow } from "./types";

type Popup = { kind: "edit"; item: ShoppingItem } | { kind: "parts"; ids: string[] };

const idsOf = (row: ShoppingRow) => row.items.map((item) => item.id);

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Status ${res.status}`);
  return res.json();
}

export default function ShoppingPage() {
  const [list, setList] = useState<ShoppingList>({ recipeIds: [], rows: [] });
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const [newText, setNewText] = useState("");
  const [popup, setPopup] = useState<Popup | null>(null);
  const [error, setError] = useState("");
  const lastLoad = useRef(0);

  async function load() {
    const thisLoad = ++lastLoad.current;
    try {
      const [loadedList, loadedRecipes] = await Promise.all([
        getJson<ShoppingList>("/api/shopping"),
        getJson<Recipe[]>("/api/recipes"),
      ]);
      // After quick clicks only the newest answer counts.
      if (thisLoad !== lastLoad.current) return;
      setList(loadedList);
      setRecipes(loadedRecipes);
    } catch {
      setError(NO_SERVER);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Sends a change and loads the list again, which also brings changes from the other phone.
  // Resolves to an error message, or null when it worked.
  async function send(method: string, path: string, body?: object): Promise<string | null> {
    let message: string | null = null;
    try {
      const res = await fetch(`/api/shopping${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      if (res.status === 404) {
        // Already deleted, which is fine if deleting is what was asked.
        message = method === "DELETE" ? null : "זה כבר לא קיים. הרשימה עודכנה.";
      } else if (res.status === 400) {
        message = "צריך לכתוב מה לקנות.";
      } else if (!res.ok) {
        message = "הפעולה נכשלה. כדאי לנסות שוב.";
      }
    } catch {
      return NO_SERVER;
    }
    await load();
    return message;
  }

  // For changes made on the page itself, where the error is shown at the top.
  async function change(method: string, path: string, body?: object) {
    setError("");
    const message = await send(method, path, body);
    if (message) setError(message);
    return message === null;
  }

  async function addItem(event: FormEvent) {
    event.preventDefault();
    const text = newText.trim();
    if (!text) return;
    // Cleared right away, so a second Enter does not add the item twice.
    setNewText("");
    if (!(await change("POST", "/items", { text }))) setNewText((current) => current || text);
  }

  // Opens a popup, or closes the open one with null.
  function show(next: Popup | null) {
    setError("");
    setPopup(next);
  }

  function editRow(row: ShoppingRow) {
    show(row.items.length === 1 ? { kind: "edit", item: row.items[0] } : { kind: "parts", ids: idsOf(row) });
  }

  function deleteRow(row: ShoppingRow) {
    const count = row.items.length;
    if (count > 1 && !window.confirm(`למחוק את "${row.text}"? יימחקו כל ${count} הפריטים שבשורה.`)) return;
    change("DELETE", "/items", { ids: idsOf(row) });
  }

  function clearList() {
    if (!window.confirm("להתחיל רשימה חדשה? כל הפריטים יימחקו וסימוני המתכונים יבוטלו.")) return;
    change("DELETE", "");
  }

  // Only changes which recipes are shown; a hidden recipe stays checked.
  const category = usedCategories(recipes).find((used) => used === chosenCategory) ?? null;
  const recipeNameOf = (item: ShoppingItem) => recipes.find((recipe) => recipe.id === item.recipeId)?.name;
  // Each recipe once, even if two of its ingredients are in the row.
  const recipeNamesOf = (row: ShoppingRow) => [
    ...new Set(row.items.map(recipeNameOf).filter((name) => name !== undefined)),
  ];

  const bought = list.rows.filter((row) => row.bought);
  const sortedRows = [...list.rows.filter((row) => !row.bought), ...bought];
  const isEmpty = list.rows.length === 0;
  // Taken from the loaded list, so a deleted part leaves the open popup too.
  const parts =
    popup?.kind === "parts"
      ? list.rows.flatMap((row) => row.items).filter((item) => popup.ids.includes(item.id))
      : [];
  const errorMessage = error && <p className="error">{error}</p>;

  return (
    <div className="shopping-page">
      {!popup && errorMessage}

      <section>
        <h2>מה מבשלים השבוע</h2>
        <CategoryFilter recipes={recipes} selected={category} onSelect={setChosenCategory} />
        <RecipeChecklist
          recipes={filterByCategory(recipes, category)}
          checkedIds={list.recipeIds}
          onToggle={(recipe, checked) => change(checked ? "PUT" : "DELETE", `/recipes/${recipe.id}`)}
        />
      </section>

      <section>
        <h2>רשימת קניות</h2>
        <form className="add-item" onSubmit={addItem}>
          <input
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="עוד משהו? למשל: נייר טואלט"
            aria-label="פריט חדש"
          />
          <button type="submit">הוספה</button>
        </form>

        {isEmpty && <p className="note">הרשימה ריקה.</p>}
        <ul className="shopping-list">
          {sortedRows.map((row) => (
            <ShoppingItemRow
              key={row.items[0].id}
              row={row}
              recipeNames={recipeNamesOf(row)}
              onToggleBought={() => change("PATCH", "/items", { ids: idsOf(row), bought: !row.bought })}
              onEdit={() => editRow(row)}
              onDelete={() => deleteRow(row)}
            />
          ))}
        </ul>

        <div className="actions">
          <button
            type="button"
            className="secondary"
            disabled={bought.length === 0}
            onClick={() => change("DELETE", "/bought")}
          >
            ניקוי מה שנקנה
          </button>
          <button
            type="button"
            className="danger"
            disabled={isEmpty && list.recipeIds.length === 0}
            onClick={clearList}
          >
            רשימה חדשה
          </button>
        </div>
      </section>

      {parts.length > 0 && (
        <Modal title="הפריטים שבשורה" onClose={() => show(null)}>
          {errorMessage}
          <RowParts
            items={parts}
            recipeNameOf={recipeNameOf}
            onEdit={(item) => show({ kind: "edit", item })}
            onDelete={(item) => change("DELETE", `/items/${item.id}`)}
          />
        </Modal>
      )}
      {popup?.kind === "edit" && (
        <Modal title="עריכת פריט" onClose={() => show(null)}>
          <EditItemForm
            initialText={popup.item.text}
            onSave={async (text) => {
              const message = await send("PATCH", `/items/${popup.item.id}`, { text });
              if (message === null) show(null);
              return message;
            }}
            onCancel={() => show(null)}
          />
        </Modal>
      )}
    </div>
  );
}
