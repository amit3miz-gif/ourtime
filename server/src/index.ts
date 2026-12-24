import { createApp } from "./app.js";
import { createMemoryRecipeStore } from "./recipes.js";

const port = Number(process.env.PORT ?? 3001);

createApp(createMemoryRecipeStore()).listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
