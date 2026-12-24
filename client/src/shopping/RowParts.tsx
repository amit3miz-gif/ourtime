import type { ShoppingItem } from "./types";

type Props = {
  items: ShoppingItem[];
  recipeNameOf: (item: ShoppingItem) => string | undefined;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (item: ShoppingItem) => void;
};

// The items inside a merged row, each with its own buttons.
export default function RowParts({ items, recipeNameOf, onEdit, onDelete }: Props) {
  return (
    <ul className="shopping-list row-parts">
      {items.map((item) => (
        <li key={item.id} className="shopping-item">
          <span className="item-body">
            <span className="item-text">{item.text}</span>
            <small>{recipeNameOf(item) ?? "נוסף ידנית"}</small>
          </span>
          <button
            type="button"
            className="secondary"
            aria-label={`עריכה: ${item.text}`}
            onClick={() => onEdit(item)}
          >
            עריכה
          </button>
          <button
            type="button"
            className="danger"
            aria-label={`מחיקה: ${item.text}`}
            onClick={() => onDelete(item)}
          >
            מחיקה
          </button>
        </li>
      ))}
    </ul>
  );
}
