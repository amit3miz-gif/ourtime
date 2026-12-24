import { useState } from "react";

import RecipesPage from "./RecipesPage";
import SchedulePage from "./schedule/SchedulePage";

const TABS = [
  { id: "schedule", label: "לו״ז", title: "הלו״ז שלנו", Page: SchedulePage },
  { id: "recipes", label: "מתכונים", title: "המתכונים שלנו", Page: RecipesPage },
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

      {/* Both pages stay mounted, so a tab change keeps the week that is shown. */}
      {TABS.map(({ id, Page }) => (
        <div key={id} hidden={id !== active.id}>
          <Page />
        </div>
      ))}
    </main>
  );
}
