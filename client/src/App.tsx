import { useState } from "react";

import RecipesPage from "./RecipesPage";
import SchedulePage from "./schedule/SchedulePage";
import ShoppingPage from "./shopping/ShoppingPage";

const TABS = [
  { id: "schedule", label: "לו״ז", title: "הלו״ז שלנו", Page: SchedulePage },
  { id: "recipes", label: "מתכונים", title: "המתכונים שלנו", Page: RecipesPage },
  { id: "shopping", label: "קניות", title: "הקניות שלנו", Page: ShoppingPage },
] as const;

export default function App() {
  const [active, setActive] = useState<(typeof TABS)[number]>(TABS[0]);

  return (
    <main>
      <nav className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={tab === active ? "page" : undefined}
            onClick={() => setActive(tab)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <h1>{active.title}</h1>

      {/* Pages stay mounted, so a tab change keeps the week that is shown. Shopping is the
          exception: it loads again on every visit, to show new recipes and items. */}
      {TABS.map(({ id, Page }) => (
        <div key={id} hidden={id !== active.id}>
          {(id !== "shopping" || id === active.id) && <Page />}
        </div>
      ))}
    </main>
  );
}
