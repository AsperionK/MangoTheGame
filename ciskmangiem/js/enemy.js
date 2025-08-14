// Plik: js/enemy.js

import { GameObject } from './gameObject.js';
import { BASE_PIXEL_SIZE, PEARL_DROP_CHANCE, MEDKIT_DROP_CHANCE } from './constants.js';
import { getAngle } from './utils.js';
import { spawnExplosion } from './particle.js';
// Import Player jest potrzebny do instanceof w updateMovement lub innych metodach pochodnych
import { Player } from './player.js';
// Importuj Pickup, żeby można było go używać w addPickup w game.js, gdy dropLoot jest wywoływane
import { Pickup, Coin, Medkit, Pearl } from './pickup.js'; // Dodano importy, by `game.addPickup` działało poprawnie

export class Enemy extends GameObject {
    /**
     * @param {number} x - Początkowa pozycja X
     * @param {number} y - Początkowa pozycja Y
     * @param {number} baseWidthPixels - Szerokość w bazowych pikselach
     * @param {number} baseHeightPixels - Wysokość w bazowych pikselach
     * @param {number} health - Początkowe zdrowie
     * @param {number} speed - Prędkość w pikselach na sekundę
     * @param {number} [scale=1.0] - Skala
     */
    constructor(x, y, baseWidthPixels, baseHeightPixels, health, speed, scale = 1.0) {
        super(x, y, baseWidthPixels, baseHeightPixels, scale);

        this.health = health;
        this.maxHealth = health;
        this.originalMaxHealth = health;
        this.speed = speed;
        this.canDropCoin = true;
        this.markedForDeletion = false;
        this.isBuffedByMangizard = false;
        this.needsBuffCheck = false;
        this.id = `enemy_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    /**
     * Podstawowa logika ruchu wroga - podążanie za graczem.
     * @param {number} deltaTime
     * @param {Player} player
     */
    updateMovement(deltaTime, player) {
        if (!player || this.markedForDeletion) return;

        const playerCenter = player.getCenter();
        const enemyCenter = this.getCenter();
        const angle = getAngle(enemyCenter.cx, enemyCenter.cy, playerCenter.cx, playerCenter.cy);

        this.x += Math.cos(angle) * this.speed * deltaTime;
        this.y += Math.sin(angle) * this.speed * deltaTime;

        // Aktualizacja środka po ruchu
        this.centerX = this.x + this.width / 2;
        this.centerY = this.y + this.height / 2;
    }

    /**
     * Główna metoda aktualizacji wroga.
     * @param {number} deltaTime
     * @param {Player} player
     * @param {Game} game
     */
    update(deltaTime, player, game) {
        this.updateMovement(deltaTime, player);
    }

    /**
     * Metoda zadawania obrażeń wrogowi.
     * @param {number} amount
     * @param {string} [type='bullet']
     * @returns {boolean} - True, jeśli wróg zginął.
     */
    takeDamage(amount, type = 'bullet') {
        if (this.markedForDeletion) return false; // Nie zadawaj obrażeń martwemu

        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            this.markedForDeletion = true;
            return true;
        }
        return false;
    }

    /**
     * Logika upuszczania przedmiotów i odtwarzania dźwięku śmierci.
     * @param {Game} game
     */
    dropLoot(game) {
        const { cx, cy } = this.getCenter();

        // Najpierw stwórz eksplozję
        spawnExplosion(cx, cy, game.particles);

        // Następnie spróbuj upuścić przedmiot (jeśli może)
        if (this.canDropCoin) {
            const dropRoll = Math.random();
            let pickupData = null; // Zamiast tworzyć instancje, przekażemy dane

            if (dropRoll < PEARL_DROP_CHANCE) {
                 pickupData = { type: 'pearl', x: cx, y: cy };
            } else if (dropRoll < PEARL_DROP_CHANCE + MEDKIT_DROP_CHANCE) {
                 pickupData = { type: 'medkit', x: cx, y: cy };
            } else if (dropRoll < PEARL_DROP_CHANCE + MEDKIT_DROP_CHANCE + 0.70) {
                 pickupData = { type: 'coin', x: cx, y: cy };
            }

            if (pickupData) {
                game.addPickup(pickupData); // Game stworzy odpowiedni obiekt Pickup
            }
        }

        // ---> POCZĄTEK DODANEGO WYWOŁANIA DŹWIĘKU <---
        // Odtwórz dźwięk śmierci wroga (dotyczy wszystkich wrogów dziedziczących
        // tę metodę i nie nadpisujących jej inaczej)
        game.playEnemyDeathSound();
        // ---> KONIEC DODANEGO WYWOŁANIA DŹWIĘKU <---
    }

    /**
     * Rysuje pasek zdrowia nad wrogiem.
     * @param {CanvasRenderingContext2D} ctx
     */
    drawHealthBar(ctx) {
        if (this.health < this.maxHealth && this.health > 0) {
            const barWidth = this.width; const barHeight = 5;
            const barX = this.x; const barY = this.y - barHeight - 3;
            const healthRatio = this.health / this.maxHealth;
            ctx.save();
            ctx.fillStyle = "#555"; ctx.fillRect(barX, barY, barWidth, barHeight);
            ctx.fillStyle = this.isBuffedByMangizard ? "pink" : "red"; ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);
            ctx.strokeStyle = "#333"; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barWidth, barHeight);
            ctx.restore();
        }
    }

    /**
     * Podstawowa metoda rysowania (placeholder). Powinna być nadpisana.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        this.drawHealthBar(ctx);
    }
}