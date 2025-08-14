// Plik: js/projectile.js

import { GameObject } from './gameObject.js';
import { BASE_PIXEL_SIZE } from './constants.js';

/**
 * Bazowa klasa dla wszystkich pocisków w grze.
 */
export class Projectile extends GameObject {
    /**
     * @param {number} x - Początkowa pozycja X (środek pocisku)
     * @param {number} y - Początkowa pozycja Y (środek pocisku)
     * @param {number} angle - Kąt lotu w radianach
     * @param {number} speed - Prędkość pocisku (piksele na sekundę)
     * @param {number} damage - Obrażenia zadawane przez pocisk
     * @param {number} baseWidthPixels - Szerokość w bazowych pikselach
     * @param {number} baseHeightPixels - Wysokość w bazowych pikselach
     * @param {number} [scale=1.0] - Skala
     */
    constructor(x, y, angle, speed, damage, baseWidthPixels, baseHeightPixels, scale = 1.0) {
        // Przekazujemy x, y jako lewy górny róg do GameObject
        const width = baseWidthPixels * BASE_PIXEL_SIZE * scale;
        const height = baseHeightPixels * BASE_PIXEL_SIZE * scale;
        super(x - width / 2, y - height / 2, baseWidthPixels, baseHeightPixels, scale);

        this.angle = angle;
        this.speed = speed;
        this.damage = damage;
        this.markedForDeletion = false; // Flaga do usuwania pocisku
    }

    /**
     * Aktualizuje pozycję pocisku na podstawie jego kąta i prędkości.
     * @param {number} deltaTime - Czas od ostatniej klatki w sekundach.
     */
    update(deltaTime) {
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;

        // Podstawowa aktualizacja wymiarów, jeśli skala mogłaby się zmienić
        // W przypadku pocisków zwykle nie jest to potrzebne, ale dla spójności:
        // this.updateDimensions();
    }

    /**
     * Sprawdza, czy pocisk znajduje się całkowicie poza granicami ekranu.
     * @param {number} canvasWidth - Szerokość canvasa.
     * @param {number} canvasHeight - Wysokość canvasa.
     * @returns {boolean} - True, jeśli pocisk jest poza ekranem.
     */
    isOutOfBounds(canvasWidth, canvasHeight) {
        return (
            this.x + this.width < 0 ||
            this.x > canvasWidth ||
            this.y + this.height < 0 ||
            this.y > canvasHeight
        );
    }

    // Metoda draw() musi być zaimplementowana przez klasy dziedziczące
    draw(ctx) {
        // Placeholder - klasy dziedziczące powinny to nadpisać
        ctx.fillStyle = 'grey';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        // Rysowanie środka dla debugowania
        // const center = this.getCenter();
        // ctx.fillStyle = 'red';
        // ctx.fillRect(center.cx - 1, center.cy - 1, 3, 3);
    }
}