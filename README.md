# Cardex — Pokémon Card Tracker

Cardex is a React app for searching Pokémon Trading Card Game cards, building a collection, estimating collection value, and logging trades.

**Live demo:** https://pokemon-tracker-app-kohl.vercel.app

## Features

- Search cards through the Pokémon TCG API
- Review card images, sets, rarity, and available market prices
- Add and remove cards in a personal collection
- View card count and estimated collection value
- Log cards given and received in trades
- Persist collection and trade history in browser `localStorage`
- Installable web app manifest and standard app icons

## Tech stack

- React 19
- Create React App (`react-scripts`)
- JavaScript (JSX) and CSS
- Pokémon TCG API
- Browser local storage

## Run locally

```bash
npm install
npm start
```

Open the local URL printed by Create React App. Search starts after entering at least two characters.

## Verify and build

```bash
npm test -- --watchAll=false
npm run build
```

The production output is generated in `build/`.

## Project structure

```text
public/                    HTML shell, manifest, icons, and robots.txt
src/index.js               React entry point
src/App.js                 Application wrapper
src/pokemon-tracker_1.jsx  Cardex interface and application logic
src/App.test.js            Component smoke test
```

## Data and external services

Card searches use `https://api.pokemontcg.io/v2/cards`. Collection and trade records remain in the current browser; clearing browser storage removes them. No application backend is required.
