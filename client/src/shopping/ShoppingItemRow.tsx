import type { ShoppingItem } from "./types";

type Props = {
  item: ShoppingItem;
  recipeName?: string;
  onToggleBought: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ShoppingItemRow({ item, recipeName, onToggleBought, onEdit, onDelete }: Props) {
  return (
    <li className={item.bought ? "shopping-item bought" : "shopping-item"}>
      <label>
        <input type="checkbox" checked={item.bought} onChange={onToggleBought} />
        <span className="item-body">
          <span className="item-text">{item.text}</span>
          {recipeName && <small>{recipeName}</small>}
        </span>
      </label>
      <button type="button" className="secondary" aria-label={`עריכה: ${item.text}`} onClick={onEdit}>
        עריכה
      </button>
      <button type="button" className="danger" aria-label={`מחיקה: ${item.text}`} onClick={onDelete}>
        מחיקה
      </button>
    </li>
  );
}
