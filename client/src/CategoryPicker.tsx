import { addCategory, MAX_CATEGORY_LENGTH } from "./categories";

type Props = {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  // The new category being typed. The form keeps it, so saving includes it too.
  newCategory: string;
  onNewCategoryChange: (text: string) => void;
};

export default function CategoryPicker(props: Props) {
  const { options, selected, onChange, newCategory, onNewCategoryChange } = props;
  const chips = [...options, ...selected.filter((category) => !options.includes(category))];

  function toggle(category: string) {
    onChange(
      selected.includes(category) ? selected.filter((other) => other !== category) : [...selected, category],
    );
  }

  function addNew() {
    onChange(addCategory(selected, newCategory, options));
    onNewCategoryChange("");
  }

  return (
    <fieldset className="category-picker">
      <legend>קטגוריות</legend>
      <div className="chips">
        {chips.map((category) => (
          <button
            key={category}
            type="button"
            className="chip"
            aria-pressed={selected.includes(category)}
            onClick={() => toggle(category)}
          >
            {category}
          </button>
        ))}
      </div>
      <div className="add-item">
        <input
          value={newCategory}
          maxLength={MAX_CATEGORY_LENGTH}
          onChange={(e) => onNewCategoryChange(e.target.value)}
          onKeyDown={(e) => {
            // Enter adds the category instead of sending the whole form.
            if (e.key === "Enter") {
              e.preventDefault();
              addNew();
            }
          }}
          placeholder="קטגוריה חדשה"
          aria-label="קטגוריה חדשה"
        />
        <button type="button" className="secondary" onClick={addNew}>
          הוספה
        </button>
      </div>
    </fieldset>
  );
}
