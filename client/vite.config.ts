import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Requests to /api go to the server on port 3001, so the browser sees one address.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:3001" },
  },
});
