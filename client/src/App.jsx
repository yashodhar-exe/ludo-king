import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import Lobby from './components/Lobby.jsx';
import Game from './components/Game.jsx';
import { homePathStarts, startIndices } from './constants';

const SERVER_URL = import.meta.env.DEV ? 'http://localhost:3000' : 'https://ludo-king-cdc4.onrender.com';
const socket = io(SERVER_URL, {
  transports: ['websocket', 'polling']
});

function App() {
  const [playerId, setPlayerId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [playersInfo, setPlayersInfo] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [inGame, setInGame] = useState(false);
  const [serverState, setServerState] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [playerCount, setPlayerCount] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [myColor, setMyColor] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [isDiceRolling, setIsDiceRolling] = useState(false);
  const tokensRef = useRef([]);

  useEffect(() => {
    tokensRef.current = tokens;
  }, [tokens]);

  useEffect(() => {
    let pid = localStorage.getItem('playerId');
    if (!pid) {
      pid = Math.random().toString(36).substring(2, 15);
      localStorage.setItem('playerId', pid);
    }
    setPlayerId(pid);

    let pName = localStorage.getItem('playerName') || '';
    setPlayerName(pName);

    socket.on('connect', () => {
      const savedRoom = localStorage.getItem('currentRoom');
      if (savedRoom) {
        socket.emit('rejoin_room', { roomId: savedRoom, playerId: pid, playerName: pName });
      }
    });

    socket.on('room_created', (roomId) => {
      setCurrentRoom(roomId);
      localStorage.setItem('currentRoom', roomId);
    });

    socket.on('player_joined', (count) => {
      setPlayerCount(count);
    });

    socket.on('assigned_color', (color) => {
      setMyColor(color);
    });

    socket.on('is_host', (hostFlag) => {
      setIsHost(hostFlag);
    });

    socket.on('error', (msg) => {
      setErrorMsg(msg);
      setCurrentRoom(null);
      localStorage.removeItem('currentRoom');
    });

    socket.on('game_started', (data) => {
      if (data.roomPlayers) {
        const me = data.roomPlayers.find(p => p.playerId === pid);
        if (me) setMyColor(me.color);
        setPlayersInfo(data.roomPlayers);
      }
      setInGame(true);
      setServerState(data.state);
      setTokens(data.tokens);
    });

    socket.on('rejoined', (data) => {
      if (data.roomPlayers) {
        const me = data.roomPlayers.find(p => p.playerId === pid);
        if (me) setMyColor(me.color);
        setPlayersInfo(data.roomPlayers);
      }
      setCurrentRoom(localStorage.getItem('currentRoom'));
      setInGame(true);
      setServerState(data.state);
      setTokens(data.tokens);
    });

    socket.on('game_restarted', (data) => {
      if (data.roomPlayers) {
        const me = data.roomPlayers.find(p => p.playerId === pid);
        if (me) setMyColor(me.color);
        setPlayersInfo(data.roomPlayers);
      }
      setServerState(data.state);
      setTokens(data.tokens);
    });

    socket.on('state_update', (data) => {
      if (data.roomPlayers) setPlayersInfo(data.roomPlayers);
      setServerState(data.state);
      setTokens(data.tokens);
    });

    socket.on('dice_rolled', (res) => {
      setIsDiceRolling(true);
      setTimeout(() => {
        setIsDiceRolling(false);
        setServerState(prev => ({ ...prev, diceValue: res.val, diceRolled: true, noMoves: res.skip }));
        
        if (res.skip) {
          setTimeout(() => {
            setServerState(res.finalState.state);
            setTokens(res.finalState.tokens);
          }, 1000);
        } else {
          setServerState(res.finalState.state);
          setTokens(res.finalState.tokens);
        }
      }, 500);
    });

    socket.on('token_moved', (res) => {
      const { tokenId, steps, killedTokens, finalState } = res;
      const t = tokensRef.current.find(tk => tk.id === tokenId);
      
      if (t && t.state === 'BASE') {
        setServerState(finalState.state);
        setTokens(finalState.tokens);
      } else {
        let stepsLeft = steps;
        let interval = setInterval(() => {
          setTokens(prevTokens => {
            const newTokens = [...prevTokens];
            const tIndex = newTokens.findIndex(x => x.id === tokenId);
            if (tIndex === -1) return prevTokens;
            
            const tk = { ...newTokens[tIndex] };
            if (tk.state === 'TRACK') {
                if (tk.pos === homePathStarts[tk.color]) {
                    tk.state = 'HOME_PATH';
                    tk.pos = 0;
                } else {
                    tk.pos = (tk.pos + 1) % 52;
                }
            } else if (tk.state === 'HOME_PATH') {
                tk.pos++;
                if (tk.pos === 5) {
                    tk.state = 'HOME';
                }
            }
            
            newTokens[tIndex] = tk;
            return newTokens;
          });
          
          stepsLeft--;
          if (stepsLeft === 0) {
            clearInterval(interval);
            if (killedTokens && killedTokens.length > 0) {
              let killedInterval = setInterval(() => {
                setTokens(prevTokens => {
                  let allAtBase = true;
                  const newTokens = [...prevTokens];
                  killedTokens.forEach(kId => {
                    const idx = newTokens.findIndex(x => x.id === kId);
                    if (idx !== -1) {
                      const tk = { ...newTokens[idx] };
                      tk.isKilledAnim = true;
                      if (tk.state === 'TRACK') {
                        if (tk.pos !== startIndices[tk.color]) {
                          tk.pos = (tk.pos - 1 + 52) % 52;
                          allAtBase = false;
                        } else {
                          tk.state = 'BASE';
                        }
                      }
                      newTokens[idx] = tk;
                    }
                  });
                  if (allAtBase) {
                    clearInterval(killedInterval);
                    setServerState(finalState.state);
                    setTokens(finalState.tokens);
                  }
                  return newTokens;
                });
              }, 50);
            } else {
              setServerState(finalState.state);
              setTokens(finalState.tokens);
            }
          }
        }, 300);
      }
    });

    socket.on('player_left', ({ count }) => {
      setPlayerCount(count);
    });

    socket.on('error', (msg) => {
      setErrorMsg(msg);
      localStorage.removeItem('currentRoom');
    });

    socket.on('room_ended', (msg) => {
      setErrorMsg(msg);
      localStorage.removeItem('currentRoom');
      setCurrentRoom(null);
      setInGame(false);
      setServerState(null);
      setTokens([]);
      setIsHost(false);
    });

    return () => {
      socket.off('connect');
      socket.off('room_created');
      socket.off('player_joined');
      socket.off('assigned_color');
      socket.off('is_host');
      socket.off('game_started');
      socket.off('rejoined');
      socket.off('game_restarted');
      socket.off('state_update');
      socket.off('dice_rolled');
      socket.off('token_moved');
      socket.off('player_left');
      socket.off('error');
      socket.off('room_ended');
    };
  }, []);

  const handleCreateRoom = () => {
    setErrorMsg('');
    socket.emit('create_room', { playerId, playerName });
  };

  const handleJoinRoom = (code) => {
    setErrorMsg('');
    const validCodeRegex = /^[A-Z0-9]{6}$/i;
    if (!validCodeRegex.test(code)) {
      setErrorMsg('Please enter a valid 6-character room code.');
      return;
    }
    socket.emit('join_room', { roomId: code, playerId, playerName });
    setCurrentRoom(code.toUpperCase());
    localStorage.setItem('currentRoom', code.toUpperCase());
  };

  const handleStartGame = () => {
    socket.emit('start_game', currentRoom);
  };

  const handleExitRoom = () => {
    if (currentRoom) {
      socket.emit('leave_room', currentRoom);
    }
    localStorage.removeItem('currentRoom');
    setCurrentRoom(null);
    setInGame(false);
    setServerState(null);
    setTokens([]);
    setIsHost(false);
  };

  const rollDice = () => {
    socket.emit('roll_dice', currentRoom);
  };

  const moveToken = (tokenId) => {
    socket.emit('move_token', { roomId: currentRoom, tokenId });
  };

  const restartGame = () => {
    if (isHost) {
      socket.emit('restart_game', currentRoom);
    }
  };

  return (
    <>
      {!inGame ? (
        <Lobby 
          currentRoom={currentRoom}
          playerCount={playerCount}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onStartGame={handleStartGame}
          onExitRoom={handleExitRoom}
          errorMsg={errorMsg}
          isHost={isHost}
          playerName={playerName}
          setPlayerName={(name) => {
            setPlayerName(name);
            localStorage.setItem('playerName', name);
          }}
        />
      ) : (
        <Game 
          serverState={serverState}
          tokens={tokens}
          myColor={myColor}
          playersInfo={playersInfo}
          rollDice={rollDice}
          moveToken={moveToken}
          isHost={isHost}
          restartGame={restartGame}
          isDiceRolling={isDiceRolling}
          exitRoom={handleExitRoom}
        />
      )}
    </>
  );
}

export default App;
