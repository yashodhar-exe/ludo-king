# Ludo King - Multiplayer Ludo Game

A full-stack, real-time multiplayer Ludo game built with React, Vite, Node.js, and Socket.io. Play with your friends online in private rooms!

## Features
- **Real-time Multiplayer**: Powered by Socket.io for instantaneous moves.
- **Custom Rooms**: Create a 6-digit room code and share it with friends to play privately.
- **Player Customization**: Choose your own name before joining the game.
- **Smooth Animations**: Token movements are fully animated along the path.
- **Ludo Logic**: Enforces proper Ludo rules, token unlocking, capturing, and safe zones.

## Project Structure
- **`/client`**: The React/Vite frontend. Contains the game board, UI components, and socket client logic.
- **`/server`**: The Node.js/Express backend. Contains the Socket.io server and the authoritative `LudoGame` logic.

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation
From the root directory, install the dependencies for both the root workspace, client, and server:
```bash
npm install
cd client && npm install
cd ../server && npm install
cd ..
```

### Running the App Locally
You can start both the frontend and backend development servers simultaneously using the `concurrently` script defined in the root `package.json`:
```bash
npm run dev
```

- The React client will be available at `http://localhost:5173`.
- The Node.js server will run on `http://localhost:3000`.

## Deployment
If you intend to host the game online:
1. Ensure the `client/src/App.jsx` socket connection URL is pointing to your hosted server's URL instead of `localhost`.
2. Deploy the `server` directory to a Node.js hosting platform (like Render or Railway).
3. Deploy the `client` directory to a static site hosting platform (like Vercel or Netlify).
