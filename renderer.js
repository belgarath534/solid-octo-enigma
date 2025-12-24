console.log("Renderer active.");

let currentLanguage = "en";

function switchLanguage(lang) {
    currentLanguage = lang;
    localStorage.setItem("puzzleLang", lang);
    loadPuzzles();
}

function loadPuzzles() {
    const file = currentLanguage === "pt" ? "puzzlesBR_fully_translated.json" : "puzzles.json";
    fetch(`data/${file}`)
        .then(res => res.json())
        .then(data => {
            puzzlesData = data;
            console.log("Puzzles loaded:", file);
        });
}

// Load saved language setting on start
const savedLang = localStorage.getItem("puzzleLang");
if (savedLang === "pt") currentLanguage = "pt";
loadPuzzles();


let puzzlesData = null;
let currentMusic = null;

// SAVE SYSTEM FOR PUZZLES
let progress = {};

// SETTINGS FOR MUSIC
let musicEnabled = true;
let musicVolume = 0.8;   // 0.0 – 1.0

// CURRENT QUESTION STATE
let currentCatID = null;
let currentPuzzleIndex = null;

// ---------------- SETTINGS SYSTEM ----------------

function loadSettings() {
    const saved = localStorage.getItem("puzzleSettings");
    if (saved) {
        try {
            const data = JSON.parse(saved);
            if (typeof data.musicEnabled === "boolean") musicEnabled = data.musicEnabled;
            if (typeof data.musicVolume === "number") musicVolume = data.musicVolume;
        } catch (e) {
            console.log("Settings parse error:", e);
        }
    }

    const toggle = document.getElementById("musicToggle");
    const vol = document.getElementById("musicVolume");
    const label = document.getElementById("volumeLabel");

    if (toggle) toggle.checked = musicEnabled;
    if (vol) vol.value = Math.round(musicVolume * 100);
    if (label) label.textContent = ` ${Math.round(musicVolume * 100)}%`;
}

function saveSettings() {
    const data = { musicEnabled, musicVolume };
    localStorage.setItem("puzzleSettings", JSON.stringify(data));
}

// ---------------- SAVE SYSTEM FOR PUZZLES ----------------

function loadProgress() {
    const saved = localStorage.getItem("puzzleProgress");
    if (saved) {
        try { progress = JSON.parse(saved); }
        catch (e) { console.log("Progress parse error:", e); progress = {}; }
    } else progress = {};
}

function saveProgress() {
    localStorage.setItem("puzzleProgress", JSON.stringify(progress));
}

function markSolved(catID, index) {
    if (!progress[catID]) progress[catID] = [];
    progress[catID][index] = true;
    saveProgress();
}

// ---------------- MUSIC SYSTEM ----------------

function playMusic(file) {
    try {
        if (currentMusic) { currentMusic.pause(); currentMusic = null; }
        if (!musicEnabled) return;
        currentMusic = new Audio("music/" + file);
        currentMusic.loop = true;
        currentMusic.volume = musicVolume;
        currentMusic.play().catch(err => console.log("Audio blocked:", err));
    } catch (e) { console.log("Music error:", e); }
}

// ---------------- ERROR DISPLAY ----------------

function showError(msg) {
    document.body.innerHTML = `<h1 style='color:red;'>ERROR</h1><p>${msg}</p>`;
}

// ---------------- PUZZLE JSON LOAD ----------------

async function loadPuzzles() {
    try {
        const response = await fetch("data/puzzles.json");
        if (!response.ok) throw new Error("Missing data/puzzles.json");
        puzzlesData = await response.json();
    } catch (err) { showError("Puzzle Load Failed: " + err.message); }
}

// ---------------- UI TOOLS ----------------

function hideAll() {
    document.getElementById("mainMenu").style.display = "none";
    document.getElementById("settingsMenu").style.display = "none";
    document.getElementById("categoryMenu").style.display = "none";
    document.getElementById("puzzleMenu").style.display = "none";
    document.getElementById("questionArea").style.display = "none";
}

// ---------------- MAIN MENU ----------------

function startGame() { hideAll(); showCategories(); }
function openSettings() {
    hideAll();

    const toggle = document.getElementById("musicToggle");
    const vol = document.getElementById("musicVolume");
    const label = document.getElementById("volumeLabel");

    if (toggle) toggle.checked = musicEnabled;
    if (vol) vol.value = Math.round(musicVolume * 100);
    if (label) label.textContent = ` ${Math.round(musicVolume * 100)}%`;

    if (toggle) toggle.onchange = () => {
        musicEnabled = toggle.checked;
        saveSettings();
        if (!musicEnabled && currentMusic) currentMusic.pause();
        if (musicEnabled) playMusic("menu.mp3");
    };

    if (vol) vol.oninput = () => {
        const value = Number(vol.value);
        musicVolume = value / 100;
        if (label) label.textContent = ` ${value}%`;
        if (currentMusic) currentMusic.volume = musicVolume;
        saveSettings();
    };

    document.getElementById("settingsMenu").style.display = "block";
}

function quitGame() { window.close(); }
function backToMenu() { hideAll(); document.getElementById("mainMenu").style.display = "block"; playMusic("menu.mp3"); }

// ---------------- CATEGORIES ----------------

function showCategories() {
    hideAll();
    const menu = document.getElementById("categoryMenu");
    menu.innerHTML = "<h2>Categories</h2>";

    for (const id in puzzlesData) {
        const cat = puzzlesData[id];
        const solvedCount = progress[id] ? progress[id].filter(x => x).length : 0;
        const fullComplete = solvedCount >= cat.puzzles.length;

        const btn = document.createElement("button");
        btn.textContent = fullComplete ? `✔ ${cat.name}` : `${cat.name}`;

        btn.onclick = () => {
            playMusic(`category${id}.mp3`);
            showPuzzles(id);
        };

        menu.appendChild(btn);
    }

    const back = document.createElement("button");
    back.textContent = "Back";
    back.onclick = backToMenu;
    menu.appendChild(back);

    menu.style.display = "block";
}

// ---------------- PUZZLE LIST ----------------

function showPuzzles(catID) {
    hideAll();
    const category = puzzlesData[catID];
    const menu = document.getElementById("puzzleMenu");

    menu.innerHTML = `<h2>${category.name}</h2>`;

    category.puzzles.forEach((puzzle, index) => {
        const btn = document.createElement("button");
        const solved = progress[catID] && progress[catID][index] === true;
        btn.textContent = solved ? `✔ Puzzle ${index + 1}` : `Puzzle ${index + 1}`;
        btn.onclick = () => openQuestion(catID, index);
        menu.appendChild(btn);
    });

    const back = document.createElement("button");
    back.textContent = "Back";
    back.onclick = showCategories;
    menu.appendChild(back);

    menu.style.display = "block";
}

// ---------------- QUESTION SCREEN ----------------

function openQuestion(catID, index) {
    currentCatID = catID;
    currentPuzzleIndex = index;

    const category = puzzlesData[catID];
    const puzzle = category.puzzles[index];

    hideAll();

    document.getElementById("questionTitle").textContent =
        `${category.name} – Puzzle ${index + 1}`;
    document.getElementById("questionText").textContent = puzzle.question;
    document.getElementById("answerInput").value = "";

    document.getElementById("questionArea").style.display = "block";
    document.getElementById("answerInput").focus();
}
document.getElementById("answerInput").focus();
function submitAnswer() {
    const user = document.getElementById("answerInput").value.trim().toLowerCase();
    const puzzle = puzzlesData[currentCatID].puzzles[currentPuzzleIndex];

    if (!user) return alert("Type an answer first!");

    if (user === puzzle.answer.toLowerCase()) {
        alert("Correct!");
        markSolved(currentCatID, currentPuzzleIndex);
        showPuzzles(currentCatID);
    } else alert("Incorrect, try again!");
}

function cancelQuestion() { showPuzzles(currentCatID); }

// ---------------- INIT ----------------

async function initGame() {
    loadSettings();
    loadProgress();
    await loadPuzzles();
    playMusic("menu.mp3");
    document.getElementById("mainMenu").style.display = "block";
}

initGame();
