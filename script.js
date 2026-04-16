const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('currentScore');
const highScoreDisplay = document.getElementById('highScore');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreDisplay = document.getElementById('finalScore');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');

// Game Constants
const TILE_SIZE = 20;
const CANVAS_SIZE = canvas.width;
const TILES_COUNT = CANVAS_SIZE / TILE_SIZE;

// Colors
const COLOR_BLACK = '#020617';
const COLOR_BLUE = '#3b82f6';
const COLOR_GOLD = '#fbbf24';

// Game State
let snake = [];
let food = {};
let direction = 'RIGHT';
let nextDirection = 'RIGHT';
let score = 0;
let highScore = localStorage.getItem('snakeWorldHighScore') || 0;
highScoreDisplay.textContent = highScore;
let gameLoop;
let isGameOver = false;
let isPaused = false;

// Speed constants
const INITIAL_SPEED = 150; // ms per frame
const MIN_SPEED = 50;
let currentSpeed = INITIAL_SPEED;

// Animation state
let flickerAlpha = 1;
let flickerDir = -0.05;

function initGame() {
    snake = [
        { x: 5, y: 10 },
        { x: 4, y: 10 },
        { x: 3, y: 10 }
    ];
    direction = 'RIGHT';
    nextDirection = 'RIGHT';
    score = 0;
    currentSpeed = INITIAL_SPEED;
    isGameOver = false;
    
    scoreDisplay.textContent = score;
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    isPaused = false;
    pauseBtn.disabled = false;
    resumeBtn.disabled = true;
    
    placeFood();
    
    if (gameLoop) clearTimeout(gameLoop);
    requestAnimationFrame(render);
    step();
}

function placeFood() {
    let newFood;
    let isOnSnake = true;
    while (isOnSnake) {
        newFood = {
            x: Math.floor(Math.random() * TILES_COUNT),
            y: Math.floor(Math.random() * TILES_COUNT)
        };
        // Check if food spawns on snake
        isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    food = newFood;
}

function step() {
    if (isGameOver || isPaused) return;
    
    update();
    
    if (!isGameOver) {
        gameLoop = setTimeout(step, currentSpeed);
    }
}

function update() {
    direction = nextDirection;
    
    // Calculate new head position
    const head = { ...snake[0] };
    
    switch (direction) {
        case 'UP': head.y--; break;
        case 'DOWN': head.y++; break;
        case 'LEFT': head.x--; break;
        case 'RIGHT': head.x++; break;
    }
    
    // Wrap around walls instead of crashing
    if (head.x < 0) {
        head.x = TILES_COUNT - 1;
    } else if (head.x >= TILES_COUNT) {
        head.x = 0;
    }
    
    if (head.y < 0) {
        head.y = TILES_COUNT - 1;
    } else if (head.y >= TILES_COUNT) {
        head.y = 0;
    }
    
    // Handle eating food vs popping tail FIRST
    if (head.x === food.x && head.y === food.y) {
        score++;
        scoreDisplay.textContent = score;
        
        // Check speed increase (every 3 points)
        if (score > 0 && score % 3 === 0 && currentSpeed > MIN_SPEED) {
            currentSpeed -= 15; // Speed up
            if (currentSpeed < MIN_SPEED) currentSpeed = MIN_SPEED;
        }
        
        placeFood();
    } else {
        snake.pop(); // Remove tail if no food eaten
    }
    
    // Check collision with self (now considering the updated tail position)
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        handleGameOver();
        return;
    }
    
    snake.unshift(head);
}

function handleGameOver() {
    isGameOver = true;
    clearTimeout(gameLoop);
    pauseBtn.disabled = true;
    resumeBtn.disabled = true;
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeWorldHighScore', highScore);
        highScoreDisplay.textContent = highScore;
    }
    
    finalScoreDisplay.textContent = score;
    gameOverScreen.classList.remove('hidden');
}

function render() {
    // Clear canvas
    ctx.fillStyle = COLOR_BLACK;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw grid
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < TILES_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * TILE_SIZE, 0);
        ctx.lineTo(i * TILE_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * TILE_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * TILE_SIZE);
        ctx.stroke();
    }
    
    // Draw snake
    snake.forEach((segment, index) => {
        const isHead = index === 0;
        
        ctx.shadowBlur = 20;
        ctx.shadowColor = COLOR_BLUE;
        ctx.fillStyle = isHead ? '#fff' : COLOR_BLUE;
        
        // Leave a slight gap between segments
        ctx.fillRect(
            segment.x * TILE_SIZE + 1, 
            segment.y * TILE_SIZE + 1, 
            TILE_SIZE - 2, 
            TILE_SIZE - 2
        );
    });
    
    // Update flicker
    flickerAlpha += flickerDir;
    if (flickerAlpha <= 0.4 || flickerAlpha >= 1) {
        flickerDir *= -1;
    }
    
    // Draw food
    ctx.shadowBlur = 25 * flickerAlpha;
    ctx.shadowColor = COLOR_GOLD;
    ctx.fillStyle = COLOR_GOLD;
    ctx.globalAlpha = flickerAlpha;
    
    ctx.beginPath();
    ctx.arc(
        food.x * TILE_SIZE + TILE_SIZE / 2, 
        food.y * TILE_SIZE + TILE_SIZE / 2, 
        TILE_SIZE / 2 - 2, 
        0, 
        Math.PI * 2
    );
    ctx.fill();
    
    // Reset canvas settings
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    
    if (!isGameOver) {
        requestAnimationFrame(render);
    }
}

// Input logic helper
function handleInput(newDir) {
    if (newDir === 'UP' && direction !== 'DOWN') nextDirection = 'UP';
    if (newDir === 'DOWN' && direction !== 'UP') nextDirection = 'DOWN';
    if (newDir === 'LEFT' && direction !== 'RIGHT') nextDirection = 'LEFT';
    if (newDir === 'RIGHT' && direction !== 'LEFT') nextDirection = 'RIGHT';
}

// Input Handling
window.addEventListener('keydown', e => {
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            handleInput('UP');
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            handleInput('DOWN');
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            handleInput('LEFT');
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            handleInput('RIGHT');
            break;
    }
});

// Gesture (swipe) controls
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, {passive: false});

document.addEventListener('touchend', e => {
    let touchEndX = e.changedTouches[0].screenX;
    let touchEndY = e.changedTouches[0].screenY;
    handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
}, {passive: false});

function handleSwipe(startX, startY, endX, endY) {
    const diffX = endX - startX;
    const diffY = endY - startY;
    
    // min swipe distance
    if (Math.abs(diffX) < 30 && Math.abs(diffY) < 30) return;
    
    // Figure out if horizontal or vertical swipe was longer
    if (Math.abs(diffX) > Math.abs(diffY)) {
        // Horizontal swipe
        if (diffX > 0) handleInput('RIGHT');
        else handleInput('LEFT');
    } else {
        // Vertical swipe
        if (diffY > 0) handleInput('DOWN');
        else handleInput('UP');
    }
}

startBtn.addEventListener('click', initGame);
restartBtn.addEventListener('click', initGame);

function pauseGame() {
    if (isGameOver || isPaused) return;
    isPaused = true;
    clearTimeout(gameLoop);
    pauseBtn.disabled = true;
    resumeBtn.disabled = false;
}

function resumeGame() {
    if (isGameOver || !isPaused) return;
    isPaused = false;
    pauseBtn.disabled = false;
    resumeBtn.disabled = true;
    step();
}

pauseBtn.addEventListener('click', pauseGame);
resumeBtn.addEventListener('click', resumeGame);

// Initial draw
render();
