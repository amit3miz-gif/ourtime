# OurTime

A web app for two people sharing a home. The interface is in Hebrew (right to left).

Built with React, Express, MongoDB and TypeScript, step by step with AI coding tools.

## What it does now

- **Weekly schedule:** a Sunday to Saturday board of events and tasks, each assigned to one person or both. Items can repeat daily or weekly, and a repeating task is marked as done separately for each day.
- **Recipes:** add, edit and delete recipes with ingredients, an optional prep time and categories. Recipes can be filtered by category or shown grouped by it.
- **Shopping list:** check the recipes you plan to cook this week and their ingredients are added to one shared list, next to items added by hand. Items with the same name are shown as one row with the amounts added up, and bought items move to the bottom.
- **Storage:** everything is saved in MongoDB.

There are no user accounts yet, so run it only on a network you trust.

## Run it

You need Node.js 22.12 or newer (22 or 24 LTS) and a MongoDB database, local or hosted.

```bash
npm install                              # once
cp -n server/.env.example server/.env    # once, then set MONGODB_URI in server/.env
npm run dev:server                       # terminal 1: API on http://localhost:3001
npm run dev:client                       # terminal 2: the site on http://localhost:5173
```

Run the server and client tests with `npm test`. The server tests use in-memory storage, so they don't need MongoDB.

## Sessions

- [x] 1: Recipes
- [x] 2: MongoDB, with edit and delete
- [x] 3: Weekly schedule
- [x] 4: Weekly cooking and shopping list
- [ ] 5: AI that merges and sorts the shopping list
- [ ] 6: Users and a shared home
- [ ] 7: Google Calendar sync
- [ ] 8: Docker and GitHub Actions
- [ ] 9: Deploy
