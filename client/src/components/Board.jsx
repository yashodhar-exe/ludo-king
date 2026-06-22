import React, { useState, useLayoutEffect } from 'react';
import { track, safeZones, colors, startIndices, homePathEntries, homeCenters, basePositions, homePaths, CELL_SIZE, canMove } from '../constants';

function Board({ tokens, onTokenClick, myColor, serverState }) {
  const [baseCoords, setBaseCoords] = useState({});

  useLayoutEffect(() => {
    const measure = () => {
      const container = document.getElementById('tokens-container');
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      if (containerRect.width === 0) return;
      
      const newCoords = {};
      let measured = false;

      colors.forEach(color => {
        newCoords[color] = [];
        for (let i = 0; i < 4; i++) {
          const slot = document.getElementById(`base-slot-${color}-${i}`);
          if (slot) {
            const slotRect = slot.getBoundingClientRect();
            if (slotRect.width > 0) {
              newCoords[color][i] = {
                xPx: slotRect.left - containerRect.left + slotRect.width / 2,
                yPx: slotRect.top - containerRect.top + slotRect.height / 2
              };
              measured = true;
            }
          }
        }
      });
      if (measured) setBaseCoords(newCoords);
    };

    measure();
    window.addEventListener('resize', measure);
    
    let observer;
    const boardEl = document.getElementById('board');
    if (boardEl && window.ResizeObserver) {
      observer = new ResizeObserver(() => measure());
      observer.observe(boardEl);
    }
    
    // Also setup a small timeout just in case it's a font-loading shift that doesn't resize the container
    const timer1 = setTimeout(measure, 100);
    const timer2 = setTimeout(measure, 500);

    return () => {
      window.removeEventListener('resize', measure);
      if (observer) observer.disconnect();
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  const renderBases = () => {
    return colors.map((color) => {
      let x = (color === 'green' || color === 'yellow') ? 9 : 0;
      let y = (color === 'blue' || color === 'yellow') ? 9 : 0;
      return (
        <div key={`base-${color}`} className={`cell base base-${color}`} style={{ gridColumn: `${x + 1} / span 6`, gridRow: `${y + 1} / span 6` }}>
          <div className="base-inner">
            {[0, 1, 2, 3].map(i => (
              <div key={i} id={`base-slot-${color}-${i}`} className={`base-slot p-${color}`}></div>
            ))}
          </div>
        </div>
      );
    });
  };

  const renderHomeCenter = () => {
    return (
      <div className="cell home-center" style={{ gridColumn: '7 / span 3', gridRow: '7 / span 3' }}>
        <div className="home-center-wrap">
          {colors.map(color => (
            <div key={`hc-${color}`} className={`home-center-${color}`}></div>
          ))}
        </div>
      </div>
    );
  };

  const renderTrackCells = () => {
    return track.map((pos, i) => {
      const isSafe = safeZones.includes(i);
      const isStart = Object.values(startIndices).includes(i);
      let content = null;
      let extraClasses = '';

      if (isSafe && !isStart) {
        extraClasses += ' safe-zone';
        let starColor = '';
        if (i === 1 || i === 47) starColor = 'text-red';
        if (i === 8 || i === 14) starColor = 'text-green';
        if (i === 21 || i === 27) starColor = 'text-yellow';
        if (i === 34 || i === 40) starColor = 'text-blue';
        content = <span className={`material-symbols-outlined star-icon ${starColor}`}>star</span>;
      }

      if (i === startIndices['red']) { extraClasses += ' start-red'; content = <span className="material-symbols-outlined arrow-icon">arrow_forward</span>; }
      if (i === startIndices['green']) { extraClasses += ' start-green'; content = <span className="material-symbols-outlined arrow-icon">arrow_downward</span>; }
      if (i === startIndices['yellow']) { extraClasses += ' start-yellow'; content = <span className="material-symbols-outlined arrow-icon">arrow_back</span>; }
      if (i === startIndices['blue']) { extraClasses += ' start-blue'; content = <span className="material-symbols-outlined arrow-icon">arrow_upward</span>; }

      if (i === homePathEntries['red']) content = <span className="material-symbols-outlined arrow-icon text-red">arrow_forward</span>;
      if (i === homePathEntries['green']) content = <span className="material-symbols-outlined arrow-icon text-green">arrow_downward</span>;
      if (i === homePathEntries['yellow']) content = <span className="material-symbols-outlined arrow-icon text-yellow">arrow_back</span>;
      if (i === homePathEntries['blue']) content = <span className="material-symbols-outlined arrow-icon text-blue">arrow_upward</span>;

      return (
        <div key={`track-${i}`} className={`cell${extraClasses}`} style={{ gridColumn: pos.x + 1, gridRow: pos.y + 1 }}>
          {content}
        </div>
      );
    });
  };

  const renderHomePaths = () => {
    return colors.map(color => {
      return homePaths[color].map((pos, i) => (
        <div key={`hp-${color}-${i}`} className={`cell home-${color}`} style={{ gridColumn: pos.x + 1, gridRow: pos.y + 1 }}></div>
      ));
    });
  };

  const renderTokens = () => {
    if (!serverState) return null;
    const { diceRolled, diceValue, playersConfig, turnIndex } = serverState;

    return tokens.map((t) => {
      let leftVal, topVal;
      
      if (t.state === 'BASE') {
        if (baseCoords[t.color] && baseCoords[t.color][t.idx]) {
          leftVal = `${baseCoords[t.color][t.idx].xPx}px`;
          topVal = `${baseCoords[t.color][t.idx].yPx}px`;
        } else {
          const p = basePositions[t.color][t.idx];
          leftVal = `calc(${p.x + 0.5} * ${CELL_SIZE}px)`;
          topVal = `calc(${p.y + 0.5} * ${CELL_SIZE}px)`;
        }
      } else {
        let x, y;
        if (t.state === 'TRACK') {
          const p = track[t.pos];
          x = p.x; y = p.y;
        } else if (t.state === 'HOME_PATH') {
          const p = homePaths[t.color][t.pos];
          x = p.x; y = p.y;
        } else if (t.state === 'HOME') {
          const p = homeCenters[t.color];
          x = p.x; y = p.y;
        }

        let offsetX = 0;
        let offsetY = 0;
        if (t.state === 'TRACK' || t.state === 'HOME_PATH') {
          const others = tokens.filter(o => o.state === t.state && o.pos === t.pos);
          const overlapCount = others.length;
          const myIndex = others.findIndex(o => o.id === t.id);

          if (overlapCount > 1) {
            const offsets = [
              {x: -0.2, y: -0.2},
              {x: 0.2, y: -0.2},
              {x: -0.2, y: 0.2},
              {x: 0.2, y: 0.2}
            ];
            const offset = offsets[myIndex % 4];
            offsetX = offset.x;
            offsetY = offset.y;
          }
        }
        
        leftVal = `calc(${x + 0.5 + offsetX} * ${CELL_SIZE}px)`;
        topVal = `calc(${y + 0.5 + offsetY} * ${CELL_SIZE}px)`;
      }

      const isMovable = diceRolled && playersConfig[turnIndex] === t.color && t.color === myColor && canMove(t, diceValue);

      return (
        <div 
          key={t.id}
          id={t.id}
          className={`token t-${t.color} ${isMovable ? 'movable' : ''} ${t.isKilledAnim ? 'fast-animate' : ''}`}
          style={{ 
            left: leftVal, 
            top: topVal 
          }}
          onClick={() => isMovable && onTokenClick(t.id)}
        ></div>
      );
    });
  };

  return (
    <div id="board" className="ludo-board">
      {renderBases()}
      {renderHomeCenter()}
      {renderTrackCells()}
      {renderHomePaths()}
      <div id="tokens-container">
        {renderTokens()}
      </div>
    </div>
  );
}

export default Board;
