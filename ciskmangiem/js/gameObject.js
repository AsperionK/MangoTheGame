// Plik: js/gameObject.js

import { BASE_PIXEL_SIZE } from './constants.js';

/**
 * Bazowa klasa dla wszystkich obiektów w grze, które mają pozycję,
 * rozmiar i potrzebują aktualizacji oraz rysowania.
 */
export class GameObject {
    /**
     * @param {number} x - Początkowa pozycja X (lewy górny róg)
     * @param {number} y - Początkowa pozycja Y (lewy górny róg)
     * @param {number} baseWidthPixels - Szerokość obiektu w bazowych pikselach (przed skalowaniem)
     * @param {number} baseHeightPixels - Wysokość obiektu w bazowych pikselach (przed skalowaniem)
     * @param {number} [scale=1.0] - Skala obiektu
     */
    constructor(x, y, baseWidthPixels, baseHeightPixels, scale = 1.0) {
        this.x = x;
        this.y = y;
        this.baseWidthPixels = baseWidthPixels;
        this.baseHeightPixels = baseHeightPixels;
        this.scale = scale;

        // Obliczone wymiary na canvasie
        this.width = this.baseWidthPixels * BASE_PIXEL_SIZE * this.scale;
        this.height = this.baseHeightPixels * BASE_PIXEL_SIZE * this.scale;
    }

    /**
     * Metoda aktualizacji stanu obiektu (pozycja, logika itp.).
     * Powinna być nadpisana przez klasy dziedziczące.
     * @param {number} deltaTime - Czas od ostatniej klatki w sekundach.
     * @param {object} [gameState] - Opcjonalny obiekt stanu gry (np. input, inne obiekty).
     */
    update(deltaTime, gameState) {
        // Domyślnie nic nie robi, do nadpisania w klasach pochodnych
    }

    /**
     * Metoda rysowania obiektu na canvasie.
     * Powinna być nadpisana przez klasy dziedziczące.
     * @param {CanvasRenderingContext2D} ctx - Kontekst rysowania canvasa.
     */
    draw(ctx) {
        // Domyślnie rysuje prosty prostokąt jako placeholder
        // Można to usunąć lub zostawić do debugowania
        ctx.strokeStyle = 'magenta'; // Wyróżniający się kolor
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }

    /**
     * Zwraca środek obiektu.
     * @returns {{cx: number, cy: number}}
     */
    getCenter() {
        return {
            cx: this.x + this.width / 2,
            cy: this.y + this.height / 2
        };
    }

    /**
     * Aktualizuje wymiary obiektu na podstawie jego skali i rozmiaru bazowego.
     * Przydatne, gdy skala obiektu się zmienia (np. gracz ze wzrostem HP).
     */
    updateDimensions() {
        this.width = this.baseWidthPixels * BASE_PIXEL_SIZE * this.scale;
        this.height = this.baseHeightPixels * BASE_PIXEL_SIZE * this.scale;
    }

    // Można tu dodać inne wspólne metody, np. sprawdzanie kolizji z innym GameObject,
    // sprawdzanie, czy obiekt jest poza ekranem itp.
}