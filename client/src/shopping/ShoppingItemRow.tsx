import type { ShoppingRow } from "./types";

type Props = {
  row: ShoppingRow;
  recipeNames: string[];
  onToggleBought: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ShoppingItemRow({ row, recipeNames, onToggleBought, onEdit, onDelete }: Props) {
  return (
    <li className={row.bought ? "shopping-item bought" : "shopping-item"}>
      <label>
        <input type="checkbox" checked={row.bought} onChange={onToggleBought} />
        <span className="item-body">
          <span className="item-text">{row.text}</span>
          {recipeNames.length > 0 && <small>{recipeNames.join(" · ")}</small>}
        </span>
      </label>
      <button type="button" className="secondary" aria-label={`עריכה: ${row.text}`} onClick={onEdit}>
        עריכה
      </button>
      <button type="button" className="danger" aria-label={`מחיקה: ${row.text}`} onClick={onDelete}>
        מחיקה
      </button>
    </li>
  );
}
