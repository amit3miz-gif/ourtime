# OurTime

A web app for two people sharing a home: a shared weekly schedule synced with Google Calendar, recipes, a weekly meal plan, a shopping list that AI builds from the chosen meals, and later expenses and savings.

Built with React, Node.js and TypeScript, step by step with AI coding tools, with tests along the way.

## Run it

```bash
npm install            # once, installs both parts
cp -n server/.env.example server/.env   # once, then set MONGODB_URI in server/.env
npm test               # runs the server tests
npm run dev:server     # terminal 1: API on http://localhost:3001
npm run dev:client     # terminal 2: the site on http://localhost:5173
```

## Status

- [ ] Session 1: add and list recipes (React + Express API, with tests)
- [ ] Session 2: save recipes in MongoDB
- [ ] Session 3: pick meals for the week
- [ ] Session 4: AI shopping list from the chosen meals
