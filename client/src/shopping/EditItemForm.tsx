import { useState, type FormEvent } from "react";

type Props = {
  initialText: string;
  // Resolves to an error message, or null when the item was saved.
  onSave: (text: string) => Promise<string | null>;
  onCancel: () => void;
};

export default function EditItemForm({ initialText, onSave, onCancel }: Props) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setError((await onSave(text)) ?? "");
  }

  return (
    <form onSubmit={submit}>
      <input required value={text} onChange={(e) => setText(e.target.value)} aria-label="פריט" />
      <div className="actions">
        <button type="submit">שמירה</button>
        <button type="button" className="secondary" onClick={onCancel}>
          ביטול
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
