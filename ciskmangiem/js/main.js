// Plik: js/main.js

// Importuj główną klasę gry
import { Game } from './game.js';

// Poczekaj na pełne załadowanie struktury HTML (DOM)
window.addEventListener('DOMContentLoaded', (event) => {
    // Znajdź ID canvasa w pliku HTML (zakładamy, że to 'gameCanvas')
    const canvasId = 'gameCanvas';

    // Utwórz nową instancję gry, przekazując ID canvasa
    const game = new Game(canvasId);

    // Gra rozpocznie się automatycznie w konstruktorze klasy Game
    // (przez wywołanie resetGame() i gameLoop())

    console.log("Gra Cisk Mangiem załadowana i uruchomiona!");
});