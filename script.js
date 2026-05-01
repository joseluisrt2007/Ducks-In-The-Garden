let playerName = "";
let currentDifficulty = 1;
let currentGame = null;

function askForName() {
    return new Promise((resolve) => {
        let name = prompt("Como te llamas?", "Jugador");
        if (name && name.trim()) {
            resolve(name.trim());
        } else {
            const popup = document.createElement("div");
            popup.className = "name-popup";
            popup.innerHTML = `
                <h3 style="color:white; margin-bottom:15px;">Tu nombre</h3>
                <input type="text" id="nameInput" placeholder="Nombre" autocomplete="off">
                <br>
                <button id="confirmName">Empezar</button>
            `;
            document.body.appendChild(popup);
            const input = popup.querySelector("#nameInput");
            const button = popup.querySelector("#confirmName");
            button.onclick = () => {
                let val = input.value.trim();
                if (!val) val = "Jugador";
                popup.remove();
                resolve(val);
            };
            input.focus();
            input.onkeypress = (e) => {
                if (e.key === "Enter") button.click();
            };
        }
    });
}

function generateDuckFiles() {
    let ducks = [];
    for (let i = 1; i <= 47; i++) {
        ducks.push(`duck${i}.png`);
    }
    for (let i = ducks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ducks[i], ducks[j]] = [ducks[j], ducks[i]];
    }
    return ducks;
}

function getGridSize(diff) {
    if (diff === 1) return 3;
    if (diff === 2) return 6;
    return 10;
}

function getInitialDucks(diff) {
    if (diff === 1) return 3;
    if (diff === 2) return 6;
    return 10;
}

function loadScores() {
    const saved = localStorage.getItem("duckScores");
    if (saved) return JSON.parse(saved);
    return { facil: [], media: [], dificil: [] };
}

function saveScores(scores) {
    localStorage.setItem("duckScores", JSON.stringify(scores));
}

function addScore(levelKey, name, points, time) {
    let scores = loadScores();
    scores[levelKey].push({ nombre: name, puntos: points, tiempo: time });
    scores[levelKey].sort((a, b) => {
        if (a.puntos !== b.puntos) return b.puntos - a.puntos;
        return a.tiempo - b.tiempo;
    });
    scores[levelKey] = scores[levelKey].slice(0, 5);
    saveScores(scores);
    return scores;
}

function displayScores(difficulty, currentPoints, currentTime) {
    const difficultyMap = {1: "facil", 2: "media", 3: "dificil"};
    const key = difficultyMap[difficulty];
    const scores = loadScores()[key];

    document.getElementById("playerResult").innerText =
        playerName + ": " + currentPoints + " pts (" + currentTime + " seg)";

    const top = scores.slice(0, 3);

    document.getElementById("firstPlace").innerText = (top[0] ? formatScore(top[0]) : "Vacío");
    document.getElementById("secondPlace").innerText = (top[1] ? formatScore(top[1]) : "Vacío");
    document.getElementById("thirdPlace").innerText = (top[2] ? formatScore(top[2]) : "Vacío");
}

function formatScore(entry) {
    return entry.nombre + " → " + entry.puntos + " pts (" + entry.tiempo + " seg)";
}

function createDuckElement(duckFile, duckId, gameState, gridSize, container, difficulty) {
    const img = document.createElement("img");
    img.src = duckFile;

    const cellContent = document.createElement("div");
    cellContent.className = "cell-content";
    cellContent.appendChild(img);
    cellContent.onclick = function() { selectNumber(duckId, gameState, gridSize, container, difficulty); };

    return cellContent;
}

function shuffleAndRender(gameState, gridSize, container, difficulty) {
    const totalCells = gridSize * gridSize;
    const positions = Array.from({length: totalCells}, (_, i) => i);
    
    for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    container.innerHTML = "";
    const cells = [];
    
    for (let i = 0; i < totalCells; i++) {
        const cellDiv = document.createElement("div");
        cellDiv.className = "cell";
        cells.push(cellDiv);
    }

    for (let i = 0; i < gameState.buttons.length && i < positions.length; i++) {
        const btn = gameState.buttons[i];
        const pos = positions[i];
        cells[pos].appendChild(btn.element);
    }

    cells.forEach(cell => container.appendChild(cell));
}

function addNewDucks(num, gameState, gridSize, container, difficulty) {
    const totalCells = gridSize * gridSize;
    const currentCount = gameState.buttons.length;
    const canAdd = totalCells - currentCount;
    if (canAdd <= 0) return;

    const toAdd = Math.min(num, canAdd, gameState.duckFiles.length);
    for (let i = 0; i < toAdd; i++) {
        const duckFile = gameState.duckFiles.shift();
        const duckId = gameState.nextDuckId++;
        const cellContent = createDuckElement(duckFile, duckId, gameState, gridSize, container, difficulty);
        gameState.buttons.push({ element: cellContent, id: duckId });
    }
    shuffleAndRender(gameState, gridSize, container, difficulty);
}

function selectNumber(duckId, gameState, gridSize, container, difficulty) {
    if (gameState.alreadySelected.includes(duckId)) {
        if (gameState.timerInterval) clearInterval(gameState.timerInterval);
        const levelKey = {1:"facil",2:"media",3:"dificil"}[difficulty];
        addScore(levelKey, playerName, gameState.score, gameState.time);
        displayScores(difficulty, gameState.score, gameState.time);
        
        document.getElementById("resultsScreen").classList.remove("hidden");
        document.getElementById("gameScreen").classList.add("hidden");
    } else {
        if (window.cuackSound) {
            window.cuackSound.currentTime = 0;
            window.cuackSound.play().catch(e => {});
        }
        gameState.alreadySelected.push(duckId);
        gameState.score++;
        document.getElementById("scoreLabel").innerText = "Puntos: " + gameState.score;

        if (difficulty === 1) {
            addNewDucks(1, gameState, gridSize, container, difficulty);
        } else if (difficulty === 2 && gameState.score % 5 === 0) {
            addNewDucks(5, gameState, gridSize, container, difficulty);
        } else if (difficulty === 3 && gameState.score % 10 === 0) {
            addNewDucks(10, gameState, gridSize, container, difficulty);
        } else {
            shuffleAndRender(gameState, gridSize, container, difficulty);
        }
    }
}

function startGame(difficulty) {
    currentDifficulty = difficulty;
    const gridSize = getGridSize(difficulty);
    const initialDucks = getInitialDucks(difficulty);

    const gameState = {
        buttons: [],
        alreadySelected: [],
        nextDuckId: 1,
        score: 0,
        time: 0,
        timerInterval: null,
        duckFiles: generateDuckFiles()
    };

    currentGame = gameState;

    document.getElementById("scoreLabel").innerText = "Puntos: 0";
    document.getElementById("timerLabel").innerText = "Tiempo: 0s";

    const container = document.getElementById("gridContainer");
    container.style.display = "grid";
    
    // Configuración dinámica del grid para que se adapte al tamaño fijo de 650px
    container.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
    container.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;
    container.style.gap = "10px";

    const totalCells = gridSize * gridSize;
    const toInit = Math.min(initialDucks, totalCells, gameState.duckFiles.length);
    for (let i = 0; i < toInit; i++) {
        const duckFile = gameState.duckFiles.shift();
        const duckId = gameState.nextDuckId++;
        const cellContent = createDuckElement(duckFile, duckId, gameState, gridSize, container, difficulty);
        gameState.buttons.push({ element: cellContent, id: duckId });
    }

    shuffleAndRender(gameState, gridSize, container, difficulty);

    if (gameState.timerInterval) clearInterval(gameState.timerInterval);
    gameState.timerInterval = setInterval(() => {
        if (currentGame === gameState) {
            gameState.time++;
            document.getElementById("timerLabel").innerText = "Tiempo: " + gameState.time + "s";
        }
    }, 1000);

    document.getElementById("gameScreen").classList.remove("hidden");
    document.getElementById("menuScreen").classList.add("hidden");
    document.getElementById("startScreen").classList.add("hidden");
    document.getElementById("tutorialScreen").classList.add("hidden");
    document.getElementById("resultsScreen").classList.add("hidden");
}

function showScreen(screenId) {
    const screens = ["startScreen", "tutorialScreen", "menuScreen", "gameScreen", "resultsScreen"];
    screens.forEach(function(id) {
        document.getElementById(id).classList.add("hidden");
    });
    document.getElementById(screenId).classList.remove("hidden");
}

async function initGame() {
    playerName = await askForName();
    showScreen("startScreen");
}

document.getElementById("startBtn").onclick = function() {
    if (window.bgMusic && window.bgMusic.paused) {
        window.bgMusic.play().catch(() => {});
    }
    showScreen("tutorialScreen");
};

document.getElementById("tutorialScreen").onclick = function() { showScreen("menuScreen"); };
document.getElementById("easyBtn").onclick = function() { startGame(1); };
document.getElementById("mediumBtn").onclick = function() { startGame(2); };
document.getElementById("hardBtn").onclick = function() { startGame(3); };
document.getElementById("replayBtn").onclick = function() { startGame(currentDifficulty); };
document.getElementById("homeBtn").onclick = function() {
    if (currentGame && currentGame.timerInterval) clearInterval(currentGame.timerInterval);
    showScreen("startScreen");
};

window.cuackSound = new Audio("cuack.wav");
window.cuackSound.load();

window.bgMusic = new Audio("music.mp3");
window.bgMusic.loop = true;
window.bgMusic.volume = 0.4;

initGame();