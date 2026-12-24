import mongoose from "mongoose";

import { createApp } from "./app.js";
import { createMongoScheduleStore } from "./mongoScheduleStore.js";
import { createMongoRecipeStore } from "./mongoStore.js";

const port = Number(process.env.PORT ?? 3001);
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("MONGODB_URI is missing. Copy server/.env.example to server/.env and set it there.");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
} catch (error) {
  console.error("Could not connect to MongoDB:", error instanceof Error ? error.message : error);
  process.exit(1);
}

createApp({ recipes: createMongoRecipeStore(), schedule: createMongoScheduleStore() }).listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
