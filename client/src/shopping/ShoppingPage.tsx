import { useEffect, useRef, useState, type FormEvent } from "react";

import { NO_SERVER } from "../messages";
import Modal from "../Modal";
import type { Recipe } from "../RecipesPage";
import EditItemForm from "./EditItemForm";
import RecipeChecklist from "./RecipeChecklist";
import ShoppingItemRow from "./ShoppingItemRow";
import type { ShoppingItem, ShoppingList } from "./types";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Status ${res.status}`);
  return res.json();
}

export default function ShoppingPage() {
  const [list, setList] = useState<ShoppingList>({ recipeIds: [], items: [] });
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [newText, setNewText] = useState("");
  const [editing, setEditing] = useState<ShoppingItem | null>(null);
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

  function clearList() {
    if (!window.confirm("להתחיל רשימה חדשה? כל הפריטים יימחקו וסימוני המתכונים יבוטלו.")) return;
    change("DELETE", "");
  }

  const bought = list.items.filter((item) => item.bought);
  const sortedItems = [...list.items.filter((item) => !item.bought), ...bought];
  const isEmpty = list.items.length === 0;

  return (
    <div className="shopping-page">
      {error && <p className="error">{error}</p>}

      <section>
        <h2>מה מבשלים השבוע</h2>
        <RecipeChecklist
          recipes={recipes}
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
          {sortedItems.map((item) => (
            <ShoppingItemRow
              key={item.id}
              item={item}
              recipeName={recipes.find((recipe) => recipe.id === item.recipeId)?.name}
              onToggleBought={() => change("PATCH", `/items/${item.id}`, { bought: !item.bought })}
              onEdit={() => {
                setError("");
                setEditing(item);
              }}
              onDelete={() => change("DELETE", `/items/${item.id}`)}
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

      {editing && (
        <Modal title="עריכת פריט" onClose={() => setEditing(null)}>
          <EditItemForm
            initialText={editing.text}
            onSave={async (text) => {
              const message = await send("PATCH", `/items/${editing.id}`, { text });
              if (message === null) setEditing(null);
              return message;
            }}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
