# Cardex — Pokémon Card Tracker

Cardex is a React web app for Pokémon Trading Card Game collectors. Search cards, save favorites to your collection, view estimated value, and log trades with friends—all using browser storage for a fast, lightweight experience.

## Features

- Search Pokémon cards using the Pokémon TCG API
- Add cards to a collection
- View estimated collection value
- Log trades with friend name, cards given, cards received, and date
- Persist data in browser localStorage
- Build-ready for static hosting or deployment

## Notes

- Search results are fetched from `https://api.pokemontcg.io/v2/cards`
- Collection and trade history are stored locally in the browser
- Search requires at least 2 characters to begin querying

## Available Scripts

- `npm start` — start the development server
- `npm run build` — create a production build
- `npm test` — run the test suite
- `npm run eject` — eject the Create React App configuration
