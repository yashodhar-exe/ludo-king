import React, { useState } from 'react';

function Lobby({ currentRoom, playerCount, onCreateRoom, onJoinRoom, onStartGame, onExitRoom, errorMsg, isHost, playerName, setPlayerName }) {
  const [roomCode, setRoomCode] = useState('');

  const handleJoin = () => {
    const code = roomCode.trim().toUpperCase();
    if (code) {
      onJoinRoom(code);
    }
  };

  return (
    <div className="lobby-screen">
      <div className="lobby-header">
        <h1>LUDO KING</h1>
        <p>Play with friends online!</p>
      </div>

      {!currentRoom ? (
        <div className="lobby-card">
          <div className="input-group" style={{ marginBottom: '24px' }}>
            <label htmlFor="player-name-input">Your Name</label>
            <input
              type="text"
              id="player-name-input"
              placeholder="ENTER YOUR NAME"
              autoComplete="off"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={15}
            />
          </div>
          <button onClick={onCreateRoom} className="primary-btn brown-btn">CREATE ROOM</button>
          <div className="divider"><span>OR</span></div>
          <div className="input-group">
            <label htmlFor="room-code-input">Room Code</label>
            <input
              type="text"
              id="room-code-input"
              placeholder="ENTER 6-DIGIT CODE"
              autoComplete="off"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
            />
          </div>
          <button onClick={handleJoin} className="secondary-btn outline-btn">JOIN ROOM</button>
          {errorMsg && <p className="error-msg">{errorMsg}</p>}
        </div>
      ) : (
        <div className="lobby-card" style={{ textAlign: 'center' }}>
          <p style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: '8px', fontSize: '14px', textTransform: 'uppercase' }}>
            {isHost ? 'Room Created' : 'Joined Room'}
          </p>
          {isHost && <p style={{ fontSize: '14px', color: 'var(--primary)' }}>Your Room Code:</p>}
          <h2 style={{ fontSize: '40px', letterSpacing: '8px', color: 'var(--primary)', margin: '16px 0' }}>{currentRoom}</h2>
          <p style={{ fontSize: '14px', marginBottom: '24px', color: 'var(--primary)' }}>
            {isHost ? `Waiting for players (${playerCount}/4)` : `Waiting for host to start‎   (${playerCount}/4)`}
          </p>
          {isHost && (
            <button onClick={onStartGame} className="primary-btn brown-btn" style={{ marginBottom: '16px' }}>START GAME</button>
          )}
          <button onClick={onExitRoom} className="secondary-btn outline-btn">EXIT ROOM</button>
        </div>
      )}
    </div>
  );
}

export default Lobby;
