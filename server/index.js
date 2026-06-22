const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const LudoGame = require('./gameLogic');

const app = express();
app.use(cors());

// Serve Vite frontend in production
app.use(express.static(path.join(__dirname, '../client/dist')));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

const rooms = {};

function checkEndRoom(roomId) {
    let room = rooms[roomId];
    if (!room || !room.gameStarted || !room.game) return;
    
    let connectedPlayers = room.players.filter(p => p.connected).length;
    let playingCount = room.game.state.playersConfig.length - room.game.state.finished.length;
    
    if (playingCount <= 1 || connectedPlayers <= 1) {
        io.to(roomId).emit('room_ended', 'Game over! Not enough players remaining.');
        io.in(roomId).socketsLeave(roomId);
        delete rooms[roomId];
        console.log(`Room ${roomId} ended. playingCount: ${playingCount}, connectedPlayers: ${connectedPlayers}`);
    }
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('create_room', ({ playerId, playerName }) => {
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    rooms[roomId] = {
      players: [{ id: socket.id, playerId, name: playerName, color: 'red', connected: true, isHost: true }],
      game: new LudoGame()
    };
    socket.join(roomId);
    socket.emit('room_created', roomId);
    socket.emit('assigned_color', 'red');
    socket.emit('is_host', true);
    console.log(`Room created: ${roomId} by ${socket.id} (Player: ${playerId})`);
  });

  socket.on('join_room', ({ roomId, playerId, playerName }) => {
    roomId = roomId.toUpperCase();
    if (rooms[roomId] && !rooms[roomId].gameStarted && rooms[roomId].players.length < 4) {
      // Check if already in room
      const existing = rooms[roomId].players.find(p => p.playerId === playerId);
      if (existing) {
        existing.id = socket.id;
        existing.name = playerName;
        existing.connected = true;
        socket.join(roomId);
        socket.emit('assigned_color', existing.color);
        socket.emit('is_host', existing.isHost || false);
        io.to(roomId).emit('player_joined', rooms[roomId].players.length);
        return;
      }
      
      const colors = ['red', 'green', 'blue', 'yellow'];
      const myColor = colors[rooms[roomId].players.length];
      rooms[roomId].players.push({ id: socket.id, playerId, name: playerName, color: myColor, connected: true, isHost: false });
      socket.join(roomId);
      io.to(roomId).emit('player_joined', rooms[roomId].players.length);
      socket.emit('assigned_color', myColor);
      socket.emit('is_host', false);
      console.log(`User ${socket.id} joined room ${roomId} as ${myColor}`);
    } else {
      socket.emit('error', 'Room not found or full');
    }
  });

  socket.on('rejoin_room', ({ roomId, playerId, playerName }) => {
    roomId = roomId ? roomId.toUpperCase() : null;
    if (roomId && rooms[roomId]) {
      const player = rooms[roomId].players.find(p => p.playerId === playerId);
      if (player) {
        player.id = socket.id;
        if (playerName) player.name = playerName;
        player.connected = true;
        socket.join(roomId);
        socket.emit('assigned_color', player.color);
        socket.emit('is_host', player.isHost || false);
        
        if (rooms[roomId].gameStarted) {
          const gamePayload = {
            state: rooms[roomId].game.getState().state,
            tokens: rooms[roomId].game.getState().tokens,
            roomPlayers: rooms[roomId].players
          };
          socket.emit('rejoined', gamePayload);
        } else {
          socket.emit('room_created', roomId);
          io.to(roomId).emit('player_joined', rooms[roomId].players.length);
        }
        console.log(`User ${socket.id} rejoined room ${roomId} as ${player.color}`);
      }
    }
  });

  socket.on('start_game', (roomId) => {
    if (rooms[roomId] && rooms[roomId].players.length >= 2) {
      rooms[roomId].gameStarted = true;
      const playersCount = rooms[roomId].players.length;
      let activeColors = [];
      const allColors = ['red', 'green', 'blue', 'yellow'];

      if (playersCount === 2) {
        if (Math.random() > 0.5) {
          activeColors = ['red', 'yellow'];
        } else {
          activeColors = ['blue', 'green'];
        }
      } else if (playersCount === 3) {
        activeColors = allColors.sort(() => 0.5 - Math.random()).slice(0, 3);
      } else {
        activeColors = [...allColors];
      }

      rooms[roomId].players.forEach((p, index) => {
        p.color = activeColors[index];
        io.to(p.id).emit('assigned_color', p.color);
      });

      rooms[roomId].game = new LudoGame(activeColors);
      const gamePayload = {
        state: rooms[roomId].game.getState().state,
        tokens: rooms[roomId].game.getState().tokens,
        roomPlayers: rooms[roomId].players
      };
      io.to(roomId).emit('game_started', gamePayload);
      console.log(`Game started in room ${roomId} with colors: ${activeColors}`);
    }
  });

  socket.on('restart_game', (roomId) => {
    if (rooms[roomId]) {
      const player = rooms[roomId].players.find(p => p.id === socket.id);
      if (player && player.isHost) {
        const activeColors = rooms[roomId].players.map(p => p.color);
        rooms[roomId].game = new LudoGame(activeColors);
        const gamePayload = {
          state: rooms[roomId].game.getState().state,
          tokens: rooms[roomId].game.getState().tokens,
          roomPlayers: rooms[roomId].players
        };
        io.to(roomId).emit('game_restarted', gamePayload);
        console.log(`Game restarted in room ${roomId}`);
      }
    }
  });

  socket.on('roll_dice', (roomId) => {
    if (rooms[roomId]) {
      const game = rooms[roomId].game;
      // ensure it's their turn
      let currentPlayerColor = game.state.playersConfig[game.state.turnIndex];
      let player = rooms[roomId].players.find(p => p.id === socket.id);
      if (!player || player.color !== currentPlayerColor) return;

      const result = game.rollDice();
      if (result) {
         io.to(roomId).emit('dice_rolled', result);
      }
    }
  });

  socket.on('move_token', ({ roomId, tokenId }) => {
    if (rooms[roomId]) {
      const game = rooms[roomId].game;
      // ensure it's their turn
      let currentPlayerColor = game.state.playersConfig[game.state.turnIndex];
      let player = rooms[roomId].players.find(p => p.id === socket.id);
      if (!player || player.color !== currentPlayerColor) return;

      const result = game.moveToken(tokenId);
      if (result) {
         io.to(roomId).emit('token_moved', result);
         checkEndRoom(roomId);
      }
    }
  });

  socket.on('leave_room', (roomId) => {
    if (rooms[roomId]) {
      let room = rooms[roomId];
      let playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== -1) {
        let player = room.players[playerIndex];
        let color = player.color;
        
        // Remove from players array
        room.players.splice(playerIndex, 1);
        
        if (room.players.length === 0) {
            delete rooms[roomId];
            console.log(`Room ${roomId} deleted because all players left.`);
            return;
        }

        // If the host left, assign a new host
        if (player.isHost && room.players.length > 0) {
            room.players[0].isHost = true;
            io.to(room.players[0].id).emit('is_host', true);
        }

        if (room.gameStarted && room.game) {
            room.game.removePlayer(color);
            
            const gamePayload = {
              state: room.game.getState().state,
              tokens: room.game.getState().tokens,
              roomPlayers: room.players
            };
            io.to(roomId).emit('state_update', gamePayload);
        }
        
        io.to(roomId).emit('player_left', { color, count: room.players.length });
        socket.leave(roomId);
        checkEndRoom(roomId);
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    for (const roomId in rooms) {
      let room = rooms[roomId];
      let playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== -1) {
        let disconnectedColor = room.players[playerIndex].color;
        room.players[playerIndex].connected = false;
        
        if (!room.gameStarted) {
            console.log(`Player ${disconnectedColor} disconnected from lobby in room ${roomId}.`);
        } else {
            console.log(`Player ${disconnectedColor} disconnected from active game in room ${roomId}.`);
        }
        
        // Delete room if no one is connected
        if (!room.players.some(p => p.connected)) {
          delete rooms[roomId];
          console.log(`Room ${roomId} deleted because all players disconnected.`);
        } else {
          checkEndRoom(roomId);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
