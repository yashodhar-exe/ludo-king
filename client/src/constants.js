export const BOARD_SIZE = 576; // 608 outer - 32 border
export const CELLS = 15;
export const CELL_SIZE = BOARD_SIZE / CELLS;

export const track = [];
for(let x=0; x<=5; x++) track.push({x, y:6}); // 0-5
for(let y=5; y>=0; y--) track.push({x:6, y}); // 6-11
track.push({x:7, y:0}); // 12
for(let y=0; y<=5; y++) track.push({x:8, y}); // 13-18
for(let x=9; x<=14; x++) track.push({x, y:6}); // 19-24
track.push({x:14, y:7}); // 25
for(let x=14; x>=9; x--) track.push({x, y:8}); // 26-31
for(let y=9; y<=14; y++) track.push({x:8, y}); // 32-37
track.push({x:7, y:14}); // 38
for(let y=14; y>=9; y--) track.push({x:6, y}); // 39-44
for(let x=5; x>=0; x--) track.push({x, y:8}); // 45-50
track.push({x:0, y:7}); // 51

export const safeZones = [1, 9, 14, 22, 27, 35, 40, 48];
export const colors = ['red', 'green', 'blue', 'yellow'];

export const startIndices = {
    'red': 1,
    'green': 14,
    'yellow': 27,
    'blue': 40
};

export const homePathEntries = {
    'red': 51,
    'green': 12,
    'yellow': 25,
    'blue': 38
};

export const homePaths = {
    'red': [{x:1, y:7}, {x:2, y:7}, {x:3, y:7}, {x:4, y:7}, {x:5, y:7}],
    'green': [{x:7, y:1}, {x:7, y:2}, {x:7, y:3}, {x:7, y:4}, {x:7, y:5}],
    'yellow': [{x:13, y:7}, {x:12, y:7}, {x:11, y:7}, {x:10, y:7}, {x:9, y:7}],
    'blue': [{x:7, y:13}, {x:7, y:12}, {x:7, y:11}, {x:7, y:10}, {x:7, y:9}]
};

export const homeCenters = {
    'red': {x: 6, y: 7},
    'green': {x: 7, y: 6},
    'yellow': {x: 8, y: 7},
    'blue': {x: 7, y: 8}
};

export const basePositions = {
    'red': [{x: 1.67125, y: 1.67125}, {x: 3.32875, y: 1.67125}, {x: 1.67125, y: 3.32875}, {x: 3.32875, y: 3.32875}],
    'green': [{x: 10.67125, y: 1.67125}, {x: 12.32875, y: 1.67125}, {x: 10.67125, y: 3.32875}, {x: 12.32875, y: 3.32875}],
    'yellow': [{x: 10.67125, y: 10.67125}, {x: 12.32875, y: 10.67125}, {x: 10.67125, y: 12.32875}, {x: 12.32875, y: 12.32875}],
    'blue': [{x: 1.67125, y: 10.67125}, {x: 3.32875, y: 10.67125}, {x: 1.67125, y: 12.32875}, {x: 3.32875, y: 12.32875}]
};

export const homePathStarts = {
    'red': 51,
    'green': 12,
    'yellow': 25,
    'blue': 38
};

export const canMove = (t, val) => {
    if (t.state === 'HOME') return false;
    if (t.state === 'BASE') return val === 6;
    if (t.state === 'HOME_PATH') return (t.pos + val) <= 5;
    
    let entryIdx = homePathStarts[t.color];
    let distanceToEntry = entryIdx >= t.pos ? entryIdx - t.pos : (52 - t.pos) + entryIdx;
    
    if (val <= distanceToEntry) return true;
    if (val > distanceToEntry) {
        let homePathSteps = val - distanceToEntry - 1;
        return homePathSteps <= 5;
    }
    return false;
};
