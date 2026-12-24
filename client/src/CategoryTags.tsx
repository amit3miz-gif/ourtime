// The categories of one recipe, as small chips that are not clickable.
export default function CategoryTags({ categories }: { categories: string[] }) {
  if (categories.length === 0) return null;
  return (
    <div className="chips">
      {categories.map((category) => (
        <span key={category} className="tag">
          {category}
        </span>
      ))}
    </div>
  );
}
