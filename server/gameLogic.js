const track = [];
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

const safeZones = [1, 9, 14, 22, 27, 35, 40, 48];
const colors = ['red', 'green', 'blue', 'yellow'];
const startIndices = {
    'red': 1,
    'green': 14,
    'yellow': 27,
    'blue': 40
};
const homePathStarts = {
    'red': 51,
    'green': 12,
    'yellow': 25,
    'blue': 38
};

class LudoGame {
    constructor(playersConfig = ['red', 'green', 'blue', 'yellow']) {
        this.state = {
            turnIndex: 0,
            diceValue: 6,
            diceRolled: false,
            extraTurn: false,
            playersConfig: playersConfig,
            finished: [],
            consecutiveSixes: 0,
            kills: { red: 0, green: 0, yellow: 0, blue: 0 }
        };
        this.tokens = [];
        playersConfig.forEach(color => {
            for(let i=0; i<4; i++) {
                this.tokens.push({
                    id: `${color}-${i}`,
                    color: color,
                    idx: i,
                    state: 'BASE',
                    pos: -1
                });
            }
        });
    }

    rollDice() {
        if (this.state.diceRolled) return null;
        let val = Math.floor(Math.random() * 6) + 1;
        this.state.diceValue = val;
        this.state.diceRolled = true;
        
        if (val === 6) {
            this.state.consecutiveSixes++;
            if (this.state.consecutiveSixes === 3) {
                // Third consecutive 6 forfeits the turn
                this.state.extraTurn = false;
                this.nextTurn();
                return { val, skip: true, finalState: this.getState() };
            } else {
                this.state.extraTurn = true;
            }
        } else {
            this.state.consecutiveSixes = 0;
        }
        
        // Check if any token can move
        let currentColor = this.state.playersConfig[this.state.turnIndex];
        let myTokens = this.tokens.filter(t => t.color === currentColor);
        let canMoveAny = false;
        myTokens.forEach(t => {
            if (this.canMove(t, val)) canMoveAny = true;
        });

        if (!canMoveAny) {
            this.state.extraTurn = false;
            this.nextTurn();
            return { val, skip: true, finalState: this.getState() };
        }

        return { val, skip: false };
    }

    canMove(t, val) {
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
    }

    moveToken(tokenId) {
        let t = this.tokens.find(tk => tk.id === tokenId);
        if (!t) return null;
        
        let currentColor = this.state.playersConfig[this.state.turnIndex];
        if (t.color !== currentColor) return null; // Not their turn
        
        let val = this.state.diceValue;
        if (!this.state.diceRolled || !val) return null;
        if (!this.canMove(t, val)) return null;

        // Execute Move
        if (t.state === 'BASE') {
            t.state = 'TRACK';
            t.pos = startIndices[t.color];
        } else {
            for(let i=0; i<val; i++) {
                if (t.state === 'TRACK') {
                    if (t.pos === homePathStarts[t.color]) {
                        t.state = 'HOME_PATH';
                        t.pos = 0;
                    } else {
                        t.pos = (t.pos + 1) % 52;
                    }
                } else if (t.state === 'HOME_PATH') {
                    t.pos++;
                    if (t.pos === 5) {
                        t.state = 'HOME';
                    }
                }
            }
        }

        let killedTokens = [];
        // Check captures
        if (t.state === 'TRACK' && !safeZones.includes(t.pos)) {
            let enemies = this.tokens.filter(o => o.state === 'TRACK' && o.pos === t.pos && o.color !== t.color);
            if (enemies.length > 0) {
                enemies.forEach(e => {
                    killedTokens.push(e.id);
                    e.state = 'BASE';
                    e.pos = -1;
                });
                this.state.extraTurn = true;
                this.state.kills[t.color] += enemies.length;
            }
        }

        if (t.state === 'HOME') {
            this.state.extraTurn = true;
        }

        // Check Win
        let homeCount = this.tokens.filter(tk => tk.color === t.color && tk.state === 'HOME').length;
        if (homeCount === 4) {
            if (!this.state.finished.includes(t.color)) {
                this.state.finished.push(t.color);
            }
        }

        this.nextTurn();
        return { tokenId, steps: val, killedTokens, finalState: this.getState() };
    }

    nextTurn() {
        if (!this.state.extraTurn) {
            let limit = this.state.playersConfig.length;
            if (limit === 0) return;
            do {
                this.state.turnIndex = (this.state.turnIndex + 1) % limit;
            } while (this.state.finished.includes(this.state.playersConfig[this.state.turnIndex]) && this.state.finished.length < limit - 1);
            this.state.consecutiveSixes = 0;
        }
        
        this.state.diceRolled = false;
        this.state.extraTurn = false;
    }

    removePlayer(color) {
        let idx = this.state.playersConfig.indexOf(color);
        if (idx !== -1) {
            let isCurrentTurn = (idx === this.state.turnIndex);
            
            if (idx < this.state.turnIndex) {
                this.state.turnIndex--;
            }
            
            this.state.playersConfig.splice(idx, 1);
            this.state.finished = this.state.finished.filter(c => c !== color);
            this.tokens = this.tokens.filter(t => t.color !== color);
            
            let limit = this.state.playersConfig.length;
            if (limit > 0) {
                if (this.state.turnIndex >= limit) {
                    this.state.turnIndex = 0;
                }
                
                if (isCurrentTurn) {
                    this.state.diceRolled = false;
                    this.state.extraTurn = false;
                    this.state.consecutiveSixes = 0;
                    
                    if (this.state.finished.includes(this.state.playersConfig[this.state.turnIndex])) {
                        this.nextTurn();
                    }
                }
            }
        }
    }

    getState() {
        return {
            state: this.state,
            tokens: this.tokens
        };
    }
}

module.exports = LudoGame;
