// Plik: js/enemies/mangizard.js

import { Enemy } from '../enemy.js';
import {
    BASE_PIXEL_SIZE, PLAYER_BASE_WIDTH_PIXELS, PLAYER_BASE_HEIGHT_PIXELS,
    ENEMY_BASE_SPEED, MANGIZARD_BASE_HP, MANGIZARD_SPEED_FACTOR,
    MANGIZARD_SAFE_DISTANCE, MANGIZARD_SHOOT_COOLDOWN, MANGIZARD_AURA_RADIUS,
    MANGIZARD_INITIAL_REFLECTIONS
} from '../constants.js';
import { getAngle, getRandomFloat } from '../utils.js'; // Dodano getRandomFloat
// Placeholder - będziemy potrzebować klasy pocisku Mangizarda
// UWAGA: Upewnij się, że ten plik istnieje i eksportuje MangizardProjectile
import { MangizardProjectile } from '../enemyBullet.js';

export class Mangizard extends Enemy {
    /**
     * @param {number} x - Początkowa pozycja X
     * @param {number} y - Początkowa pozycja Y
     * @param {number} healthMultiplier - Mnożnik zdrowia (np. zależny od poziomu)
     * @param {number} baseSpeed - Bazowa prędkość zwykłych wrogów
     */
    constructor(x, y, healthMultiplier = 1, baseSpeed = ENEMY_BASE_SPEED) {
        const health = Math.ceil(MANGIZARD_BASE_HP * healthMultiplier);
        // Mangizard używa wymiarów gracza jako bazowych
        super(x, y, PLAYER_BASE_WIDTH_PIXELS, PLAYER_BASE_HEIGHT_PIXELS, health, baseSpeed * MANGIZARD_SPEED_FACTOR);

        this.safeDistance = MANGIZARD_SAFE_DISTANCE;
        this.shootCooldown = MANGIZARD_SHOOT_COOLDOWN;
        this.shootCooldownTimer = this.shootCooldown * getRandomFloat(0.5, 1.0); // Losowy startowy cooldown
        this.reflectionsLeft = MANGIZARD_INITIAL_REFLECTIONS;
        this.auraRadius = MANGIZARD_AURA_RADIUS; // Do rysowania i potencjalnie logiki w game.js

         // Specyficzne ID dla tego typu wroga
         this.id = `mangizard_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    /**
     * Aktualizuje logikę Mangizarda: ruch (utrzymywanie dystansu) i strzelanie.
     * @param {number} deltaTime - Czas od ostatniej klatki.
     * @param {Player} player - Obiekt gracza.
     * @param {Game} game - Główny obiekt gry.
     */
    update(deltaTime, player, game) {
        if (!player || this.markedForDeletion) return; // Dodano sprawdzenie markedForDeletion

        const playerCenter = player.getCenter();
        const enemyCenter = this.getCenter();
        const dxPlayer = playerCenter.cx - enemyCenter.cx;
        const dyPlayer = playerCenter.cy - enemyCenter.cy;
        const distanceToPlayerSq = dxPlayer * dxPlayer + dyPlayer * dyPlayer;
        const safeDistanceSq = this.safeDistance * this.safeDistance;

        let moveX = 0;
        let moveY = 0;
        const angleToPlayer = Math.atan2(dyPlayer, dxPlayer);

        // Logika ruchu: uciekaj, jeśli gracz jest za blisko, podchodź, jeśli za daleko
        if (distanceToPlayerSq < safeDistanceSq * 0.8) { // Uciekaj (z histerezą 0.8)
            moveX = -Math.cos(angleToPlayer) * this.speed * deltaTime;
            moveY = -Math.sin(angleToPlayer) * this.speed * deltaTime;
        } else if (distanceToPlayerSq > safeDistanceSq * 1.2) { // Podchodź wolniej (z histerezą 1.2)
            moveX = Math.cos(angleToPlayer) * this.speed * 0.7 * deltaTime;
            moveY = Math.sin(angleToPlayer) * this.speed * 0.7 * deltaTime;
        }

        this.x += moveX;
        this.y += moveY;

        // Utrzymanie w granicach canvasa
        this.x = Math.max(0, Math.min(game.width - this.width, this.x));
        this.y = Math.max(0, Math.min(game.height - this.height, this.y));

        // Logika strzelania
        this.shootCooldownTimer -= deltaTime * 1000;
        if (this.shootCooldownTimer <= 0) {
            this.shootProjectile(playerCenter, game);
            this.shootCooldownTimer = this.shootCooldown; // Reset cooldownu
        }
    }

    /**
     * Tworzy i dodaje pocisk Mangizarda do gry.
     * @param {{cx: number, cy: number}} playerCenter - Środek gracza (cel).
     * @param {Game} game - Główny obiekt gry.
     */
    shootProjectile(playerCenter, game) {
        const { cx, cy } = this.getCenter();
        const angle = getAngle(cx, cy, playerCenter.cx, playerCenter.cy);
        game.addEnemyProjectile(new MangizardProjectile(cx, cy, angle));
    }

    /**
     * Próbuje odbić pocisk gracza lub przyjmuje obrażenia.
     * @param {number} amount - Ilość obrażeń.
     * @param {string} [type='bullet'] - Typ obrażeń.
     * @param {PlayerBullet} [bullet=null] - Pocisk, który trafił (jeśli type === 'bullet').
     * @param {Game} game - Referencja do obiektu gry (dla showFeedback). // <-- Dodano 'game'
     * @returns {boolean} - True, jeśli wróg zginął.
     */
    // Dodano 'game' jako argument
    takeDamage(amount, type = 'bullet', bullet = null, game) { // <-- Dodano 'game'
        if (type === 'bullet' && bullet && this.reflectionsLeft > 0) {
            bullet.reflect();
            this.reflectionsLeft--;
            // Użyj przekazanego 'game'
            if (game) game.showFeedback("ODBICIE!", 'cyan', 500); // <-- Poprawione użycie 'game'
            return false;
        } else {
            const died = super.takeDamage(amount, type); // Wywołaj logikę z klasy bazowej Enemy
            return died;
        }
    }


    /**
     * Rysuje Mangizarda (ciało mango + czapka + aura + licznik odbić).
     * @param {CanvasRenderingContext2D} ctx - Kontekst rysowania.
     */
    draw(ctx) {
        const pixelSize = BASE_PIXEL_SIZE * this.scale;
        const drawX = this.x;
        const drawY = this.y;
        const { cx, cy } = this.getCenter();

        // 1. Rysowanie Aury
        ctx.save();
        ctx.globalAlpha = 0.10 + Math.sin(Date.now() / 500) * 0.05;
        ctx.fillStyle = "purple";
        ctx.beginPath();
        ctx.arc(cx, cy, this.auraRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Rysowanie ciała Mango
        const color1="orange", color2="darkorange", color3="yellow", leafColor="green";
        const pixelsMango = [ /* ... piksele mango ... */
             [4,0,leafColor],[5,0,leafColor],[5,1,leafColor],[3,1,color3],[4,1,color1],[6,1,color1],[2,2,color3],[3,2,color1],[4,2,color1],[5,2,color1],[6,2,color1],[7,2,color2],[1,3,color3],[2,3,color1],[3,3,color1],[4,3,color1],[5,3,color1],[6,3,color1],[7,3,color2],[8,3,color2],[1,4,color3],[2,4,color1],[3,4,color1],[4,4,color1],[5,4,color1],[6,4,color1],[7,4,color2],[8,4,color2],[1,5,color3],[2,5,color1],[3,5,color1],[4,5,color1],[5,5,color1],[6,5,color1],[7,5,color2],[8,5,color2],[1,6,color3],[2,6,color1],[3,6,color1],[4,6,color1],[5,6,color1],[6,6,color1],[7,6,color2],[8,6,color2],[2,7,color3],[3,7,color1],[4,7,color1],[5,7,color1],[6,7,color1],[7,7,color2],[8,7,color2],[2,8,color3],[3,8,color1],[4,8,color1],[5,8,color1],[6,8,color1],[7,8,color2],[8,8,color2],[3,9,color3],[4,9,color1],[5,9,color1],[6,9,color1],[7,9,color2],[4,10,color3],[5,10,color1],[6,10,color2],[5,11,color2]
        ];
        ctx.save();
        pixelsMango.forEach(px => {
            ctx.fillStyle = px[2];
            ctx.fillRect(drawX + px[0] * pixelSize, drawY + px[1] * pixelSize, pixelSize, pixelSize);
        });

        // 3. Rysowanie Czapki
        const hatColor = "purple";
        const starColor = "yellow";
        const hatBaseY = drawY;
        const hatTipY = hatBaseY - 5 * pixelSize;
        const hatBaseX = drawX + 4.5 * pixelSize;
        ctx.fillStyle = hatColor;
        ctx.beginPath();
        ctx.moveTo(hatBaseX - 3 * pixelSize, hatBaseY);
        ctx.lineTo(hatBaseX + 3 * pixelSize, hatBaseY);
        ctx.lineTo(hatBaseX, hatTipY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = starColor;
        ctx.fillRect(hatBaseX - pixelSize / 2, hatTipY - pixelSize, pixelSize, pixelSize);
        ctx.restore();

        // 4. Pasek zdrowia
        this.drawHealthBar(ctx);

        // 5. Licznik odbić
        if (this.reflectionsLeft > 0) {
            ctx.save();
            ctx.fillStyle = "rgba(0, 255, 255, 0.9)";
            ctx.strokeStyle = "black";
            ctx.lineWidth = 2;
            ctx.font = `bold ${Math.max(10, 12 * this.scale)}px Arial`;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            const textX = cx;
            const textY = this.y - 8;
            ctx.strokeText(this.reflectionsLeft, textX, textY);
            ctx.fillText(this.reflectionsLeft, textX, textY);
            ctx.restore();
        }
    }
}