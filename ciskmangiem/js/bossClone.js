// Plik: js/bossClone.js

import { GameObject } from './gameObject.js';
import {
    BASE_PIXEL_SIZE, BOSS_CLONE_SCALE_FACTOR, BOSS_CLONE_DAMAGE,
    CLONE_GRAVITY_STRENGTH, BOSS_CLONE_SPEED, MAX_CLONE_SPEED_FACTOR
} from './constants.js';
import { getAngle } from './utils.js';

export class BossClone extends GameObject {
    /**
     * @param {number} x - Początkowa pozycja X
     * @param {number} y - Początkowa pozycja Y
     * @param {number} initialVx - Początkowa prędkość pozioma
     * @param {number} initialVy - Początkowa prędkość pionowa
     */
    constructor(x, y, initialVx, initialVy) {
        // Klony używają bazowego rozmiaru 8x8 pikseli (jak boss) i skali klona
        const baseSizePixels = 8;
        super(x, y, baseSizePixels, baseSizePixels, BOSS_CLONE_SCALE_FACTOR);

        this.vx = initialVx;
        this.vy = initialVy;
        this.damage = BOSS_CLONE_DAMAGE;
        this.markedForDeletion = false; // Na wypadek, gdybyśmy chcieli je usuwać inaczej niż wszystkie na raz

        this.maxSpeed = BOSS_CLONE_SPEED * MAX_CLONE_SPEED_FACTOR;
        this.gravityStrength = CLONE_GRAVITY_STRENGTH;

        this.id = `clone_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    update(deltaTime, player, game) {
        const playerCenter = player.getCenter();
        const cloneCenter = this.getCenter();

        // 1. Grawitacja / Przyciąganie do gracza
        const dx = playerCenter.cx - cloneCenter.cx;
        const dy = playerCenter.cy - cloneCenter.cy;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 1) { // Unikaj dzielenia przez zero i dziwnych zachowań na zerowym dystansie
            const normDx = dx / distance;
            const normDy = dy / distance;
            // Zastosuj siłę grawitacji jako przyspieszenie
            const accelerationX = normDx * this.gravityStrength * deltaTime;
            const accelerationY = normDy * this.gravityStrength * deltaTime;
            this.vx += accelerationX;
            this.vy += accelerationY;
        }

        // 2. Ograniczenie maksymalnej prędkości
        const currentSpeedSq = this.vx * this.vx + this.vy * this.vy;
        const maxSpeedSq = this.maxSpeed * this.maxSpeed;
        if (currentSpeedSq > maxSpeedSq) {
            const currentSpeed = Math.sqrt(currentSpeedSq);
            const speedCorrectionFactor = this.maxSpeed / currentSpeed;
            this.vx *= speedCorrectionFactor;
            this.vy *= speedCorrectionFactor;
        }

        // 3. Aktualizacja pozycji
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        // 4. Odbijanie od krawędzi ekranu
        if (this.x <= 0 && this.vx < 0) {
            this.vx *= -1; // Odwróć prędkość X
            this.x = 0;    // Ustaw na krawędzi, aby uniknąć utknięcia
        }
        if (this.x + this.width >= game.width && this.vx > 0) {
            this.vx *= -1;
            this.x = game.width - this.width;
        }
        if (this.y <= 0 && this.vy < 0) {
            this.vy *= -1; // Odwróć prędkość Y
            this.y = 0;
        }
        if (this.y + this.height >= game.height && this.vy > 0) {
            this.vy *= -1;
            this.y = game.height - this.height;
        }

        // Kolizja z graczem będzie obsługiwana w game.js
    }

    /**
     * Rysuje klona bossa (czerwona wersja).
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        // Używamy skali z konstruktora (BOSS_CLONE_SCALE_FACTOR)
        const pixelDrawSize = BASE_PIXEL_SIZE * this.scale;
        const drawX = this.x;
        const drawY = this.y;

        // Kolory klona (czerwone)
        const red1 = "#FF4444"; // Jasnoczerwony
        const red2 = "#AA0000"; // Ciemnoczerwony
        const red3 = "#FF8888"; // Różowy/łososiowy

        // Struktura pikseli (taka sama jak boss)
        const pixels = [
             ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'],
             ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'],
             ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'],
             ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'],
             ['C', 'C', 'B', 'C', 'B', 'C', 'B', 'B'],
             ['C', 'C', 'B', 'C', 'B', 'C', 'B', 'B'],
             ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'],
             ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'],
        ];

        ctx.save();
        // Rysowanie pikseli klona
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const pixelType = pixels[r][c];
                let pixelColor;
                 // Logika kolorów Yin Yang dla klona (czerwona)
                 if (pixelType === 'C') { // Lewa strona (Ciemniejsza czerwona)
                    pixelColor = ((r === 4 || r === 5) && c === 2) ? red3 : red2; // Jaśniejsze oko
                 } else { // Prawa strona (Jaśniejsza czerwona)
                    pixelColor = ((r === 4 || r === 5) && c === 5) ? red2 : red1; // Ciemniejsze oko
                 }
                 ctx.fillStyle = pixelColor;
                 ctx.fillRect(drawX + c * pixelDrawSize, drawY + r * pixelDrawSize, pixelDrawSize, pixelDrawSize);
            }
        }
        ctx.restore();
    }
}