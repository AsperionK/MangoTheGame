// Plik: js/inputHandler.js

export class InputHandler {
    constructor(canvas, game) { // Przekazujemy referencję do obiektu gry
        this.keys = {};
        this.mouseX = 0;
        this.mouseY = 0;
        this.isMouseDown = false; // Lewy przycisk myszy
        this.isRightMouseDown = false; // Prawy przycisk myszy

        this.game = game; // Zachowaj referencję

        // --- Klawiatura ---
        document.addEventListener("keydown", (e) => {
            const key = e.key.toLowerCase();
            this.keys[key] = true;

            // Akcje wywoływane bezpośrednio z Handlera poprzez obiekt Game
            if (key === 'escape') {
                this.game.togglePause(); // Użyj metody z Game
            } else if (key === ' ') {
                 // Sprawdź, czy gracz może wykonać zryw (metoda w Player lub Game)
                 // Lepiej, żeby Player sam sprawdzał cooldown w swojej metodzie startDash
                 // if (this.game.player.canStartDash(Date.now())) { // Można dodać metodę sprawdzającą
                    this.game.player.startDash(this, Date.now()); // Wywołaj dash na graczu, przekazując input i czas
                 // }
            }
        });

        document.addEventListener("keyup", (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // --- Mysz ---
        canvas.addEventListener("mousemove", (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        canvas.addEventListener("mousedown", (e) => {
            if (e.button === 0) { // Lewy przycisk
                this.isMouseDown = true;
                // Strzelanie obsługiwane w Player.update na podstawie isMouseDown
            } else if (e.button === 2) { // Prawy przycisk
                this.isRightMouseDown = true;
                // Poprawione wywołanie: game -> player -> useSpecialAbility
                this.game.player.useSpecialAbility(Date.now(), this.getMousePosition()); // <-- POPRAWKA
            }
        });

        canvas.addEventListener("mouseup", (e) => {
            if (e.button === 0) {
                this.isMouseDown = false;
            } else if (e.button === 2) {
                this.isRightMouseDown = false;
            }
        });

        // Zapobieganie menu kontekstowemu
        canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); });
        // Zapobieganie zaznaczaniu tekstu na canvasie
        canvas.addEventListener('selectstart', e => { e.preventDefault(); });
    }

    // Metody do sprawdzania stanu
    isKeyDown(key) { return this.keys[key.toLowerCase()] || false; }
    getMousePosition() { return { x: this.mouseX, y: this.mouseY }; }
    isLeftMouseButtonDown() { return this.isMouseDown; }
    isRightMouseButtonDown() { return this.isRightMouseDown; }
}