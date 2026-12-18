// ==================== MOBILE TOUCH & GAMEPAD BRIDGE ====================
(function setupMobileControls() {
    function fireKey(type, key, code) {
        const evt = new KeyboardEvent(type, { key: key, code: code, bubbles: true });
        document.dispatchEvent(evt);
    }

    window.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('#mobile-controls button').forEach(btn => {
            const key = btn.dataset.key;
            const code = btn.dataset.code;

            const press = (e) => {
                e.preventDefault();
                btn.classList.add('pressed');
                fireKey('keydown', key, code);
                if (code === 'Space' && document.getElementById('btn-mario')?.classList.contains('active')) {
                    fireKey('keydown', 'ArrowUp', 'ArrowUp');
                }
            };
            const release = (e) => {
                e.preventDefault();
                btn.classList.remove('pressed');
                fireKey('keyup', key, code);
                if (code === 'Space' && document.getElementById('btn-mario')?.classList.contains('active')) {
                    fireKey('keyup', 'ArrowUp', 'ArrowUp');
                }
            };

            btn.addEventListener('touchstart', press, { passive: false });
            btn.addEventListener('touchend', release, { passive: false });
            btn.addEventListener('touchcancel', release, { passive: false });
            btn.addEventListener('mousedown', press);
            btn.addEventListener('mouseup', release);
            btn.addEventListener('mouseleave', release);
        });
    });

    function bridgeTouchToMouse(touchEvent, mouseType) {
        const canvas = touchEvent.target;
        if (canvas.tagName !== 'CANVAS') return;
        touchEvent.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const touch = touchEvent.changedTouches[0];
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const clientX = rect.left + (touch.clientX - rect.left) * scaleX;
        const clientY = rect.top + (touch.clientY - rect.top) * scaleY;

        canvas.dispatchEvent(new MouseEvent(mouseType, {
            clientX: clientX,
            clientY: clientY,
            bubbles: true
        }));
    }

    document.addEventListener('touchstart', (e) => bridgeTouchToMouse(e, 'mousedown'), { passive: false });
    document.addEventListener('touchmove', (e) => bridgeTouchToMouse(e, 'mousemove'), { passive: false });
    document.addEventListener('touchend', (e) => bridgeTouchToMouse(e, 'mouseup'), { passive: false });
})();

let gameLoop, secondTimer;
let keyHandler, keyUpHandler, mouseMoveHandler, mouseDownHandler, mouseUpHandler;
let particles = [];

function spawnParticles(x, y, color, count = 16, speed = 4) {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1 + Math.random() * speed;
        particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 18 + Math.random() * 14,
            maxLife: 32,
            color,
            size: 2 + Math.random() * 3.5
        });
    }
}

function updateAndDrawParticles(ctx) {
    particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life--;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return p.life > 0;
    });
}

function clearCurrentGame() {
    clearInterval(gameLoop);
    clearInterval(secondTimer);
    cancelAnimationFrame(gameLoop);
    particles = [];
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    if (keyUpHandler) document.removeEventListener('keyup', keyUpHandler);
    if (mouseMoveHandler) document.removeEventListener('mousemove', mouseMoveHandler);
    if (mouseDownHandler) document.removeEventListener('mousedown', mouseDownHandler);
    if (mouseUpHandler) document.removeEventListener('mouseup', mouseUpHandler);
    document.getElementById('play-area').innerHTML = '';
    document.querySelectorAll('.nav button').forEach(b => b.classList.remove('active'));
}

function loadGame(game) {
    clearCurrentGame();
    const btn = document.getElementById('btn-' + game);
    if (btn) btn.classList.add('active');

    const dpadGames = ['snake', 'tetris', 'mario', 'cornhole', 'hammer', 'knife', 'koth', 'zombie'];
    const pad = document.getElementById('mobile-controls');
    if (pad) pad.classList.toggle('visible', dpadGames.includes(game));

    if (game === 'snake') initSnake();
    if (game === 'tetris') initTetris();
    if (game === 'mario') initMario();
    if (game === 'cornhole') initCornhole();
    if (game === 'pool') initPool();
    if (game === 'golf') initGolf();
    if (game === 'hammer') initHammer();
    if (game === 'mole') initMole();
    if (game === 'archery') initArchery();
    if (game === 'knife') initKnife();
    if (game === 'koth') initKoth();
    if (game === 'fruit') initFruit();
    if (game === 'zombie') initZombie();
    if (game === 'battleship') initBattleship();
    if (game === 'hangman') initHangman();
    if (game === 'checkers') initCheckers();
    if (game === 'chess') initChess();
    if (game === 'wordspy') initWordSpy();
}

// 1. SNAKE
function initSnake() {
    document.getElementById('instructions').innerText = "Arrow Keys or D-Pad to move. Walls wrap around to the opposite side!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="420" height="420"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const box = 21;
    let snake = [{x: 10 * box, y: 10 * box}, {x: 9 * box, y: 10 * box}, {x: 8 * box, y: 10 * box}];
    let food = {x: Math.floor(Math.random()*20)*box, y: Math.floor(Math.random()*20)*box};
    let d = "RIGHT", nextD = "RIGHT", score = 0, pulse = 0;

    keyHandler = (e) => {
        if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
        if(e.key === "ArrowLeft" && d !== "RIGHT") nextD = "LEFT";
        else if(e.key === "ArrowUp" && d !== "DOWN") nextD = "UP";
        else if(e.key === "ArrowRight" && d !== "LEFT") nextD = "RIGHT";
        else if(e.key === "ArrowDown" && d !== "UP") nextD = "DOWN";
    };
    document.addEventListener("keydown", keyHandler);

    gameLoop = setInterval(() => {
        d = nextD;
        pulse += 0.25;

        for(let r = 0; r < 20; r++) {
            for(let c = 0; c < 20; c++) {
                ctx.fillStyle = (r + c) % 2 === 0 ? "#0f1923" : "#142230";
                ctx.fillRect(c * box, r * box, box, box);
            }
        }

        const rPulse = (box/2 - 2) + Math.sin(pulse) * 1.5;
        ctx.shadowBlur = 18; ctx.shadowColor = "#ff2a6d";
        const appleGrad = ctx.createRadialGradient(food.x + 8, food.y + 8, 2, food.x + box/2, food.y + box/2, rPulse);
        appleGrad.addColorStop(0, "#ff8fa3");
        appleGrad.addColorStop(0.5, "#ff2a6d");
        appleGrad.addColorStop(1, "#a4133c");
        ctx.fillStyle = appleGrad;
        ctx.beginPath(); ctx.arc(food.x + box/2, food.y + box/2 + 1, rPulse, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#2ec4b6";
        ctx.beginPath(); ctx.ellipse(food.x + box/2 + 3, food.y + 3, 4, 2, -0.5, 0, Math.PI*2); ctx.fill();

        for(let i = snake.length - 1; i >= 0; i--) {
            const seg = snake[i];
            const ratio = i / Math.max(1, snake.length);
            ctx.shadowBlur = i === 0 ? 14 : 4;
            ctx.shadowColor = "#00ffcc";
            ctx.fillStyle = i === 0 ? "#00ffcc" : "hsl(" + (165 - ratio * 45) + ", 90%, " + (50 - ratio * 15) + "%)";
            ctx.beginPath();
            ctx.roundRect(seg.x + 1, seg.y + 1, box - 2, box - 2, i === 0 ? 8 : 6);
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.fillStyle = "rgba(255,255,255,0.22)";
            ctx.beginPath();
            ctx.roundRect(seg.x + 5, seg.y + 5, box - 10, box - 10, 4);
            ctx.fill();

            if (i === 0) {
                if (Math.floor(pulse * 2) % 2 === 0) {
                    ctx.strokeStyle = "#ff2a6d"; ctx.lineWidth = 2;
                    ctx.beginPath();
                    if (d === "RIGHT") { ctx.moveTo(seg.x + box, seg.y + box/2); ctx.lineTo(seg.x + box + 6, seg.y + box/2); }
                    if (d === "LEFT") { ctx.moveTo(seg.x, seg.y + box/2); ctx.lineTo(seg.x - 6, seg.y + box/2); }
                    if (d === "UP") { ctx.moveTo(seg.x + box/2, seg.y); ctx.lineTo(seg.x + box/2, seg.y - 6); }
                    if (d === "DOWN") { ctx.moveTo(seg.x + box/2, seg.y + box); ctx.lineTo(seg.x + box/2, seg.y + box + 6); }
                    ctx.stroke();
                }
                ctx.fillStyle = "#fff";
                ctx.beginPath(); ctx.arc(seg.x + 6, seg.y + 7, 3.2, 0, Math.PI*2); ctx.arc(seg.x + 15, seg.y + 7, 3.2, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "#000";
                ctx.beginPath(); ctx.arc(seg.x + 6.5, seg.y + 7, 1.6, 0, Math.PI*2); ctx.arc(seg.x + 15.5, seg.y + 7, 1.6, 0, Math.PI*2); ctx.fill();
            }
        }

        let snakeX = snake[0].x, snakeY = snake[0].y;
        if(d === "LEFT") snakeX -= box;
        if(d === "UP") snakeY -= box;
        if(d === "RIGHT") snakeX += box;
        if(d === "DOWN") snakeY += box;

        if (snakeX < 0) snakeX = 420 - box;
        else if (snakeX >= 420) snakeX = 0;
        if (snakeY < 0) snakeY = 420 - box;
        else if (snakeY >= 420) snakeY = 0;

        if(snakeX === food.x && snakeY === food.y) {
            score += 10;
            spawnParticles(food.x + box/2, food.y + box/2, "#ff2a6d", 18, 4);
            food = {x: Math.floor(Math.random()*20)*box, y: Math.floor(Math.random()*20)*box};
        } else {
            snake.pop();
        }

        let newHead = {x: snakeX, y: snakeY};
        if(snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
            clearInterval(gameLoop);
            alert("You bit yourself! Final Score: " + score);
            initSnake();
            return;
        }
        snake.unshift(newHead);
        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Score: " + score;
    }, 90);
}

// 2. TETRIS
function initTetris() {
    document.getElementById('instructions').innerText = "Left/Right: Move | Up: Rotate | Down: Drop";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="264" height="440"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const scale = 22;

    const arena = Array.from({length: 20}, () => Array(12).fill(0));
    const pieces = 'ILJOTSZ';
    const colors = [null, '#ff2a85', '#00e5ff', '#00ff66', '#d500f9', '#ff9100', '#ffea00', '#2979ff'];
    
    function createPiece(type) {
        if (type === 'T') return [[0,0,0],[1,1,1],[0,1,0]];
        if (type === 'O') return [[2,2],[2,2]];
        if (type === 'L') return [[0,3,0],[0,3,0],[0,3,3]];
        if (type === 'J') return [[0,4,0],[0,4,0],[4,4,0]];
        if (type === 'I') return [[0,5,0,0],[0,5,0,0],[0,5,0,0],[0,5,0,0]];
        if (type === 'S') return [[0,6,6],[6,6,0],[0,0,0]];
        if (type === 'Z') return [[7,7,0],[0,7,7],[0,0,0]];
    }

    let player = {pos: {x: 5, y: 0}, matrix: createPiece('T'), score: 0};

    function collide(arena, player) {
        const [m, o] = [player.matrix, player.pos];
        for (let y = 0; y < m.length; ++y) {
            for (let x = 0; x < m[y].length; ++x) {
                if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) return true;
            }
        }
        return false;
    }

    function merge(arena, player) {
        player.matrix.forEach((row, y) => {
            row.forEach((val, x) => { if (val !== 0) arena[y + player.pos.y][x + player.pos.x] = val; });
        });
    }

    function arenaSweep() {
        outer: for (let y = arena.length - 1; y > 0; --y) {
            for (let x = 0; x < arena[y].length; ++x) if (arena[y][x] === 0) continue outer;
            for (let x = 0; x < 12; x++) spawnParticles(x * scale + 11, y * scale + 11, colors[arena[y][x]] || "#00ffcc", 5, 3.5);
            const row = arena.splice(y, 1)[0].fill(0);
            arena.unshift(row);
            ++y;
            player.score += 100;
        }
    }

    function playerReset() {
        player.matrix = createPiece(pieces[pieces.length * Math.random() | 0]);
        player.pos.y = 0; player.pos.x = 5;
        if (collide(arena, player)) {
            arena.forEach(row => row.fill(0));
            player.score = 0;
        }
    }

    function rotate(matrix) {
        for (let y = 0; y < matrix.length; ++y) {
            for (let x = 0; x < y; ++x) [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
        matrix.forEach(row => row.reverse());
    }

    keyHandler = (e) => {
        if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
        if (e.key === 'ArrowLeft') { player.pos.x--; if (collide(arena, player)) player.pos.x++; }
        if (e.key === 'ArrowRight') { player.pos.x++; if (collide(arena, player)) player.pos.x--; }
        if (e.key === 'ArrowDown') { player.pos.y++; if (collide(arena, player)) { player.pos.y--; merge(arena, player); playerReset(); arenaSweep(); } }
        if (e.key === 'ArrowUp') { rotate(player.matrix); if (collide(arena, player)) { rotate(player.matrix); rotate(player.matrix); rotate(player.matrix); } }
    };
    document.addEventListener('keydown', keyHandler);

    function drawBlock(x, y, color, isGhost = false) {
        const px = x * scale, py = y * scale;
        if (isGhost) {
            ctx.strokeStyle = "rgba(0, 255, 204, 0.35)";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 2, py + 2, scale - 4, scale - 4);
            return;
        }
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(px + 1, py + 1, scale - 2, scale - 2, 4); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.fillRect(px + 3, py + 3, scale - 6, 4);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(px + 3, py + scale - 6, scale - 6, 4);
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 2, py + 2, scale - 4, scale - 4);
    }

    let dropCounter = 0, lastTime = 0;
    function update(time = 0) {
        const deltaTime = time - lastTime; lastTime = time;
        dropCounter += deltaTime;
        if (dropCounter > 460) {
            player.pos.y++;
            if (collide(arena, player)) { player.pos.y--; merge(arena, player); playerReset(); arenaSweep(); }
            dropCounter = 0;
        }

        const bgGrad = ctx.createLinearGradient(0, 0, 0, 440);
        bgGrad.addColorStop(0, "#090d16"); bgGrad.addColorStop(1, "#131b2e");
        ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        for(let x=0; x<12; x++) { ctx.beginPath(); ctx.moveTo(x*scale,0); ctx.lineTo(x*scale,440); ctx.stroke(); }
        for(let y=0; y<20; y++) { ctx.beginPath(); ctx.moveTo(0,y*scale); ctx.lineTo(264,y*scale); ctx.stroke(); }

        let ghost = { pos: {x: player.pos.x, y: player.pos.y}, matrix: player.matrix };
        while (!collide(arena, ghost)) ghost.pos.y++;
        ghost.pos.y--;
        ghost.matrix.forEach((row, y) => row.forEach((val, x) => {
            if (val !== 0) drawBlock(x + ghost.pos.x, y + ghost.pos.y, null, true);
        }));

        [arena, player.matrix].forEach((mat, idx) => {
            const offset = idx === 0 ? {x:0, y:0} : player.pos;
            mat.forEach((row, y) => row.forEach((val, x) => {
                if (val !== 0) drawBlock(x + offset.x, y + offset.y, colors[val]);
            }));
        });

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Score: " + player.score;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 3. SUPER PLUMBER (ENDLESS SIDE-SCROLLER, 4 LEVEL BIOMES, OBSTACLES & 3 ENEMY TYPES)
function initMario() {
    document.getElementById('instructions').innerText = "Left/Right Arrows: Run | Up / Action Button: Jump | Stomp Goombas & Winged Koopas, avoid Lava & Red Spinies!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="640" height="320"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const themes = [
        { name: "Level 1: Mushroom Plains", skyTop: "#1d4ed8", skyBot: "#bae6fd", ground: "#78350f", grass: "#22c55e", hill: "#15803d" },
        { name: "Level 2: Sunset Desert", skyTop: "#9a3412", skyBot: "#fed7aa", ground: "#b45309", grass: "#f59e0b", hill: "#d97706" },
        { name: "Level 3: Midnight Cavern", skyTop: "#090d16", skyBot: "#1e1b4b", ground: "#334155", grass: "#38bdf8", hill: "#1e293b" },
        { name: "Level 4: Bowser's Volcano", skyTop: "#450a0a", skyBot: "#dc2626", ground: "#1f2937", grass: "#ef4444", hill: "#7f1d1d" }
    ];

    let player = { x: 80, y: 180, w: 28, h: 36, vx: 0, vy: 0, grounded: false, facing: 1 };
    let keys = {}, score = 0, camX = 0, generatedUntil = 0, spin = 0;
    let platforms = [], hazards = [], coins = [], enemies = [];

    function generateChunk(startX) {
        const lvlIndex = Math.floor(startX / 900) % themes.length;
        const difficulty = Math.floor(startX / 900);

        if (startX === 0) {
            platforms.push({ x: 0, y: 276, w: 460, h: 44, type: "ground" });
            coins.push({ x: 220, y: 230 }, { x: 260, y: 230 }, { x: 300, y: 230 });
            enemies.push({ x: 360, y: 248, w: 28, h: 28, vx: -1.8, minX: 240, maxX: 430, kind: "goomba" });
            generatedUntil = 460;
            return;
        }

        const gapWidth = Math.min(125, 65 + Math.random() * (35 + difficulty * 6));
        const segStart = startX + gapWidth;
        const segWidth = 260 + Math.random() * 200;

        platforms.push({ x: segStart, y: 276, w: segWidth, h: 44, type: "ground" });

        if (Math.random() < 0.55) {
            const pipeH = 38 + Math.floor(Math.random() * 24);
            const pipeX = segStart + 55 + Math.random() * (segWidth - 130);
            platforms.push({ x: pipeX, y: 276 - pipeH, w: 42, h: pipeH, type: "pipe" });
        }

        if (lvlIndex >= 1 && segWidth > 320 && Math.random() < 0.65) {
            const hazX = segStart + segWidth * 0.45;
            hazards.push({ x: hazX, y: 268, w: 54, h: 12 });
        }

        const platY = 145 + Math.random() * 55;
        const platW = 95 + Math.random() * 45;
        const platX = segStart + 40 + Math.random() * (segWidth - platW - 60);
        const isMoving = lvlIndex >= 2 && Math.random() < 0.5;
        platforms.push({
            x: platX, y: platY, w: platW, h: 20,
            type: isMoving ? "moving" : "brick",
            baseX: platX, range: 45, moveDir: 1.4
        });

        for (let i = 0; i < 3; i++) {
            coins.push({ x: platX + 20 + i * 30, y: platY - 32 });
        }

        const enemyX = segStart + segWidth * 0.65;
        const roll = Math.random();
        if (lvlIndex === 0 || roll < 0.45) {
            enemies.push({
                x: enemyX, y: 248, w: 28, h: 28,
                vx: -(1.8 + difficulty * 0.2),
                minX: segStart + 10, maxX: segStart + segWidth - 35,
                kind: "goomba"
            });
        } else if (roll < 0.78) {
            enemies.push({
                x: enemyX, y: 175, baseY: 175, w: 28, h: 30,
                vx: -2.1, phase: Math.random() * Math.PI,
                minX: segStart, maxX: segStart + segWidth,
                kind: "koopa"
            });
        } else {
            enemies.push({
                x: enemyX, y: 250, w: 28, h: 26,
                vx: -2.3,
                minX: segStart + 10, maxX: segStart + segWidth - 35,
                kind: "spiny"
            });
        }

        generatedUntil = segStart + segWidth;
    }

    while (generatedUntil < 1600) generateChunk(generatedUntil);

    keyHandler = (e) => {
        if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
        keys[e.key] = true;
    };
    keyUpHandler = (e) => keys[e.key] = false;
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('keyup', keyUpHandler);

    function update() {
        spin += 0.1;

        while (generatedUntil < player.x + 900) generateChunk(generatedUntil);

        platforms = platforms.filter(p => p.x + p.w > camX - 200);
        hazards = hazards.filter(h => h.x + h.w > camX - 200);
        coins = coins.filter(c => c.x > camX - 200);
        enemies = enemies.filter(e => e.x + e.w > camX - 200);

        if (keys['ArrowLeft']) { player.vx = -4.6; player.facing = -1; }
        else if (keys['ArrowRight']) { player.vx = 4.6; player.facing = 1; }
        else player.vx = 0;

        if (keys['ArrowUp'] && player.grounded) {
            player.vy = -12;
            player.grounded = false;
            spawnParticles(player.x - camX + 14, player.y + 36, "#ffffff", 8, 2);
        }

        player.vy += 0.54;
        const prevY = player.y;
        player.x = Math.max(camX, player.x + player.vx);
        player.y += player.vy;
        player.grounded = false;

        platforms.forEach(p => {
            if (p.type === "moving") {
                p.x += p.moveDir;
                if (Math.abs(p.x - p.baseX) > p.range) p.moveDir *= -1;
            }

            if (player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4 &&
                prevY + player.h <= p.y + 10 && player.y + player.h >= p.y && player.vy >= 0) {
                player.grounded = true;
                player.vy = 0;
                player.y = p.y - player.h;
                if (p.type === "moving") player.x += p.moveDir;
            } else if (p.type === "pipe" && player.x + player.w > p.x && player.x < p.x + p.w &&
                       player.y + player.h > p.y + 6 && player.y < p.y + p.h) {
                if (player.vx > 0) player.x = p.x - player.w;
                else if (player.vx < 0) player.x = p.x + p.w;
            }
        });

        if (player.x - camX > 240) camX = player.x - 240;

        if (player.y > 340) {
            alert("Fell into a pit! Distance: " + Math.floor(player.x / 10) + "m | Score: " + score);
            initMario();
            return;
        }

        for (let h of hazards) {
            if (player.x + player.w - 6 > h.x && player.x + 6 < h.x + h.w && player.y + player.h > h.y) {
                alert("Burned by lava! Distance: " + Math.floor(player.x / 10) + "m | Score: " + score);
                initMario();
                return;
            }
        }

        let dead = false;
        enemies = enemies.filter(e => {
            e.x += e.vx;
            if (e.kind === "koopa") {
                e.phase += 0.08;
                e.y = e.baseY + Math.sin(e.phase) * 28;
            } else if (e.x < e.minX || e.x > e.maxX) {
                e.vx *= -1;
            }

            if (player.x < e.x + e.w - 4 && player.x + player.w > e.x + 4 &&
                player.y < e.y + e.h - 4 && player.y + player.h > e.y + 4) {
                if (e.kind !== "spiny" && player.vy > 0 && prevY + player.h <= e.y + 14) {
                    score += e.kind === "koopa" ? 100 : 50;
                    spawnParticles(e.x - camX + 14, e.y + 14, "#facc15", 20, 4.5);
                    player.vy = -9.2;
                    return false;
                } else {
                    dead = true;
                }
            }
            return true;
        });

        if (dead) {
            alert("Defeated by an enemy! Distance: " + Math.floor(player.x / 10) + "m | Score: " + score);
            initMario();
            return;
        }

        coins = coins.filter(c => {
            if (Math.hypot(player.x + 14 - c.x, player.y + 18 - c.y) < 26) {
                score += 10;
                spawnParticles(c.x - camX, c.y, "#facc15", 14, 3);
                return false;
            }
            return true;
        });

        const currentLvl = Math.floor(player.x / 900) % themes.length;
        const theme = themes[currentLvl];

        let sky = ctx.createLinearGradient(0, 0, 0, 290);
        sky.addColorStop(0, theme.skyTop);
        sky.addColorStop(1, theme.skyBot);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 640, 320);

        ctx.fillStyle = currentLvl === 2 ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.85)";
        for (let i = 0; i < 5; i++) {
            const cx = ((i * 190 - camX * 0.25) % 720 + 720) % 720 - 40;
            const cy = 42 + (i % 3) * 24;
            if (currentLvl === 2) {
                ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.arc(cx + 15, cy - 5, 20, 0, Math.PI * 2); ctx.arc(cx + 32, cy, 16, 0, Math.PI * 2); ctx.fill();
            }
        }

        ctx.fillStyle = theme.hill;
        for (let i = 0; i < 4; i++) {
            const hx = ((i * 260 - camX * 0.45) % 900 + 900) % 900 - 100;
            ctx.beginPath(); ctx.arc(hx, 276, 85, Math.PI, 0); ctx.fill();
        }

        platforms.forEach(p => {
            const sx = p.x - camX;
            if (p.type === "ground") {
                ctx.fillStyle = theme.ground; ctx.fillRect(sx, p.y, p.w, p.h);
                ctx.fillStyle = theme.grass; ctx.fillRect(sx, p.y, p.w, 8);
            } else if (p.type === "pipe") {
                ctx.fillStyle = "#16a34a"; ctx.fillRect(sx + 3, p.y + 10, p.w - 6, p.h - 10);
                ctx.fillStyle = "#22c55e"; ctx.fillRect(sx, p.y, p.w, 12);
                ctx.strokeStyle = "#052e16"; ctx.lineWidth = 2;
                ctx.strokeRect(sx + 3, p.y + 10, p.w - 6, p.h - 10);
                ctx.strokeRect(sx, p.y, p.w, 12);
            } else {
                ctx.fillStyle = p.type === "moving" ? "#0284c7" : "#b45309";
                ctx.fillRect(sx, p.y, p.w, p.h);
                ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2; ctx.strokeRect(sx, p.y, p.w, p.h);
            }
        });

        hazards.forEach(h => {
            const sx = h.x - camX;
            ctx.fillStyle = "#ef4444"; ctx.fillRect(sx, h.y, h.w, h.h);
            ctx.fillStyle = "#facc15";
            for (let tx = sx; tx < sx + h.w - 6; tx += 12) {
                ctx.beginPath(); ctx.moveTo(tx, h.y + 4); ctx.lineTo(tx + 6, h.y - 5); ctx.lineTo(tx + 12, h.y + 4); ctx.fill();
            }
        });

        enemies.forEach(e => {
            const sx = e.x - camX;
            if (e.kind === "goomba") {
                ctx.fillStyle = "#991b1b"; ctx.beginPath(); ctx.arc(sx + 14, e.y + 14, 14, Math.PI, 0); ctx.fill();
                ctx.fillStyle = "#fde68a"; ctx.fillRect(sx + 6, e.y + 14, 16, 9);
                ctx.fillStyle = "#000"; ctx.fillRect(sx + 4, e.y + 23, 8, 5); ctx.fillRect(sx + 16, e.y + 23, 8, 5);
            } else if (e.kind === "koopa") {
                ctx.fillStyle = "#ffffff";
                ctx.beginPath(); ctx.ellipse(sx + 14, e.y + 4 + Math.sin(spin * 3) * 4, 10, 5, -0.3, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#16a34a"; ctx.beginPath(); ctx.arc(sx + 14, e.y + 16, 13, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2; ctx.stroke();
            } else if (e.kind === "spiny") {
                ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(sx + 14, e.y + 16, 13, Math.PI, 0); ctx.fill();
                ctx.fillStyle = "#ffffff";
                [6, 14, 22].forEach(ox => {
                    ctx.beginPath(); ctx.moveTo(sx + ox - 4, e.y + 6); ctx.lineTo(sx + ox, e.y - 3); ctx.lineTo(sx + ox + 4, e.y + 6); ctx.fill();
                });
                ctx.fillStyle = "#000"; ctx.fillRect(sx + 4, e.y + 16, 20, 8);
            }
        });

        const coinW = Math.max(2, Math.abs(Math.cos(spin)) * 8);
        coins.forEach(c => {
            const sx = c.x - camX;
            ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.ellipse(sx, c.y, coinW, 11, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#ca8a04"; ctx.lineWidth = 1.5; ctx.stroke();
        });

        const px = player.x - camX;
        ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.roundRect(px + 3, player.y, 22, 7, 3); ctx.fill();
        ctx.fillStyle = "#fed7aa"; ctx.fillRect(px + 5, player.y + 7, 18, 10);
        ctx.fillStyle = "#000"; ctx.fillRect(player.facing === 1 ? px + 17 : px + 8, player.y + 9, 3, 3);
        ctx.fillStyle = "#451a03"; ctx.fillRect(player.facing === 1 ? px + 15 : px + 6, player.y + 13, 7, 2);
        ctx.fillStyle = "#2563eb"; ctx.fillRect(px + 4, player.y + 17, 20, 12);
        ctx.fillStyle = "#78350f"; ctx.fillRect(px + 3, player.y + 29, 9, 7); ctx.fillRect(px + 16, player.y + 29, 9, 7);

        updateAndDrawParticles(ctx);
        const distMeters = Math.floor(player.x / 10);
        document.getElementById('score-board').innerText = theme.name + " | Distance: " + distMeters + "m | Points: " + score;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 4. CORNHOLE
function initCornhole() {
    document.getElementById('instructions').innerText = "Up/Down Arrows: Aim Angle | Hold SPACEBAR or Action Button to charge power & release to toss!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="660" height="330"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    let power = 0, charging = false, score = 0, bagsLeft = 4, round = 1;
    let angle = -42, wind = (Math.random() * 0.08 - 0.04);
    let bag = { x: 75, y: 262, vx: 0, vy: 0, active: false, trail: [], rot: 0 };
    let statusMsg = "";
    const board = { x: 435, y: 250, w: 170, h: 30, holeX: 552 };

    keyHandler = (e) => {
        if (["ArrowUp","ArrowDown","Space"].includes(e.code)) e.preventDefault();
        if (!bag.active) {
            if (e.code === 'ArrowUp') angle = Math.max(-75, angle - 2);
            if (e.code === 'ArrowDown') angle = Math.min(-15, angle + 2);
            if (e.code === 'Space') charging = true;
        }
    };
    keyUpHandler = (e) => {
        if (e.code === 'Space' && charging) {
            charging = false; bag.active = true;
            const speed = 7 + (power / 100) * 11;
            const rad = angle * Math.PI / 180;
            bag.vx = Math.cos(rad) * speed;
            bag.vy = Math.sin(rad) * speed;
            power = 0;
        }
    };
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('keyup', keyUpHandler);

    function resetBag(msg) {
        statusMsg = msg;
        bagsLeft--;
        if (bagsLeft === 0) {
            setTimeout(() => {
                alert("Round " + round + " Complete! Total Score: " + score);
                round++; bagsLeft = 4; wind = (Math.random() * 0.08 - 0.04); statusMsg = "";
            }, 400);
        }
        bag = { x: 75, y: 262, vx: 0, vy: 0, active: false, trail: [], rot: 0 };
    }

    function update() {
        if (charging && power < 100) power += 1.8;
        if (bag.active) {
            bag.trail.push({x: bag.x, y: bag.y});
            if (bag.trail.length > 16) bag.trail.shift();
            bag.vx += wind * 0.15; bag.vy += 0.32;
            bag.x += bag.vx; bag.y += bag.vy;
            bag.rot += 0.18;

            const slopeY = board.y + 15 - ((bag.x - board.x) / board.w) * 22;
            if (bag.x >= board.x && bag.x <= board.x + board.w && bag.y >= slopeY - 6 && bag.y <= slopeY + 18) {
                if (Math.abs(bag.x - board.holeX) < 17) {
                    score += 3;
                    spawnParticles(board.holeX, board.y, "#00ffcc", 25, 5);
                    resetBag("CORNHOLE! +3 PTS!");
                } else {
                    bag.vx *= 0.6; bag.vy = 0;
                    if (Math.abs(bag.vx) < 0.4) {
                        score += 1;
                        spawnParticles(bag.x, bag.y, "#facc15", 14, 3);
                        resetBag("ON THE BOARD! +1 PT!");
                    }
                }
            } else if (bag.y >= 282 || bag.x > 670) {
                resetBag("MISSED!");
            }
        }

        let sky = ctx.createLinearGradient(0, 0, 0, 282);
        sky.addColorStop(0, "#0369a1"); sky.addColorStop(1, "#bae6fd");
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 660, 282);

        ctx.fillStyle = "#15803d"; ctx.fillRect(0, 282, 660, 48);
        ctx.fillStyle = "#22c55e"; ctx.fillRect(0, 282, 660, 5);

        ctx.fillStyle = "#78350f"; ctx.fillRect(board.x + board.w - 16, board.y - 7, 12, 34);
        const woodGrad = ctx.createLinearGradient(board.x, board.y, board.x + board.w, board.y);
        woodGrad.addColorStop(0, "#f59e0b"); woodGrad.addColorStop(1, "#d97706");
        ctx.fillStyle = woodGrad;
        ctx.beginPath();
        ctx.moveTo(board.x, board.y + 18); ctx.lineTo(board.x + board.w, board.y - 6);
        ctx.lineTo(board.x + board.w, board.y + 6); ctx.lineTo(board.x, board.y + 28);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2; ctx.stroke();

        ctx.fillStyle = "#090d16"; ctx.beginPath(); ctx.ellipse(board.holeX, board.y - 1, 17, 6.5, -0.14, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.stroke();

        if (!bag.active) {
            const rad = angle * Math.PI / 180;
            ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.moveTo(bag.x, bag.y); ctx.lineTo(bag.x + Math.cos(rad) * 75, bag.y + Math.sin(rad) * 75); ctx.stroke();
            ctx.setLineDash([]);
        }

        bag.trail.forEach((t, idx) => {
            ctx.fillStyle = "rgba(255, 255, 255, " + (idx / 28) + ")";
            ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, Math.PI*2); ctx.fill();
        });

        ctx.save(); ctx.translate(bag.x, bag.y); ctx.rotate(bag.active ? bag.rot : 0);
        ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.roundRect(-12, -8, 24, 16, 5); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 2]); ctx.strokeRect(-9, -5, 18, 10);
        ctx.setLineDash([]); ctx.restore();

        ctx.fillStyle = "rgba(15, 23, 42, 0.78)"; ctx.beginPath(); ctx.roundRect(15, 15, 220, 70, 8); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif";
        ctx.fillText("Angle: " + Math.abs(angle) + " deg  |  Bags: " + bagsLeft, 26, 36);
        const windDir = wind > 0.005 ? "Wind: Right +" + (wind*100).toFixed(1) : wind < -0.005 ? "Wind: Left -" + Math.abs(wind*100).toFixed(1) : "Wind: Calm";
        ctx.fillStyle = "#38bdf8"; ctx.fillText(windDir, 26, 54);
        ctx.fillStyle = "#334155"; ctx.fillRect(26, 63, 195, 12);
        ctx.fillStyle = power > 80 ? "#ef4444" : "#00ffcc"; ctx.fillRect(26, 63, power * 1.95, 12);

        if (statusMsg) {
            ctx.fillStyle = "#facc15"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center";
            ctx.fillText(statusMsg, 330, 115); ctx.textAlign = "left";
        }

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Cornhole Score: " + score + " (Round " + round + ")";
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 5. 8-BALL POOL
function initPool() {
    document.getElementById('instructions').innerText = "Click/Touch & drag backward from the white cue ball to aim and set shot power, then release!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="660" height="360"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const pad = 28, r = 10.5;
    const pockets = [
        {x: pad, y: pad}, {x: 330, y: pad - 3}, {x: 660 - pad, y: pad},
        {x: pad, y: 360 - pad}, {x: 330, y: 360 - pad + 3}, {x: 660 - pad, y: 360 - pad}
    ];
    const ballColors = ['#facc15', '#2563eb', '#ef4444', '#9333ea', '#f97316', '#16a34a', '#991b1b', '#111111', '#eab308', '#3b82f6'];
    let balls = [], score = 0, shots = 0, dragging = false, dragPos = {x: 0, y: 0};

    function setupBalls() {
        balls = [{ x: 170, y: 180, vx: 0, vy: 0, color: '#ffffff', num: 0, cue: true }];
        let idx = 0;
        for (let col = 0; col < 4; col++) {
            for (let row = 0; row <= col; row++) {
                const isEight = (col === 2 && row === 1);
                balls.push({
                    x: 450 + col * (r * 1.8),
                    y: 180 + (row - col / 2) * (r * 2.05),
                    vx: 0, vy: 0,
                    color: isEight ? '#111111' : ballColors[idx % ballColors.length],
                    num: isEight ? 8 : idx + 1,
                    eight: isEight
                });
                idx++;
            }
        }
    }
    setupBalls();

    function allStopped() { return balls.every(b => Math.hypot(b.vx, b.vy) < 0.08); }

    mouseDownHandler = (e) => {
        if (e.target !== canvas || !allStopped()) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const cue = balls.find(b => b.cue);
        if (cue && Math.hypot(mx - cue.x, my - cue.y) < 42) { dragging = true; dragPos = {x: mx, y: my}; }
    };
    mouseMoveHandler = (e) => {
        if (!dragging) return;
        const rect = canvas.getBoundingClientRect();
        dragPos = {x: e.clientX - rect.left, y: e.clientY - rect.top};
    };
    mouseUpHandler = () => {
        if (!dragging) return;
        dragging = false;
        const cue = balls.find(b => b.cue);
        if (!cue) return;
        const dx = cue.x - dragPos.x, dy = cue.y - dragPos.y;
        const dist = Math.min(140, Math.hypot(dx, dy));
        if (dist > 5) {
            const ang = Math.atan2(dy, dx);
            const power = (dist / 140) * 14.5;
            cue.vx = Math.cos(ang) * power;
            cue.vy = Math.sin(ang) * power;
            shots++;
        }
    };
    document.addEventListener('mousedown', mouseDownHandler);
    document.addEventListener('mousemove', mouseMoveHandler);
    document.addEventListener('mouseup', mouseUpHandler);

    function update() {
        balls.forEach(b => {
            b.x += b.vx; b.y += b.vy;
            b.vx *= 0.985; b.vy *= 0.985;
            if (Math.hypot(b.vx, b.vy) < 0.06) { b.vx = 0; b.vy = 0; }
            if (b.x - r < pad) { b.x = pad + r; b.vx *= -0.88; }
            if (b.x + r > 660 - pad) { b.x = 660 - pad - r; b.vx *= -0.88; }
            if (b.y - r < pad) { b.y = pad + r; b.vy *= -0.88; }
            if (b.y + r > 360 - pad) { b.y = 360 - pad - r; b.vy *= -0.88; }
        });

        for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
                const b1 = balls[i], b2 = balls[j];
                const dx = b2.x - b1.x, dy = b2.y - b1.y;
                const dist = Math.hypot(dx, dy);
                if (dist < r * 2 && dist > 0) {
                    const nx = dx / dist, ny = dy / dist;
                    const overlap = (r * 2 - dist) / 2;
                    b1.x -= nx * overlap; b1.y -= ny * overlap;
                    b2.x += nx * overlap; b2.y += ny * overlap;
                    const dvx = b1.vx - b2.vx, dvy = b1.vy - b2.vy;
                    const dot = dvx * nx + dvy * ny;
                    if (dot > 0) {
                        b1.vx -= dot * nx; b1.vy -= dot * ny;
                        b2.vx += dot * nx; b2.vy += dot * ny;
                    }
                }
            }
        }

        balls = balls.filter(b => {
            const potted = pockets.some(p => Math.hypot(b.x - p.x, b.y - p.y) < 17);
            if (!potted) return true;
            spawnParticles(b.x, b.y, "#00ffcc", 16, 3.5);
            if (b.cue) {
                setTimeout(() => { balls.unshift({ x: 170, y: 180, vx: 0, vy: 0, color: '#ffffff', num: 0, cue: true }); }, 400);
                return false;
            }
            if (b.eight) {
                const remaining = balls.filter(x => !x.cue && !x.eight).length;
                setTimeout(() => {
                    alert(remaining === 0 ? "You Win! Cleared the table in " + shots + " shots!" : "Scratched the 8-ball early! Restarting rack...");
                    initPool();
                }, 100);
                return false;
            }
            score += 100;
            return false;
        });

        ctx.fillStyle = "#451a03"; ctx.fillRect(0, 0, 660, 360);
        ctx.strokeStyle = "#78350f"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 656, 356);
        ctx.fillStyle = "#fde68a";
        [110, 220, 440, 550].forEach(dx => {
            ctx.beginPath(); ctx.arc(dx, 14, 2.5, 0, Math.PI*2); ctx.arc(dx, 346, 2.5, 0, Math.PI*2); ctx.fill();
        });

        const felt = ctx.createRadialGradient(330, 180, 40, 330, 180, 340);
        felt.addColorStop(0, "#16a34a"); felt.addColorStop(1, "#14532d");
        ctx.fillStyle = felt; ctx.fillRect(pad, pad, 660 - pad*2, 360 - pad*2);
        ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 4; ctx.strokeRect(pad, pad, 660 - pad*2, 360 - pad*2);

        ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(170, pad); ctx.lineTo(170, 360 - pad); ctx.stroke();

        pockets.forEach(p => {
            ctx.fillStyle = "#090d16"; ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI*2); ctx.fill();
            ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2.5; ctx.stroke();
        });

        const cue = balls.find(b => b.cue);
        if (dragging && cue) {
            const dx = cue.x - dragPos.x, dy = cue.y - dragPos.y;
            const dist = Math.min(140, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(cue.x + Math.cos(ang) * (dist * 2.2), cue.y + Math.sin(ang) * (dist * 2.2)); ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = "#d97706"; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(cue.x - Math.cos(ang) * (18 + dist * 0.4), cue.y - Math.sin(ang) * (18 + dist * 0.4));
            ctx.lineTo(cue.x - Math.cos(ang) * (170 + dist * 0.4), cue.y - Math.sin(ang) * (170 + dist * 0.4)); ctx.stroke();
            ctx.strokeStyle = "#38bdf8";
            ctx.beginPath(); ctx.moveTo(cue.x - Math.cos(ang) * (18 + dist * 0.4), cue.y - Math.sin(ang) * (18 + dist * 0.4));
            ctx.lineTo(cue.x - Math.cos(ang) * (24 + dist * 0.4), cue.y - Math.sin(ang) * (24 + dist * 0.4)); ctx.stroke();
            ctx.lineWidth = 1;
        }

        balls.forEach(b => {
            ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.arc(b.x + 2, b.y + 3, r, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI*2); ctx.fill();
            if (!b.cue) {
                ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(b.x, b.y, 4.8, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "#000"; ctx.font = "bold 7.5px sans-serif"; ctx.textAlign = "center";
                ctx.fillText(b.num, b.x, b.y + 2.5);
            }
            ctx.fillStyle = "rgba(255,255,255,0.45)";
            ctx.beginPath(); ctx.arc(b.x - 3.2, b.y - 3.2, 2.8, 0, Math.PI*2); ctx.fill();
        });

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Pool Score: " + score + " | Shots: " + shots + " | Balls Left: " + balls.filter(b => !b.cue).length;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 6. MINI GOLF
function initGolf() {
    document.getElementById('instructions').innerText = "Click/Touch & drag backward from the golf ball to aim and putt into the flag hole!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="640" height="340"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const courses = [
        { par: 2, start: {x: 90, y: 170}, hole: {x: 540, y: 170}, walls: [{x: 290, y: 90, w: 25, h: 160}], sand: [{x: 380, y: 210, w: 80, h: 70}] },
        { par: 3, start: {x: 80, y: 270}, hole: {x: 550, y: 75}, walls: [{x: 200, y: 130, w: 25, h: 190}, {x: 390, y: 20, w: 25, h: 190}], sand: [{x: 260, y: 50, w: 90, h: 65}] },
        { par: 3, start: {x: 80, y: 170}, hole: {x: 560, y: 170}, walls: [{x: 240, y: 20, w: 25, h: 110}, {x: 240, y: 210, w: 25, h: 110}, {x: 410, y: 105, w: 25, h: 130}], sand: [{x: 470, y: 120, w: 50, h: 100}] }
    ];

    let holeIdx = 0, strokes = 0, totalStrokes = 0, flagWave = 0;
    let ball = { x: courses[0].start.x, y: courses[0].start.y, vx: 0, vy: 0, r: 7.5 };
    let dragging = false, dragPos = {x: 0, y: 0};

    function loadHole(idx) {
        holeIdx = idx; strokes = 0;
        ball.x = courses[idx].start.x; ball.y = courses[idx].start.y;
        ball.vx = 0; ball.vy = 0;
    }

    mouseDownHandler = (e) => {
        if (e.target !== canvas || Math.hypot(ball.vx, ball.vy) > 0.08) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        if (Math.hypot(mx - ball.x, my - ball.y) < 42) { dragging = true; dragPos = {x: mx, y: my}; }
    };
    mouseMoveHandler = (e) => {
        if (!dragging) return;
        const rect = canvas.getBoundingClientRect();
        dragPos = {x: e.clientX - rect.left, y: e.clientY - rect.top};
    };
    mouseUpHandler = () => {
        if (!dragging) return;
        dragging = false;
        const dx = ball.x - dragPos.x, dy = ball.y - dragPos.y;
        const dist = Math.min(130, Math.hypot(dx, dy));
        if (dist > 5) {
            const ang = Math.atan2(dy, dx);
            const power = (dist / 130) * 11.5;
            ball.vx = Math.cos(ang) * power;
            ball.vy = Math.sin(ang) * power;
            strokes++; totalStrokes++;
        }
    };
    document.addEventListener('mousedown', mouseDownHandler);
    document.addEventListener('mousemove', mouseMoveHandler);
    document.addEventListener('mouseup', mouseUpHandler);

    function update() {
        flagWave += 0.12;
        const course = courses[holeIdx];
        let friction = 0.982;
        course.sand.forEach(s => { if (ball.x > s.x && ball.x < s.x + s.w && ball.y > s.y && ball.y < s.y + s.h) friction = 0.91; });

        ball.x += ball.vx; ball.y += ball.vy;
        ball.vx *= friction; ball.vy *= friction;
        if (Math.hypot(ball.vx, ball.vy) < 0.06) { ball.vx = 0; ball.vy = 0; }

        if (ball.x - ball.r < 20) { ball.x = 20 + ball.r; ball.vx *= -0.85; }
        if (ball.x + ball.r > 620) { ball.x = 620 - ball.r; ball.vx *= -0.85; }
        if (ball.y - ball.r < 20) { ball.y = 20 + ball.r; ball.vy *= -0.85; }
        if (ball.y + ball.r > 320) { ball.y = 320 - ball.r; ball.vy *= -0.85; }

        course.walls.forEach(w => {
            const closestX = Math.max(w.x, Math.min(ball.x, w.x + w.w));
            const closestY = Math.max(w.y, Math.min(ball.y, w.y + w.h));
            const dx = ball.x - closestX, dy = ball.y - closestY;
            if (Math.hypot(dx, dy) < ball.r) {
                if (Math.abs(dx) > Math.abs(dy)) { ball.vx *= -0.85; ball.x = dx > 0 ? w.x + w.w + ball.r : w.x - ball.r; }
                else { ball.vy *= -0.85; ball.y = dy > 0 ? w.y + w.h + ball.r : w.y - ball.r; }
            }
        });

        if (Math.hypot(ball.x - course.hole.x, ball.y - course.hole.y) < 13 && Math.hypot(ball.vx, ball.vy) < 7) {
            ball.vx = 0; ball.vy = 0;
            spawnParticles(course.hole.x, course.hole.y, "#00ffcc", 25, 4);
            if (holeIdx + 1 < courses.length) {
                alert("Hole " + (holeIdx + 1) + " Complete in " + strokes + " strokes (Par " + course.par + ")!");
                loadHole(holeIdx + 1);
            } else {
                alert("Course Complete! Total Strokes: " + totalStrokes);
                totalStrokes = 0; loadHole(0);
            }
        }

        ctx.fillStyle = "#5c2d16"; ctx.fillRect(0, 0, 640, 340);
        for (let r = 0; r < 15; r++) {
            for (let c = 0; c < 30; c++) {
                ctx.fillStyle = (r + c) % 2 === 0 ? "#22c55e" : "#16a34a";
                ctx.fillRect(20 + c * 20, 20 + r * 20, 20, 20);
            }
        }

        course.sand.forEach(s => {
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.roundRect(s.x, s.y, s.w, s.h, 14); ctx.fill();
            ctx.strokeStyle = "#eab308"; ctx.lineWidth = 2.5; ctx.stroke();
        });

        course.walls.forEach(w => {
            ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(w.x + 4, w.y + 4, w.w, w.h);
            ctx.fillStyle = "#b45309"; ctx.fillRect(w.x, w.y, w.w, w.h);
            ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 1.5; ctx.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
        });

        ctx.fillStyle = "#090d16"; ctx.beginPath(); ctx.arc(course.hole.x, course.hole.y, 11.5, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(course.hole.x, course.hole.y); ctx.lineTo(course.hole.x, course.hole.y - 36); ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.moveTo(course.hole.x, course.hole.y - 36);
        ctx.lineTo(course.hole.x + 20, course.hole.y - 29 + Math.sin(flagWave) * 2.5);
        ctx.lineTo(course.hole.x, course.hole.y - 22);
        ctx.fill();

        if (dragging) {
            const dx = ball.x - dragPos.x, dy = ball.y - dragPos.y;
            const dist = Math.min(130, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            ctx.strokeStyle = dist > 95 ? "#ef4444" : "#ffffff";
            ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x + Math.cos(ang) * dist, ball.y + Math.sin(ang) * dist); ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.arc(ball.x + 2, ball.y + 2, ball.r, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI*2); ctx.fill();

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Hole " + (holeIdx + 1) + "/3 (Par " + course.par + ") | Strokes: " + strokes + " | Total: " + totalStrokes;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 7. HAMMER HIT
function initHammer() {
    document.getElementById('instructions').innerText = "Press SPACEBAR, Action Button, or Tap the canvas when the meter hits the GREEN ZONE!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="460" height="400"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    let meter = 0, dir = 2.6, state = "aiming";
    let puckY = 335, targetY = 335, score = 0, hits = 0, banner = "", bulbTick = 0;

    function swingHammer() {
        if (state !== "aiming") return;
        state = "rising";
        targetY = 335 - (meter / 100) * 265;
        hits++;
        spawnParticles(230, 345, "#facc15", 20, 4.5);
        if (meter >= 92) { score += 500; banner = "DING!! JACKPOT +500!"; setTimeout(() => spawnParticles(230, 52, "#fef08a", 35, 6), 450); }
        else if (meter >= 75) { score += 200; banner = "STRONG HIT! +200!"; }
        else if (meter >= 50) { score += 100; banner = "GOOD SWING! +100!"; }
        else { score += 25; banner = "WEAK TAP! +25"; }

        setTimeout(() => {
            state = "aiming"; puckY = 335;
            dir = Math.min(5.5, 2.6 + hits * 0.25);
        }, 1600);
    }

    keyHandler = (e) => { if (e.code === 'Space') { e.preventDefault(); swingHammer(); } };
    mouseDownHandler = (e) => { if (e.target === canvas) swingHammer(); };
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('mousedown', mouseDownHandler);

    function update() {
        bulbTick += 0.1;
        if (state === "aiming") {
            meter += dir;
            if (meter >= 100 || meter <= 0) dir *= -1;
        } else if (state === "rising") {
            puckY += (targetY - puckY) * 0.14;
        }

        const bg = ctx.createRadialGradient(230, 200, 30, 230, 200, 280);
        bg.addColorStop(0, "#1e1b4b"); bg.addColorStop(1, "#090d16");
        ctx.fillStyle = bg; ctx.fillRect(0, 0, 460, 400);

        ctx.fillStyle = "#7f1d1d"; ctx.beginPath(); ctx.roundRect(198, 56, 64, 296, 8); ctx.fill();
        ctx.fillStyle = "#1f2937"; ctx.fillRect(222, 70, 16, 270);

        for (let i = 0; i < 11; i++) {
            const y = 76 + i * 25;
            const lit = (Math.floor(bulbTick) + i) % 2 === 0;
            ctx.fillStyle = lit ? "#fef08a" : "#78350f";
            ctx.beginPath(); ctx.arc(204, y, 3, 0, Math.PI*2); ctx.arc(256, y, 3, 0, Math.PI*2); ctx.fill();
        }

        const bellRing = puckY <= 82;
        ctx.fillStyle = bellRing ? "#fef08a" : "#eab308";
        ctx.shadowBlur = bellRing ? 30 : 8; ctx.shadowColor = "#facc15";
        ctx.beginPath(); ctx.arc(230, 52, 24, Math.PI, 0); ctx.fill();
        ctx.fillRect(202, 52, 56, 8);
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#00ffcc"; ctx.beginPath(); ctx.roundRect(212, puckY - 8, 36, 16, 5); ctx.fill();
        ctx.fillStyle = "#6b7280"; ctx.fillRect(182, 345, 96, 26);

        ctx.save(); ctx.translate(155, 345); ctx.rotate(state === "aiming" ? -0.9 : 0.1);
        ctx.fillStyle = "#b45309"; ctx.fillRect(-6, -85, 12, 85);
        ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.roundRect(-24, -105, 48, 26, 6); ctx.fill();
        ctx.restore();

        ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.roundRect(358, 88, 38, 244, 6); ctx.fill();
        ctx.fillStyle = "#22c55e"; ctx.fillRect(360, 90, 34, 25);
        ctx.fillStyle = "#eab308"; ctx.fillRect(360, 115, 34, 45);
        const barH = (meter / 100) * 240;
        ctx.fillStyle = "#ffffff"; ctx.fillRect(354, 330 - barH - 3, 46, 6);

        if (state === "rising") {
            ctx.fillStyle = "#00ffcc"; ctx.font = "bold 19px sans-serif"; ctx.textAlign = "center";
            ctx.fillText(banner, 230, 26); ctx.textAlign = "left";
        }
        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Hammer Score: " + score + " | Swings: " + hits;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 8. WHACK-A-MOLE
function initMole() {
    document.getElementById('instructions').innerText = "Tap/Click the moles as fast as they pop up! Golden Moles = +30 pts, Regular = +10 pts. Avoid Bombs (-20 pts)!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="480" height="380"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const holes = [];
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) holes.push({ x: 110 + c * 130, y: 95 + r * 105, state: 0, type: 'normal', timer: 0 });
    }
    let score = 0, timeLeft = 30, mallet = { x: 240, y: 190, swing: 0 };

    secondTimer = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(secondTimer); cancelAnimationFrame(gameLoop);
            alert("Time's Up! Final Whack-a-Mole Score: " + score); initMole();
        }
    }, 1000);

    mouseMoveHandler = (e) => {
        const rect = canvas.getBoundingClientRect();
        mallet.x = e.clientX - rect.left; mallet.y = e.clientY - rect.top;
    };
    mouseDownHandler = (e) => {
        if (e.target !== canvas) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        mallet.x = mx; mallet.y = my; mallet.swing = 10;
        holes.forEach(h => {
            if (h.state === 1 && Math.hypot(mx - h.x, my - (h.y - 12)) < 45) {
                h.state = 0;
                if (h.type === 'bomb') { score = Math.max(0, score - 20); spawnParticles(h.x, h.y - 10, "#ef4444", 24, 5); }
                else if (h.type === 'gold') { score += 30; spawnParticles(h.x, h.y - 10, "#facc15", 22, 4.5); }
                else { score += 10; spawnParticles(h.x, h.y - 10, "#00ffcc", 14, 3.5); }
            }
        });
    };
    document.addEventListener('mousemove', mouseMoveHandler);
    document.addEventListener('mousedown', mouseDownHandler);

    function update() {
        if (Math.random() < 0.045) {
            const empty = holes.filter(h => h.state === 0);
            if (empty.length > 0) {
                const pick = empty[Math.floor(Math.random() * empty.length)];
                pick.state = 1; pick.timer = 55 + Math.random() * 45;
                const roll = Math.random();
                pick.type = roll < 0.18 ? 'bomb' : roll < 0.35 ? 'gold' : 'normal';
            }
        }
        const lawn = ctx.createRadialGradient(240, 190, 40, 240, 190, 300);
        lawn.addColorStop(0, "#22c55e"); lawn.addColorStop(1, "#14532d");
        ctx.fillStyle = lawn; ctx.fillRect(0, 0, 480, 380);

        holes.forEach(h => {
            ctx.fillStyle = "#78350f"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 14, 52, 22, 0, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = "#290e02"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 12, 42, 15, 0, 0, Math.PI*2); ctx.fill();

            if (h.state === 1) {
                h.timer--;
                if (h.timer <= 0) h.state = 0;
                if (h.type === 'bomb') {
                    ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.arc(h.x, h.y - 8, 25, 0, Math.PI*2); ctx.fill();
                    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(h.x, h.y - 33); ctx.lineTo(h.x + 10, h.y - 44); ctx.stroke();
                    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(h.x + 11, h.y - 45, 5, 0, Math.PI*2); ctx.fill();
                } else {
                    ctx.shadowBlur = h.type === 'gold' ? 16 : 0; ctx.shadowColor = "#facc15";
                    ctx.fillStyle = h.type === 'gold' ? "#facc15" : "#92400e";
                    ctx.beginPath(); ctx.arc(h.x, h.y - 6, 26, Math.PI, 0); ctx.fillRect(h.x - 26, h.y - 6, 52, 22); ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(h.x - 9, h.y - 12, 4.5, 0, Math.PI*2); ctx.arc(h.x + 9, h.y - 12, 4.5, 0, Math.PI*2); ctx.fill();
                    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(h.x - 9, h.y - 12, 2.2, 0, Math.PI*2); ctx.arc(h.x + 9, h.y - 12, 2.2, 0, Math.PI*2); ctx.fill();
                    ctx.fillStyle = "#fff"; ctx.fillRect(h.x - 4, h.y + 1, 3.5, 5); ctx.fillRect(h.x + 0.5, h.y + 1, 3.5, 5);
                    ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.ellipse(h.x, h.y - 4, 7, 5, 0, 0, Math.PI*2); ctx.fill();
                }
            }
        });

        if (mallet.swing > 0) mallet.swing--;
        ctx.save(); ctx.translate(mallet.x, mallet.y); ctx.rotate(mallet.swing > 0 ? -0.75 : 0.2);
        ctx.fillStyle = "#d97706"; ctx.fillRect(-4, 0, 8, 38);
        ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.roundRect(-19, -15, 38, 20, 5); ctx.fill();
        ctx.restore();

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Score: " + score + " | Time Left: " + timeLeft + "s";
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 9. ARCHERY
function initArchery() {
    document.getElementById('instructions').innerText = "Touch/Click & hold to aim & draw bowstring, then release to shoot arrows! Bullseye = 100 pts!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="660" height="340"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    let bow = { x: 85, y: 180, angle: 0 };
    let target = { x: 585, y: 170, vy: 1.8, r: 46 };
    let arrows = [], drawing = false, drawPower = 0, score = 0, arrowsLeft = 10;

    mouseMoveHandler = (e) => {
        const rect = canvas.getBoundingClientRect();
        bow.angle = Math.atan2((e.clientY - rect.top) - bow.y, (e.clientX - rect.left) - bow.x);
    };
    mouseDownHandler = (e) => {
        if (e.target === canvas && arrowsLeft > 0) {
            const rect = canvas.getBoundingClientRect();
            bow.angle = Math.atan2((e.clientY - rect.top) - bow.y, (e.clientX - rect.left) - bow.x);
            drawing = true; drawPower = 0;
        }
    };
    mouseUpHandler = () => {
        if (!drawing) return;
        drawing = false;
        const speed = 7 + (drawPower / 100) * 13;
        arrows.push({ x: bow.x, y: bow.y, vx: Math.cos(bow.angle) * speed, vy: Math.sin(bow.angle) * speed, stuck: false });
        arrowsLeft--; drawPower = 0;
    };
    document.addEventListener('mousemove', mouseMoveHandler);
    document.addEventListener('mousedown', mouseDownHandler);
    document.addEventListener('mouseup', mouseUpHandler);

    function update() {
        if (drawing && drawPower < 100) drawPower += 2.2;
        target.y += target.vy;
        if (target.y < 65 || target.y > 275) target.vy *= -1;

        let sky = ctx.createLinearGradient(0, 0, 0, 300);
        sky.addColorStop(0, "#0284c7"); sky.addColorStop(1, "#e0f2fe");
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 660, 300);
        ctx.fillStyle = "#15803d"; ctx.fillRect(0, 300, 660, 40);

        ctx.strokeStyle = "#78350f"; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(target.x, target.y); ctx.lineTo(target.x - 18, 305); ctx.moveTo(target.x, target.y); ctx.lineTo(target.x + 18, 305); ctx.stroke();

        ['#ffffff', '#111827', '#3b82f6', '#ef4444', '#facc15'].forEach((col, i) => {
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(target.x, target.y, target.r - i * 9, 0, Math.PI*2); ctx.fill();
        });

        arrows.forEach(a => {
            if (!a.stuck) {
                a.vy += 0.22; a.x += a.vx; a.y += a.vy;
                const tipX = a.x + Math.cos(Math.atan2(a.vy, a.vx)) * 22;
                const tipY = a.y + Math.sin(Math.atan2(a.vy, a.vx)) * 22;
                if (Math.abs(tipX - target.x) < 14 && Math.abs(tipY - target.y) < target.r) {
                    a.stuck = true; a.offsetY = tipY - target.y;
                    const dist = Math.abs(a.offsetY);
                    if (dist < 10) { score += 100; spawnParticles(target.x, tipY, "#facc15", 22, 4); }
                    else if (dist < 22) { score += 50; spawnParticles(target.x, tipY, "#ef4444", 12, 3); }
                    else score += 20;
                }
            } else { a.y = target.y + a.offsetY; }

            const ang = a.stuck ? 0 : Math.atan2(a.vy, a.vx);
            ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
            ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(20, 0); ctx.stroke();
            ctx.fillStyle = "#ef4444"; ctx.fillRect(-22, -4, 7, 3); ctx.fillRect(-22, 1, 7, 3);
            ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(16, -4.5); ctx.lineTo(16, 4.5); ctx.fill();
            ctx.restore();
        });

        ctx.save(); ctx.translate(bow.x, bow.y); ctx.rotate(bow.angle);
        ctx.strokeStyle = "#78350f"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, 34, -Math.PI/2, Math.PI/2); ctx.stroke();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(drawing ? -drawPower * 0.25 : 0, 0); ctx.lineTo(0, 34); ctx.stroke();
        ctx.restore();

        if (drawing) {
            ctx.fillStyle = "#1e293b"; ctx.fillRect(35, 240, 100, 10);
            ctx.fillStyle = "#00ffcc"; ctx.fillRect(35, 240, drawPower, 10);
        }

        if (arrowsLeft === 0 && arrows.every(a => a.stuck || a.y > 350 || a.x > 670)) {
            setTimeout(() => { alert("Quiver Empty! Final Archery Score: " + score); initArchery(); }, 200);
            return;
        }
        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Archery Score: " + score + " | Arrows Left: " + arrowsLeft;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 10. KNIFE THROWER
function initKnife() {
    document.getElementById('instructions').innerText = "Press SPACEBAR, Action Button, or Tap canvas to throw knives into the spinning log!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="440" height="420"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const log = { x: 220, y: 140, r: 60, angle: 0, speed: 0.035 };
    let stuckKnives = [0, Math.PI], flyingKnife = null, knivesLeft = 7, stage = 1, score = 0;

    function throwKnife() {
        if (flyingKnife || knivesLeft <= 0) return;
        flyingKnife = { x: 220, y: 350, vy: -16 };
        knivesLeft--;
    }

    keyHandler = (e) => { if (e.code === 'Space') { e.preventDefault(); throwKnife(); } };
    mouseDownHandler = (e) => { if (e.target === canvas) throwKnife(); };
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('mousedown', mouseDownHandler);

    function drawKnifeSprite(x, y, ang) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(4, -6); ctx.lineTo(4, 0); ctx.lineTo(-4, 0); ctx.lineTo(-4, -6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#facc15"; ctx.fillRect(-6, 0, 12, 3);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(-4, 3, 8, 15);
        ctx.restore();
    }

    function update() {
        log.angle += log.speed;
        if (stage >= 2) log.speed = 0.035 + Math.sin(Date.now() / 600) * 0.025;
        ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 440, 420);

        if (flyingKnife) {
            flyingKnife.y += flyingKnife.vy;
            if (flyingKnife.y <= log.y + log.r + 18) {
                const hitAngle = (Math.PI / 2 - log.angle) % (Math.PI * 2);
                const normHit = (hitAngle + Math.PI * 2) % (Math.PI * 2);
                const collision = stuckKnives.some(a => Math.abs(((a - normHit + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.24);
                if (collision) {
                    spawnParticles(220, log.y + log.r, "#ef4444", 25, 5);
                    alert("Clashed blades! Game Over! Final Score: " + score);
                    initKnife(); return;
                } else {
                    stuckKnives.push(normHit); score += 50; flyingKnife = null;
                    spawnParticles(220, log.y + log.r, "#fde68a", 14, 3.5);
                    if (knivesLeft === 0) { stage++; knivesLeft = 6 + stage; stuckKnives = [0, 2.1, 4.2]; }
                }
            }
        }

        stuckKnives.forEach(a => {
            const totalAng = log.angle + a;
            drawKnifeSprite(log.x + Math.cos(totalAng) * (log.r + 18), log.y + Math.sin(totalAng) * (log.r + 18), totalAng - Math.PI / 2);
        });

        ctx.save(); ctx.translate(log.x, log.y); ctx.rotate(log.angle);
        ctx.fillStyle = "#451a03"; ctx.beginPath(); ctx.arc(0, 0, log.r, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(0, 0, log.r - 9, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.5;
        [38, 24, 11].forEach(rad => { ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI*2); ctx.stroke(); });
        ctx.restore();

        const ky = flyingKnife ? flyingKnife.y : 355;
        if (knivesLeft > 0 || flyingKnife) drawKnifeSprite(220, ky, 0);

        for (let i = 0; i < knivesLeft; i++) { ctx.fillStyle = "#00ffcc"; ctx.fillRect(25, 375 - i * 16, 24, 6); }

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Stage " + stage + " | Score: " + score + " | Knives Left: " + knivesLeft;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 11. KING OF THE HILL
function initKoth() {
    document.getElementById('instructions').innerText = "Arrow Keys, WASD, or D-Pad to ram! Knock all red rivals off the floating island to rule the hill!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="500" height="400"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const arena = { x: 250, y: 200, r: 165 };
    let player = { x: 250, y: 200, vx: 0, vy: 0, r: 18 };
    let bots = [], keys = {}, wave = 1, score = 0;

    function spawnWave(num) {
        bots = [];
        for (let i = 0; i < num; i++) {
            const ang = (i / num) * Math.PI * 2;
            bots.push({ x: arena.x + Math.cos(ang) * 115, y: arena.y + Math.sin(ang) * 115, vx: 0, vy: 0, r: 17 });
        }
    }
    spawnWave(3);

    keyHandler = (e) => { if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault(); keys[e.key.toLowerCase()] = true; };
    keyUpHandler = (e) => keys[e.key.toLowerCase()] = false;
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('keyup', keyUpHandler);

    function collideCircles(a, b, bounce = 1.45) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < a.r + b.r && dist > 0) {
            const nx = dx / dist, ny = dy / dist;
            const overlap = (a.r + b.r - dist) / 2;
            a.x -= nx * overlap; a.y -= ny * overlap;
            b.x += nx * overlap; b.y += ny * overlap;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
                const imp = -(1 + bounce) * velAlongNormal / 2;
                a.vx -= imp * nx; a.vy -= imp * ny;
                b.vx += imp * nx; b.vy += imp * ny;
                spawnParticles((a.x + b.x)/2, (a.y + b.y)/2, "#facc15", 10, 3.5);
            }
        }
    }

    function update() {
        const accel = 0.48;
        if (keys['w'] || keys['arrowup']) player.vy -= accel;
        if (keys['s'] || keys['arrowdown']) player.vy += accel;
        if (keys['a'] || keys['arrowleft']) player.vx -= accel;
        if (keys['d'] || keys['arrowright']) player.vx += accel;

        player.x += player.vx; player.y += player.vy;
        player.vx *= 0.92; player.vy *= 0.92;

        bots.forEach(b => {
            const ang = Math.atan2(player.y - b.y, player.x - b.x);
            b.vx += Math.cos(ang) * 0.34; b.vy += Math.sin(ang) * 0.34;
            b.x += b.vx; b.y += b.vy;
            b.vx *= 0.92; b.vy *= 0.92;
            collideCircles(player, b, 1.6);
        });

        for (let i = 0; i < bots.length; i++) {
            for (let j = i + 1; j < bots.length; j++) collideCircles(bots[i], bots[j], 1.2);
        }

        bots = bots.filter(b => {
            if (Math.hypot(b.x - arena.x, b.y - arena.y) > arena.r + 5) {
                score += 100; spawnParticles(b.x, b.y, "#ef4444", 22, 4.5);
                return false;
            }
            return true;
        });
        if (bots.length === 0) { wave++; spawnWave(Math.min(7, wave + 2)); }

        if (Math.hypot(player.x - arena.x, player.y - arena.y) > arena.r + 5) {
            alert("Knocked off the hill! Final Score: " + score); initKoth(); return;
        }

        ctx.fillStyle = "#070b14"; ctx.fillRect(0, 0, 500, 400);
        ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(arena.x, arena.y + 16, arena.r, 0, Math.PI*2); ctx.fill();
        const stone = ctx.createRadialGradient(arena.x, arena.y, 20, arena.x, arena.y, arena.r);
        stone.addColorStop(0, "#64748b"); stone.addColorStop(1, "#334155");
        ctx.fillStyle = stone; ctx.beginPath(); ctx.arc(arena.x, arena.y, arena.r, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3; ctx.stroke();

        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(arena.x, arena.y, 45, 0, Math.PI*2); ctx.stroke();

        bots.forEach(b => {
            ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2); ctx.fill();
            ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(b.x - 5, b.y - 3, 3, 0, Math.PI*2); ctx.arc(b.x + 5, b.y - 3, 3, 0, Math.PI*2); ctx.fill();
        });

        ctx.shadowBlur = 14; ctx.shadowColor = "#00ffcc";
        ctx.fillStyle = "#00ffcc"; ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#facc15";
        ctx.beginPath(); ctx.moveTo(player.x - 10, player.y - 16); ctx.lineTo(player.x - 5, player.y - 26); ctx.lineTo(player.x, player.y - 18); ctx.lineTo(player.x + 5, player.y - 26); ctx.lineTo(player.x + 10, player.y - 16); ctx.fill();

        updateAndDrawParticles(ctx);
        document.getElementById('score-board').innerText = "Wave " + wave + " | Score: " + score + " | Rivals Left: " + bots.length;
        gameLoop = requestAnimationFrame(update);
    }
    update();
}

// 12. FRUIT NINJA
function initFruit() {
    document.getElementById('instructions').innerText = "Swipe your finger or mouse across flying fruit to slice them! Avoid black bombs! (3 missed fruits = Game Over)";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="620" height="380"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    let fruits = [], halves = [], trail = [], splatters = [];
    let slicing = false, score = 0, misses = 0, spawnTimer = 0, isGameOver = false;
    const fruitTypes = [
        { outer: '#16a34a', inner: '#ef4444', r: 25 },
        { outer: '#f97316', inner: '#fdba74', r: 21 },
        { outer: '#facc15', inner: '#fef08a', r: 20 },
        { outer: '#9333ea', inner: '#d8b4fe', r: 19 }
    ];

    function triggerGameOver(message) {
        if (isGameOver) return;
        isGameOver = true;
        slicing = false;
        cancelAnimationFrame(gameLoop);
        setTimeout(() => {
            alert(message);
            loadGame('fruit');
        }, 50);
    }

    mouseDownHandler = (e) => { if (!isGameOver && e.target === canvas) slicing = true; };
    mouseUpHandler = () => { slicing = false; trail = []; };
    mouseMoveHandler = (e) => {
        if (isGameOver) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        if (!slicing) return;
        trail.push({ x: mx, y: my, life: 12 });

        fruits = fruits.filter(f => {
            if (Math.hypot(mx - f.x, my - f.y) < f.r + 12) {
                if (f.bomb) {
                    triggerGameOver("BOOM! Game Over! Final Score: " + score);
                    return false;
                }
                score += 10;
                splatters.push({ x: f.x, y: f.y, color: f.inner, alpha: 0.45, r: f.r * 1.4 });
                spawnParticles(f.x, f.y, f.inner, 18, 4.5);
                halves.push({ x: f.x - 8, y: f.y, vx: f.vx - 2.2, vy: f.vy, color: f.inner, outer: f.outer, r: f.r });
                halves.push({ x: f.x + 8, y: f.y, vx: f.vx + 2.2, vy: f.vy, color: f.inner, outer: f.outer, r: f.r });
                return false;
            }
            return true;
        });
    };
    document.addEventListener('mousedown', mouseDownHandler);
    document.addEventListener('mouseup', mouseUpHandler);
    document.addEventListener('mousemove', mouseMoveHandler);

    function spawnItem() {
        const isBomb = Math.random() < 0.2;
        const type = fruitTypes[Math.floor(Math.random() * fruitTypes.length)];
        fruits.push({
            x: 100 + Math.random() * 420, y: 390,
            vx: (Math.random() - 0.5) * 4, vy: -(10.5 + Math.random() * 3),
            bomb: isBomb, outer: isBomb ? '#111827' : type.outer,
            inner: isBomb ? '#ef4444' : type.inner, r: isBomb ? 21 : type.r
        });
    }

    function update() {
        if (isGameOver) return;

        spawnTimer++;
        if (spawnTimer % 52 === 0) spawnItem();

        ctx.fillStyle = "#291d18"; ctx.fillRect(0, 0, 620, 380);
        ctx.strokeStyle = "#3f2e26"; ctx.lineWidth = 2;
        for (let y = 0; y < 380; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(620, y); ctx.stroke(); }

        splatters = splatters.filter(s => {
            s.alpha -= 0.004;
            ctx.globalAlpha = Math.max(0, s.alpha);
            ctx.fillStyle = s.color;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2); ctx.fill();
            ctx.globalAlpha = 1;
            return s.alpha > 0;
        });

        fruits = fruits.filter(f => {
            if (isGameOver) return false;
            f.vy += 0.24; f.x += f.vx; f.y += f.vy;
            ctx.fillStyle = f.outer; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI*2); ctx.fill();
            if (f.bomb) {
                ctx.strokeStyle = "#f97316"; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(f.x, f.y - f.r); ctx.lineTo(f.x + 8, f.y - f.r - 10); ctx.stroke();
                ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(f.x + 9, f.y - f.r - 11, 4, 0, Math.PI*2); ctx.fill();
            } else {
                ctx.fillStyle = f.inner; ctx.beginPath(); ctx.arc(f.x, f.y, f.r - 4.5, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.arc(f.x - 6, f.y - 6, 4, 0, Math.PI*2); ctx.fill();
            }
            if (f.y > 410 && f.vy > 0) {
                if (!f.bomb) {
                    misses++;
                    if (misses >= 3) {
                        document.getElementById('score-board').innerText = "Fruit Score: " + score + " | Missed: 3 / 3";
                        triggerGameOver("Game Over! You dropped 3 fruits! Final Score: " + score);
                        return false;
                    }
                }
                return false;
            }
            return true;
        });

        halves = halves.filter(h => {
            h.vy += 0.28; h.x += h.vx; h.y += h.vy;
            ctx.fillStyle = h.outer; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI); ctx.fill();
            ctx.fillStyle = h.color; ctx.beginPath(); ctx.arc(h.x, h.y, h.r - 4, 0, Math.PI); ctx.fill();
            return h.y < 410;
        });

        trail = trail.filter(t => { t.life--; return t.life > 0; });
        if (trail.length > 1) {
            ctx.shadowBlur = 15; ctx.shadowColor = "#00ffcc";
            ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo(trail[0].x, trail[0].y);
            trail.forEach(t => ctx.lineTo(t.x, t.y)); ctx.stroke();
            ctx.shadowBlur = 0;
        }

        updateAndDrawParticles(ctx);
        if (!isGameOver) {
            document.getElementById('score-board').innerText = "Fruit Score: " + score + " | Missed: " + misses + " / 3";
            gameLoop = requestAnimationFrame(update);
        }
    }
    update();
}

// 13. ZOMBIE SHOOTER (FIXED GAME OVER & CLEAN RESTART)
function initZombie() {
    document.getElementById('instructions').innerText = "WASD/D-Pad: Move | Tap or Click on arena: Aim & Shoot!";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="600" height="400"></canvas>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    let player = { x: 300, y: 200, r: 15, hp: 100, angle: 0, flash: 0 };
    let mouse = { x: 300, y: 200 };
    let keys = {}, bullets = [], zombies = [], score = 0, spawnTimer = 0, isGameOver = false;

    function triggerGameOver(message) {
        if (isGameOver) return;
        isGameOver = true;
        cancelAnimationFrame(gameLoop);
        setTimeout(() => {
            alert(message);
            loadGame('zombie');
        }, 50);
    }

    keyHandler = (e) => keys[e.key.toLowerCase()] = true;
    keyUpHandler = (e) => keys[e.key.toLowerCase()] = false;
    mouseMoveHandler = (e) => {
        if (isGameOver) return;
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top;
    };
    mouseDownHandler = (e) => {
        if (isGameOver || e.target !== canvas) return;
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top;
        const ang = Math.atan2(mouse.y - player.y, mouse.x - player.x);
        player.flash = 4;
        bullets.push({ x: player.x + Math.cos(ang)*22, y: player.y + Math.sin(ang)*22, vx: Math.cos(ang)*10, vy: Math.sin(ang)*10 });
    };
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('keyup', keyUpHandler);
    document.addEventListener('mousemove', mouseMoveHandler);
    document.addEventListener('mousedown', mouseDownHandler);

    function spawnZombie() {
        const edge = Math.floor(Math.random() * 4);
        let x, y;
        if (edge === 0) { x = Math.random()*600; y = -20; }
        else if (edge === 1) { x = 620; y = Math.random()*400; }
        else if (edge === 2) { x = Math.random()*600; y = 420; }
        else { x = -20; y = Math.random()*400; }
        zombies.push({ x, y, r: 15, speed: 1.1 + Math.random()*0.9, hp: 2 });
    }

    function update() {
        if (isGameOver) return;

        if (keys['w'] || keys['arrowup']) player.y = Math.max(15, player.y - 3.5);
        if (keys['s'] || keys['arrowdown']) player.y = Math.min(385, player.y + 3.5);
        if (keys['a'] || keys['arrowleft']) player.x = Math.max(15, player.x - 3.5);
        if (keys['d'] || keys['arrowright']) player.x = Math.min(585, player.x + 3.5);
        player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

        spawnTimer++;
        if (spawnTimer % 55 === 0) spawnZombie();

        ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, 600, 400);
        ctx.strokeStyle = "#1e293b";
        for(let i=0; i<600; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,400); ctx.stroke(); }
        for(let j=0; j<400; j+=40) { ctx.beginPath(); ctx.moveTo(0,j); ctx.lineTo(600,j); ctx.stroke(); }

        ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(player.angle);
        const beam = ctx.createRadialGradient(0, 0, 10, 0, 0, 220);
        beam.addColorStop(0, "rgba(254, 240, 138, 0.22)");
        beam.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 220, -0.35, 0.35); ctx.closePath(); ctx.fill();
        ctx.restore();

        bullets = bullets.filter(b => {
            b.x += b.vx; b.y += b.vy;
            ctx.shadowBlur = 10; ctx.shadowColor = "#facc15";
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI*2); ctx.fill();
            ctx.shadowBlur = 0;
            return b.x > 0 && b.x < 600 && b.y > 0 && b.y < 400;
        });

        zombies = zombies.filter(z => {
            if (isGameOver) return false;
            const ang = Math.atan2(player.y - z.y, player.x - z.x);
            z.x += Math.cos(ang) * z.speed; z.y += Math.sin(ang) * z.speed;
            for (let i = bullets.length - 1; i >= 0; i--) {
                if (Math.hypot(bullets[i].x - z.x, bullets[i].y - z.y) < z.r + 4) {
                    bullets.splice(i, 1); z.hp--;
                    spawnParticles(z.x, z.y, "#22c55e", 10, 3);
                    if (z.hp <= 0) { score += 20; spawnParticles(z.x, z.y, "#16a34a", 18, 4.5); return false; }
                }
            }
            if (Math.hypot(player.x - z.x, player.y - z.y) < player.r + z.r) {
                player.hp -= 0.6;
                if (player.hp <= 0) {
                    player.hp = 0;
                    document.getElementById('score-board').innerText = "Zombies Score: " + score + " | HP: 0%";
                    triggerGameOver("Overrun by Zombies! Final Score: " + score);
                    return false;
                }
            }
            ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(ang);
            ctx.fillStyle = "#15803d"; ctx.fillRect(4, -12, 15, 5); ctx.fillRect(4, 7, 15, 5);
            ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = "#ef4444"; ctx.fillRect(6, -6, 4, 4); ctx.fillRect(6, 2, 4, 4);
            ctx.restore();
            return true;
        });

        ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(player.angle);
        ctx.fillStyle = "#94a3b8"; ctx.fillRect(8, -3, 18, 6);
        if (player.flash > 0) {
            player.flash--;
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(28, 0, 9, 0, Math.PI*2); ctx.fill();
        }
        ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(0, 0, player.r, 0, Math.PI*2); ctx.fill();
        ctx.restore();

        ctx.fillStyle = "#333"; ctx.fillRect(15, 15, 150, 14);
        ctx.fillStyle = player.hp > 35 ? "#22c55e" : "#ef4444"; ctx.fillRect(15, 15, Math.max(0, player.hp * 1.5), 14);

        updateAndDrawParticles(ctx);
        if (!isGameOver) {
            document.getElementById('score-board').innerText = "Zombies Score: " + score + " | HP: " + Math.ceil(player.hp) + "%";
            gameLoop = requestAnimationFrame(update);
        }
    }
    update();
}

// 14. SHIP BATTLE
function initBattleship() {
    document.getElementById('instructions').innerText = "Tap/Click squares on the Enemy Radar to fire torpedoes and sink all 3 enemy ships!";
    document.getElementById('play-area').innerHTML = '<div class="bs-container"><div><h3>Your Fleet</h3><div id="player-grid" class="bs-grid"></div></div><div><h3>Enemy Radar</h3><div id="enemy-grid" class="bs-grid"></div></div></div>';

    const size = 8, shipLengths = [4, 3, 2];
    let playerBoard = Array.from({length: size}, () => Array(size).fill(0));
    let enemyBoard = Array.from({length: size}, () => Array(size).fill(0));
    let playerShots = Array.from({length: size}, () => Array(size).fill(0));
    let enemyShots = Array.from({length: size}, () => Array(size).fill(0));
    let playerHits = 0, enemyHits = 0;
    const totalShipCells = 9;

    function placeShips(board) {
        shipLengths.forEach(len => {
            let placed = false;
            while (!placed) {
                const horiz = Math.random() < 0.5;
                const r = Math.floor(Math.random() * (horiz ? size : size - len + 1));
                const c = Math.floor(Math.random() * (horiz ? size - len + 1 : size));
                let clear = true;
                for (let i = 0; i < len; i++) {
                    if (board[r + (horiz ? 0 : i)][c + (horiz ? i : 0)] !== 0) clear = false;
                }
                if (clear) {
                    for (let i = 0; i < len; i++) board[r + (horiz ? 0 : i)][c + (horiz ? i : 0)] = 1;
                    placed = true;
                }
            }
        });
    }
    placeShips(playerBoard); placeShips(enemyBoard);

    function renderGrids() {
        const pGrid = document.getElementById('player-grid');
        const eGrid = document.getElementById('enemy-grid');
        pGrid.innerHTML = ''; eGrid.innerHTML = '';

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const pCell = document.createElement('div');
                pCell.className = 'bs-cell';
                pCell.style.background = (r + c) % 2 === 0 ? '#0c4a6e' : '#075985';
                if (playerBoard[r][c] === 1) { pCell.style.background = '#475569'; pCell.style.boxShadow = 'inset 0 0 6px #94a3b8'; }
                if (enemyShots[r][c] === 1) { pCell.innerText = '•'; pCell.style.color = '#7dd3fc'; }
                if (enemyShots[r][c] === 2) { pCell.innerText = 'X'; pCell.style.color = '#fff'; pCell.style.background = '#dc2626'; }
                pGrid.appendChild(pCell);

                const eCell = document.createElement('div');
                eCell.className = 'bs-cell';
                eCell.style.background = (r + c) % 2 === 0 ? '#0c4a6e' : '#075985';
                if (playerShots[r][c] === 1) { eCell.innerText = '•'; eCell.style.color = '#7dd3fc'; }
                if (playerShots[r][c] === 2) { eCell.innerText = 'X'; eCell.style.color = '#fff'; eCell.style.background = '#dc2626'; eCell.style.boxShadow = '0 0 10px #ef4444'; }
                eCell.onclick = () => fireTorpedo(r, c);
                eGrid.appendChild(eCell);
            }
        }
        document.getElementById('score-board').innerText = "Hits: You " + playerHits + "/" + totalShipCells + " | Enemy " + enemyHits + "/" + totalShipCells;
    }

    function fireTorpedo(r, c) {
        if (playerShots[r][c] !== 0) return;
        if (enemyBoard[r][c] === 1) { playerShots[r][c] = 2; playerHits++; }
        else { playerShots[r][c] = 1; }

        if (playerHits === totalShipCells) {
            renderGrids();
            setTimeout(() => { alert("Victory! You sank the entire enemy fleet!"); initBattleship(); }, 100);
            return;
        }
        let er, ec;
        do { er = Math.floor(Math.random()*size); ec = Math.floor(Math.random()*size); } while (enemyShots[er][ec] !== 0);
        if (playerBoard[er][ec] === 1) { enemyShots[er][ec] = 2; enemyHits++; }
        else { enemyShots[er][ec] = 1; }

        renderGrids();
        if (enemyHits === totalShipCells) {
            setTimeout(() => { alert("Defeat! The enemy sank all your ships!"); initBattleship(); }, 100);
        }
    }
    renderGrids();
}

// 15. HANGMAN
function initHangman() {
    const words = ["JAVASCRIPT", "PYTHON", "ARCADE", "GALAXY", "ASTRONAUT", "PYRAMID", "VOLCANO", "DOLPHIN", "KEYBOARD", "CHAMPION"];
    const secret = words[Math.floor(Math.random() * words.length)];
    let guessed = [], wrong = 0;

    document.getElementById('instructions').innerText = "Guess the secret word before the stickman is complete! (6 mistakes allowed)";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="220" height="220"></canvas><div id="word-display"></div><div class="keyboard" id="kb"></div>';
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    function drawGallows() {
        ctx.fillStyle = "#090d16"; ctx.fillRect(0, 0, 220, 220);
        ctx.shadowBlur = 12; ctx.shadowColor = "#00ffcc";
        ctx.strokeStyle = "#00ffcc"; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(20, 200); ctx.lineTo(140, 200); ctx.moveTo(50, 200); ctx.lineTo(50, 20); ctx.lineTo(140, 20); ctx.lineTo(140, 45); ctx.stroke();

        ctx.shadowColor = "#ff2a85"; ctx.strokeStyle = "#ff2a85";
        if (wrong >= 1) { ctx.beginPath(); ctx.arc(140, 62, 17, 0, Math.PI*2); ctx.stroke(); }
        if (wrong >= 2) { ctx.beginPath(); ctx.moveTo(140, 79); ctx.lineTo(140, 135); ctx.stroke(); }
        if (wrong >= 3) { ctx.beginPath(); ctx.moveTo(140, 92); ctx.lineTo(115, 118); ctx.stroke(); }
        if (wrong >= 4) { ctx.beginPath(); ctx.moveTo(140, 92); ctx.lineTo(165, 118); ctx.stroke(); }
        if (wrong >= 5) { ctx.beginPath(); ctx.moveTo(140, 135); ctx.lineTo(120, 170); ctx.stroke(); }
        if (wrong >= 6) { ctx.beginPath(); ctx.moveTo(140, 135); ctx.lineTo(160, 170); ctx.stroke(); }
        ctx.shadowBlur = 0;
    }

    function updateDisplay() {
        drawGallows();
        const display = secret.split('').map(l => guessed.includes(l) ? l : '_').join(' ');
        document.getElementById('word-display').innerText = display;
        document.getElementById('score-board').innerText = "Mistakes: " + wrong + " / 6";
        if (!display.includes('_')) setTimeout(() => { alert("You guessed it: " + secret); initHangman(); }, 150);
        else if (wrong >= 6) setTimeout(() => { alert("Out of guesses! The word was: " + secret); initHangman(); }, 150);
    }

    const kb = document.getElementById('kb');
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('').forEach(letter => {
        const btn = document.createElement('button');
        btn.className = 'key-btn'; btn.innerText = letter;
        btn.onclick = () => {
            btn.disabled = true; guessed.push(letter);
            if (!secret.includes(letter)) wrong++;
            updateDisplay();
        };
        kb.appendChild(btn);
    });
    updateDisplay();
}

// 16. CHECKERS
function initCheckers() {
    document.getElementById('instructions').innerText = "2-Player Checkers: Tap a piece, then tap a diagonal dark square to move or jump over an opponent.";
    document.getElementById('play-area').innerHTML = '<div id="checkers-board" class="board-grid"></div>';

    let board = Array.from({length: 8}, (_, r) => Array.from({length: 8}, (_, c) => {
        if ((r + c) % 2 === 1) { if (r < 3) return -1; if (r > 4) return 1; }
        return 0;
    }));
    let selected = null, turn = 1;

    function render() {
        const container = document.getElementById('checkers-board');
        container.innerHTML = '';
        document.getElementById('score-board').innerText = (turn === 1 ? "Red's Turn" : "Black's Turn");
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const sq = document.createElement('div');
                sq.className = 'square ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
                if (selected && selected.r === r && selected.c === c) sq.classList.add('selected');
                const val = board[r][c];
                if (val !== 0) {
                    const piece = document.createElement('div');
                    piece.className = 'checker-piece ' + (val > 0 ? 'checker-red' : 'checker-black');
                    if (Math.abs(val) === 2) piece.innerText = 'K';
                    sq.appendChild(piece);
                }
                sq.onclick = () => {
                    if (val !== 0 && Math.sign(val) === turn) { selected = {r, c}; }
                    else if (selected && val === 0 && (r + c) % 2 === 1) {
                        const dr = r - selected.r, dc = c - selected.c;
                        const pieceVal = board[selected.r][selected.c];
                        const forwardOk = pieceVal === 2 || pieceVal === -2 || (turn === 1 && dr < 0) || (turn === -1 && dr > 0);
                        if (forwardOk && Math.abs(dr) === 1 && Math.abs(dc) === 1) { movePiece(selected.r, selected.c, r, c); }
                        else if (forwardOk && Math.abs(dr) === 2 && Math.abs(dc) === 2) {
                            const midR = selected.r + dr/2, midC = selected.c + dc/2;
                            if (Math.sign(board[midR][midC]) === -turn) { board[midR][midC] = 0; movePiece(selected.r, selected.c, r, c); }
                        }
                    }
                    render();
                };
                container.appendChild(sq);
            }
        }
    }

    function movePiece(r1, c1, r2, c2) {
        let p = board[r1][c1];
        if (p === 1 && r2 === 0) p = 2;
        if (p === -1 && r2 === 7) p = -2;
        board[r2][c2] = p; board[r1][c1] = 0;
        selected = null; turn *= -1;
    }
    render();
}

// 17. CHESS (FULL LEGAL MOVES, CHECK/CHECKMATE DETECTION, PROMOTION & HIGHLIGHTED TARGETS)
function initChess() {
    document.getElementById('instructions').innerText = "2-Player Chess: Tap a piece of your color to see legal moves (dots = move, red border = capture).";
    document.getElementById('play-area').innerHTML = '<canvas id="canvas" width="1" height="1" style="display:none;"></canvas><div id="chess-board" class="board-grid"></div>';

    // Uppercase = White, Lowercase = Black
    let board = [
        ['r','n','b','q','k','b','n','r'],
        ['p','p','p','p','p','p','p','p'],
        ['','','','','','','',''],
        ['','','','','','','',''],
        ['','','','','','','',''],
        ['','','','','','','',''],
        ['P','P','P','P','P','P','P','P'],
        ['R','N','B','Q','K','B','N','R']
    ];

    const glyphs = {
        'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
        'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟'
    };

    let selected = null;
    let legalTargets = [];
    let turn = 'w'; // 'w' = White, 'b' = Black
    let gameOver = false;

    function pieceColor(p) {
        if (!p) return null;
        return p === p.toUpperCase() ? 'w' : 'b';
    }

    function inBounds(r, c) {
        return r >= 0 && r < 8 && c >= 0 && c < 8;
    }

    // Raw pseudo-legal moves for piece at (r, c)
    function getPseudoMoves(b, r, c) {
        const p = b[r][c];
        if (!p) return [];
        const col = pieceColor(p);
        const type = p.toLowerCase();
        const moves = [];

        const addSlide = (dirs) => {
            for (const [dr, dc] of dirs) {
                let nr = r + dr, nc = c + dc;
                while (inBounds(nr, nc)) {
                    const target = b[nr][nc];
                    if (!target) {
                        moves.push({ r: nr, c: nc });
                    } else {
                        if (pieceColor(target) !== col) moves.push({ r: nr, c: nc });
                        break;
                    }
                    nr += dr; nc += dc;
                }
            }
        };

        if (type === 'p') {
            const dir = col === 'w' ? -1 : 1;
            const startRow = col === 'w' ? 6 : 1;
            // Forward 1
            if (inBounds(r + dir, c) && !b[r + dir][c]) {
                moves.push({ r: r + dir, c: c });
                // Forward 2 from starting rank
                if (r === startRow && !b[r + dir * 2][c]) {
                    moves.push({ r: r + dir * 2, c: c });
                }
            }
            // Diagonal captures
            for (const dc of [-1, 1]) {
                const nr = r + dir, nc = c + dc;
                if (inBounds(nr, nc) && b[nr][nc] && pieceColor(b[nr][nc]) !== col) {
                    moves.push({ r: nr, c: nc });
                }
            }
        } else if (type === 'n') {
            const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
            for (const [dr, dc] of jumps) {
                const nr = r + dr, nc = c + dc;
                if (inBounds(nr, nc) && pieceColor(b[nr][nc]) !== col) {
                    moves.push({ r: nr, c: nc });
                }
            }
        } else if (type === 'b') {
            addSlide([[-1,-1],[-1,1],[1,-1],[1,1]]);
        } else if (type === 'r') {
            addSlide([[-1,0],[1,0],[0,-1],[0,1]]);
        } else if (type === 'q') {
            addSlide([[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]);
        } else if (type === 'k') {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr === 0 && dc === 0) continue;
                    const nr = r + dr, nc = c + dc;
                    if (inBounds(nr, nc) && pieceColor(b[nr][nc]) !== col) {
                        moves.push({ r: nr, c: nc });
                    }
                }
            }
        }
        return moves;
    }

    function isKingInCheck(b, color) {
        let kr = -1, kc = -1;
        const kingChar = color === 'w' ? 'K' : 'k';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (b[r][c] === kingChar) { kr = r; kc = c; break; }
            }
        }
        if (kr === -1) return true;
        const enemy = color === 'w' ? 'b' : 'w';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (pieceColor(b[r][c]) === enemy) {
                    const attacks = getPseudoMoves(b, r, c);
                    if (attacks.some(m => m.r === kr && m.c === kc)) return true;
                }
            }
        }
        return false;
    }

    // Filter out moves that leave own king in check
    function getLegalMoves(r, c) {
        const col = pieceColor(board[r][c]);
        if (!col) return [];
        const pseudo = getPseudoMoves(board, r, c);
        return pseudo.filter(m => {
            const copy = board.map(row => row.slice());
            copy[m.r][m.c] = copy[r][c];
            copy[r][c] = '';
            return !isKingInCheck(copy, col);
        });
    }

    function hasAnyLegalMove(color) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (pieceColor(board[r][c]) === color && getLegalMoves(r, c).length > 0) {
                    return true;
                }
            }
        }
        return false;
    }

    function render() {
        const container = document.getElementById('chess-board');
        container.innerHTML = '';

        const inCheck = isKingInCheck(board, turn);
        const anyMove = hasAnyLegalMove(turn);
        const turnName = turn === 'w' ? "White" : "Black";

        if (!anyMove && !gameOver) {
            gameOver = true;
            if (inCheck) {
                const winner = turn === 'w' ? "Black" : "White";
                document.getElementById('score-board').innerText = "Checkmate! " + winner + " Wins!";
                setTimeout(() => { alert("Checkmate! " + winner + " wins the game!"); initChess(); }, 150);
            } else {
                document.getElementById('score-board').innerText = "Stalemate! Draw Game!";
                setTimeout(() => { alert("Stalemate! The game is a draw."); initChess(); }, 150);
            }
        } else if (!gameOver) {
            document.getElementById('score-board').innerText = turnName + "'s Turn" + (inCheck ? " (CHECK!)" : "");
        }

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const sq = document.createElement('div');
                sq.className = 'square ' + ((r + c) % 2 === 0 ? 'light' : 'dark');

                if (selected && selected.r === r && selected.c === c) {
                    sq.classList.add('selected');
                }

                const isTarget = legalTargets.some(m => m.r === r && m.c === c);
                if (isTarget) {
                    sq.classList.add(board[r][c] ? 'valid-capture' : 'valid-move');
                }

                const piece = board[r][c];
                if (piece) {
                    sq.innerText = glyphs[piece];
                    // Crisp styling so White and Black pieces are always distinct
                    if (pieceColor(piece) === 'w') {
                        sq.style.color = '#ffffff';
                        sq.style.textShadow = '0 1px 3px #000, 0 0 2px #000';
                    } else {
                        sq.style.color = '#111827';
                        sq.style.textShadow = '0 1px 1px rgba(255,255,255,0.4)';
                    }
                }

                sq.onclick = () => {
                    if (gameOver) return;
                    const clickedColor = pieceColor(board[r][c]);

                    // Select own piece
                    if (clickedColor === turn) {
                        selected = { r, c };
                        legalTargets = getLegalMoves(r, c);
                        render();
                        return;
                    }

                    // Execute legal move
                    if (selected && isTarget) {
                        let movingPiece = board[selected.r][selected.c];
                        // Auto-promote pawn to Queen at final rank
                        if (movingPiece === 'P' && r === 0) movingPiece = 'Q';
                        if (movingPiece === 'p' && r === 7) movingPiece = 'q';

                        board[r][c] = movingPiece;
                        board[selected.r][selected.c] = '';
                        selected = null;
                        legalTargets = [];
                        turn = turn === 'w' ? 'b' : 'w';
                        render();
                        return;
                    }

                    // Deselect on invalid square
                    selected = null;
                    legalTargets = [];
                    render();
                };
                container.appendChild(sq);
            }
        }
    }
    render();
}

// 18. WORD SPY (CUSTOM PLAYER NAMES + MOBILE TOUCHSCREEN + PASS-AND-PLAY)
function initWordSpy() {
    document.getElementById('instructions').innerText = "Enter player names, pass the device around so each player secretly sees their word, give 1-sentence clues, and vote out the Spy!";
    document.getElementById('score-board').innerText = "Word Spy — Custom Names & Mobile Party Mode";

    const wordPairs = [
        { citizen: "COFFEE", spy: "TEA", category: "Drinks" },
        { citizen: "GUITAR", spy: "VIOLIN", category: "Music" },
        { citizen: "LION", spy: "TIGER", category: "Animals" },
        { citizen: "PIZZA", spy: "BURGER", category: "Food" },
        { citizen: "AIRPLANE", spy: "HELICOPTER", category: "Transport" },
        { citizen: "BASKETBALL", spy: "VOLLEYBALL", category: "Sports" },
        { citizen: "SNOW", spy: "RAIN", category: "Weather" },
        { citizen: "DOCTOR", spy: "NURSE", category: "Jobs" },
        { citizen: "APPLE", spy: "PEAR", category: "Fruits" },
        { citizen: "SWIMMING POOL", spy: "BEACH", category: "Places" },
        { citizen: "LAPTOP", spy: "TABLET", category: "Tech" },
        { citizen: "SUNGLASSES", spy: "EYEGLASSES", category: "Accessories" },
        { citizen: "CHESS", spy: "CHECKERS", category: "Board Games" },
        { citizen: "OCEAN", spy: "RIVER", category: "Nature" },
        { citizen: "ICE CREAM", spy: "CAKE", category: "Desserts" },
        { citizen: "BICYCLE", spy: "MOTORCYCLE", category: "Vehicles" }
    ];

    let totalPlayers = 4;
    let spyCount = 1;
    let customNames = ["", "", "", "", "", "", "", "", "", "", "", ""];
    let players = [];
    let currentTurn = 0;
    let currentPair = null;
    let screenState = "setup";

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function buzz(ms = 35) {
        if (navigator.vibrate) navigator.vibrate(ms);
    }

    function bindTap(el, fn) {
        if (!el) return;
        let touched = false;
        el.addEventListener('touchend', (e) => {
            e.preventDefault();
            touched = true;
            buzz(30);
            fn(e);
        }, { passive: false });
        el.addEventListener('click', (e) => {
            if (touched) { touched = false; return; }
            fn(e);
        });
    }

    function saveTypedNames() {
        for (let i = 0; i < totalPlayers; i++) {
            const inp = document.getElementById('ws-name-' + i);
            if (inp) customNames[i] = inp.value;
        }
    }

    function startRound() {
        saveTypedNames();
        currentPair = wordPairs[Math.floor(Math.random() * wordPairs.length)];
        const spyIndices = new Set();
        while (spyIndices.size < spyCount) {
            spyIndices.add(Math.floor(Math.random() * totalPlayers));
        }

        players = Array.from({ length: totalPlayers }, (_, i) => {
            const trimmed = (customNames[i] || "").trim();
            return {
                id: i + 1,
                name: trimmed !== "" ? trimmed : "Player " + (i + 1),
                isSpy: spyIndices.has(i),
                word: spyIndices.has(i) ? currentPair.spy : currentPair.citizen,
                eliminated: false
            };
        });

        currentTurn = 0;
        screenState = "pass";
        render();
    }

    function render() {
        const area = document.getElementById('play-area');

        if (screenState === "setup") {
            let nameInputsHtml = "";
            for (let i = 0; i < totalPlayers; i++) {
                nameInputsHtml += `
                    <input
                        type="text"
                        id="ws-name-${i}"
                        maxlength="18"
                        placeholder="Player ${i + 1}"
                        value="${escapeHtml(customNames[i] || "")}"
                        style="width:100%; padding:10px 12px; font-size:15px; border-radius:10px; border:2px solid #334155; background:#1e293b; color:#fff; outline:none;"
                    />
                `;
            }

            area.innerHTML = `
                <div style="max-width:480px; margin:12px auto; padding:20px 16px; background:#0f172a; border:2px solid #00ffcc; border-radius:14px; touch-action:manipulation;">
                    <h2 style="color:#00ffcc; margin-top:0; font-size:22px;">Party Setup</h2>
                    <div style="display:flex; justify-content:space-around; flex-wrap:wrap; gap:14px; margin:14px 0;">
                        <div>
                            <div style="font-size:14px; color:#cbd5e1;">Players: <strong style="color:#00ffcc; font-size:22px;">${totalPlayers}</strong></div>
                            <div style="display:flex; justify-content:center; gap:12px; margin-top:8px;">
                                <button id="ws-pminus" style="width:58px; height:48px; font-size:22px; border-radius:12px;">-</button>
                                <button id="ws-pplus" style="width:58px; height:48px; font-size:22px; border-radius:12px;">+</button>
                            </div>
                        </div>
                        <div>
                            <div style="font-size:14px; color:#cbd5e1;">Spies: <strong style="color:#ff2a85; font-size:22px;">${spyCount}</strong></div>
                            <div style="display:flex; justify-content:center; gap:12px; margin-top:8px;">
                                <button id="ws-sminus" style="width:58px; height:48px; font-size:22px; border-radius:12px;">-</button>
                                <button id="ws-splus" style="width:58px; height:48px; font-size:22px; border-radius:12px;">+</button>
                            </div>
                        </div>
                    </div>

                    <div style="text-align:left; margin:16px 0 8px; font-size:13px; color:#94a3b8; font-weight:bold; letter-spacing:1px; text-transform:uppercase;">
                        Enter Player Names (Optional):
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:16px;">
                        ${nameInputsHtml}
                    </div>

                    <button id="ws-start" style="width:100%; min-height:54px; background:#00ffcc; color:#000; font-size:17px; border-radius:12px;">START ROUND</button>
                </div>
            `;

            bindTap(document.getElementById('ws-pminus'), () => {
                if (totalPlayers > 3) {
                    saveTypedNames();
                    totalPlayers--;
                    if (spyCount >= Math.floor(totalPlayers / 2)) spyCount = Math.max(1, Math.floor((totalPlayers - 1) / 2));
                    render();
                }
            });
            bindTap(document.getElementById('ws-pplus'), () => {
                if (totalPlayers < 12) {
                    saveTypedNames();
                    totalPlayers++;
                    render();
                }
            });
            bindTap(document.getElementById('ws-sminus'), () => {
                if (spyCount > 1) {
                    saveTypedNames();
                    spyCount--;
                    render();
                }
            });
            bindTap(document.getElementById('ws-splus'), () => {
                if (spyCount < Math.floor((totalPlayers - 1) / 2)) {
                    saveTypedNames();
                    spyCount++;
                    render();
                }
            });
            bindTap(document.getElementById('ws-start'), startRound);
        }

        else if (screenState === "pass") {
            const p = players[currentTurn];
            const safeName = escapeHtml(p.name);
            document.getElementById('score-board').innerText = "Pass Phone — " + p.name + " (" + (currentTurn + 1) + " of " + totalPlayers + ")";
            area.innerHTML = `
                <div style="max-width:440px; margin:12px auto; padding:26px 20px; background:#0f172a; border:2px solid #38bdf8; border-radius:14px; touch-action:manipulation;">
                    <h2 style="color:#38bdf8; margin-top:0; font-size:20px;">Pass the Device to</h2>
                    <div style="font-size:32px; font-weight:900; color:#fff; margin:16px 0; word-break:break-word;">${safeName}</div>
                    <p style="color:#94a3b8; font-size:14px;">Make sure nobody else is peeking at the screen!</p>
                    <button id="ws-reveal" style="width:100%; min-height:58px; background:#00ffcc; color:#000; font-size:17px; border-radius:12px; margin-top:12px;">TAP TO REVEAL SECRET WORD</button>
                </div>
            `;
            bindTap(document.getElementById('ws-reveal'), () => {
                screenState = "reveal";
                render();
            });
        }

        else if (screenState === "reveal") {
            const p = players[currentTurn];
            const safeName = escapeHtml(p.name);
            const nextName = currentTurn + 1 < totalPlayers ? escapeHtml(players[currentTurn + 1].name) : "";
            area.innerHTML = `
                <div style="max-width:440px; margin:12px auto; padding:24px 18px; background:#0f172a; border:2px solid #ff2a85; border-radius:14px; touch-action:manipulation;">
                    <div style="color:#94a3b8; font-size:13px; text-transform:uppercase; letter-spacing:2px;">Category: ${currentPair.category}</div>
                    <h3 style="color:#fff; margin:10px 0 6px;">${safeName}, your secret word is:</h3>
                    <div style="font-size:clamp(24px, 7vw, 32px); font-weight:900; letter-spacing:3px; color:#00ffcc; background:#1e293b; padding:18px 12px; border-radius:10px; margin:14px 0; border:2px dashed #00ffcc; user-select:none;">
                        ${p.word}
                    </div>
                    <p style="color:#cbd5e1; font-size:13px;">Memorize your word, then tap below before passing!</p>
                    <button id="ws-next" style="width:100%; min-height:58px; background:#ff2a85; color:#fff; border-color:#ff8fa3; font-size:16px; border-radius:12px; margin-top:8px;">
                        ${currentTurn + 1 < totalPlayers ? "HIDE & PASS TO " + nextName.toUpperCase() : "HIDE & START VOTING"}
                    </button>
                </div>
            `;
            bindTap(document.getElementById('ws-next'), () => {
                if (currentTurn + 1 < totalPlayers) {
                    currentTurn++;
                    screenState = "pass";
                } else {
                    screenState = "discuss";
                }
                render();
            });
        }

        else if (screenState === "discuss") {
            const aliveSpies = players.filter(p => !p.eliminated && p.isSpy).length;
            document.getElementById('score-board').innerText = "Clues & Voting | Spies Left: " + aliveSpies;

            let buttonsHtml = players.map(p => {
                const safeName = escapeHtml(p.name);
                if (p.eliminated) {
                    return `<button disabled style="width:46%; min-height:50px; opacity:0.38; text-decoration:line-through; border-radius:10px;">${safeName} (${p.isSpy ? "SPY" : "Citizen"})</button>`;
                }
                return `<button class="ws-vote-btn" data-idx="${p.id - 1}" style="width:46%; min-height:54px; font-size:14px; border-color:#ff2a85; border-radius:10px; word-break:break-word;">Vote ${safeName}</button>`;
            }).join('');

            area.innerHTML = `
                <div style="max-width:520px; margin:12px auto; padding:20px 14px; background:#0f172a; border:2px solid #00ffcc; border-radius:14px; touch-action:manipulation;">
                    <h2 style="color:#00ffcc; margin-top:0; font-size:20px;">Clue & Voting Round</h2>
                    <p style="color:#cbd5e1; font-size:13.5px; line-height:1.45;">
                        Each player says a <strong>1-sentence clue</strong> about their word.<br>
                        Tap a suspect below to vote them out!
                    </p>
                    <div style="margin:16px 0; display:flex; flex-wrap:wrap; justify-content:center; gap:10px;">
                        ${buttonsHtml}
                    </div>
                    <button id="ws-reveal-all" style="width:100%; min-height:46px; background:#1e293b; color:#94a3b8; font-size:13px; border-radius:10px; margin-top:8px;">End Round & Reveal All Roles</button>
                </div>
            `;

            document.querySelectorAll('.ws-vote-btn').forEach(btn => {
                bindTap(btn, () => {
                    const idx = parseInt(btn.dataset.idx);
                    const target = players[idx];
                    target.eliminated = true;

                    const remSpies = players.filter(p => !p.eliminated && p.isSpy).length;
                    const remCitizens = players.filter(p => !p.eliminated && !p.isSpy).length;

                    if (remSpies === 0) {
                        buzz(120);
                        renderResult("CITIZENS WIN! All spies were caught!");
                    } else if (remSpies >= remCitizens) {
                        buzz(120);
                        renderResult("SPIES WIN! Spies outnumber Citizens!");
                    } else {
                        alert(target.name + " was voted out — they were a " + (target.isSpy ? "SPY!" : "CITIZEN!") + " Keep playing!");
                        render();
                    }
                });
            });

            bindTap(document.getElementById('ws-reveal-all'), () => {
                renderResult("Round Ended — Secret Words Revealed!");
            });
        }
    }

    function renderResult(headline) {
        const area = document.getElementById('play-area');
        document.getElementById('score-board').innerText = "Word Spy — Round Over";
        const listHtml = players.map(p => `
            <div style="padding:10px 12px; margin:6px 0; background:#1e293b; border-radius:8px; display:flex; justify-content:space-between; align-items:center; border-left:4px solid ${p.isSpy ? '#ff2a85' : '#00ffcc'};">
                <strong>${escapeHtml(p.name)}</strong>
                <span style="color:${p.isSpy ? '#ff2a85' : '#00ffcc'}; font-weight:bold;">${p.isSpy ? 'SPY' : 'CITIZEN'} (${p.word})</span>
            </div>
        `).join('');

        area.innerHTML = `
            <div style="max-width:480px; margin:12px auto; padding:20px 16px; background:#0f172a; border:2px solid #facc15; border-radius:14px; touch-action:manipulation;">
                <h2 style="color:#facc15; margin-top:0; font-size:20px;">${headline}</h2>
                <p style="color:#cbd5e1; font-size:14px;">Citizen Word: <strong style="color:#00ffcc;">${currentPair.citizen}</strong> &nbsp;|&nbsp; Spy Word: <strong style="color:#ff2a85;">${currentPair.spy}</strong></p>
                <div style="text-align:left; margin:14px 0;">${listHtml}</div>
                <button id="ws-again" style="width:100%; min-height:54px; background:#00ffcc; color:#000; font-size:16px; border-radius:12px;">PLAY AGAIN</button>
            </div>
        `;
        bindTap(document.getElementById('ws-again'), () => {
            screenState = "setup";
            render();
        });
    }

    render();
}