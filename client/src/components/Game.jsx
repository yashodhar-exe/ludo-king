import React, { useEffect } from 'react';
import Board from './Board.jsx';
import Dice from './Dice.jsx';

function Game({ serverState, tokens, myColor, playersInfo, rollDice, moveToken, isHost, restartGame, isDiceRolling, exitRoom }) {
  if (!serverState) return null;

  const { turnIndex, playersConfig, diceValue, diceRolled, kills } = serverState;
  const currentColor = playersConfig[turnIndex];
  const isMyTurn = currentColor === myColor;

  const getHomeCount = (color) => {
    return tokens.filter(t => t.color === color && t.state === 'HOME').length;
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.log(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const handleRestart = () => {
    // Left empty since it's replaced by restartGame prop now if we want
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleFullscreen();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (isMyTurn && !diceRolled) {
          rollDice();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMyTurn, diceRolled, rollDice]);

  return (
    <>
      {/* Floating Actions: Bottom Right */}
      <div className="floating-actions bottom-right">
        <button className="icon-btn float-btn" id="fullscreen-btn" onClick={handleFullscreen}>
          <span className="material-symbols-outlined">fullscreen</span>
        </button>
        {isHost && (
          <button className="icon-btn float-btn" id="restart-btn" onClick={restartGame}>
            <span className="material-symbols-outlined">refresh</span>
          </button>
        )}
        <button className="icon-btn float-btn" onClick={exitRoom}>
          <span className="material-symbols-outlined">logout</span>
        </button>
      </div>

      <main className="game-container">
        <div className="board-wrapper">
          {/* Player Cards */}
          {['red', 'green', 'blue', 'yellow'].map((color, index) => {
            if (!serverState.playersConfig.includes(color)) return null;
            const isCurrent = currentColor === color;
            const isMe = myColor === color;
            const position = { red: 'top-left', green: 'top-right', blue: 'bottom-left', yellow: 'bottom-right' }[color];

            const playerInfo = playersInfo?.find(p => p.color === color);
            const pName = playerInfo?.name || `Player ${serverState.playersConfig.indexOf(color) + 1}`;

            return (
              <div key={color} className={`player-card ${position} p-${color} ${isCurrent ? 'active' : ''}`}>
                <div className="player-name">{isMe ? "You" : pName}</div>
                <div className="player-status" id={`status-${color}`}>HOME: {getHomeCount(color)} KILLS: {kills?.[color] || 0}</div>
              </div>
            );
          })}

          <Board tokens={tokens} onTokenClick={moveToken} myColor={myColor} serverState={serverState} />
        </div>

        {/* Control Panel */}
        <div className="control-panel">
          <div className="turn-indicator">
            <span className="label">CURRENT TURN</span>
            <div className="current-player">
              <div id="turn-color-indicator" className={`color-dot p-${currentColor}`}></div>
              <span id="turn-text" className="player-name">
                {isMyTurn ? "Your Turn!" : (playersInfo?.find(p => p.color === currentColor)?.name || `Player ${turnIndex + 1}`)}
              </span>
            </div>
          </div>

          <div className="dice-area">
            <Dice value={diceValue} rolling={isDiceRolling} />
          </div>

          <div className="action-area">
            <button
              id="roll-btn"
              className="primary-btn"
              onClick={rollDice}
              disabled={!isMyTurn || diceRolled}
            >
              {!isMyTurn ? 'Wait for Turn' : (serverState.noMoves ? 'No moves!' : (diceRolled ? 'Waiting for move' : 'Roll Dice'))}
            </button>
          </div>
        </div>
      </main>
    </>
  );
}

export default Game;
