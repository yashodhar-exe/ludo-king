import React, { useState, useEffect } from 'react';

function Dice({ value, rolled, rolling }) {
  // If no value, default to 6
  const displayValue = value || 6;
  const rollingClass = rolling ? 'rolling' : '';

  return (
    <div id="dice-container" className={`dice dice-${displayValue} ${rollingClass}`}>
      <div className="dot dot-a"></div>
      <div className="dot dot-c"></div>
      <div className="dot dot-d"></div>
      <div className="dot dot-e"></div>
      <div className="dot dot-f"></div>
      <div className="dot dot-g"></div>
      <div className="dot dot-i"></div>
    </div>
  );
}

export default Dice;
