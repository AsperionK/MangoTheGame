// Plik: js/boss.js

import { GameObject } from './gameObject.js';
import {
    BASE_PIXEL_SIZE, BOSS_BASE_HP, BOSS_HP_MULTIPLIER, BOSS_SCALE_FACTOR,
    BOSS_BASE_SPEED, BOSS_LEVEL_SPEED_INCREASE, BOSS_ATTACK_COOLDOWN,
    BOSS_CHARGE_TELEGRAPH, BOSS_CHARGE_SPEED_MULTIPLIER, BOSS_LIGHTNING_TELEGRAPH,
    BOSS_LIGHTNING_COUNT, BOSS_LIGHTNING_DELAY, BOSS_LIGHTNING_WARNING_DURATION,
    BOSS_LIGHTNING_RADIUS_FACTOR, BOSS_SHIELD_ORBIT_DURATION, BOSS_SHIELD_COUNT,
    BOSS_SHIELD_WIDTH, BOSS_SHIELD_HEIGHT, BOSS_SHIELD_ORBIT_MIN_DIST,
    BOSS_SHIELD_BASE_ROT_SPEED, BOSS_SHIELD_MAX_ROT_SPEED, BOSS_CLONE_COUNT,
    PLAYER_BASE_WIDTH_PIXELS, BOSS_DAMAGE_FACTOR // Dodano BOSS_DAMAGE_FACTOR
} from './constants.js';
import { getAngle, calculateBossDamage } from './utils.js'; // Importujemy calculateBossDamage
import { spawnExplosion } from './particle.js';
// Placeholder - Klasy Shield/Clone nie są zdefiniowane jako osobne pliki w tym przykładzie
// import { BossShield } from './bossShield.js';
// import { BossClone } from './bossClone.js';

const BossStates = {
    ENTERING: 'entering', IDLE: 'idle', ATTACK_COOLDOWN: 'attack_cooldown',
    CHARGE_TELEGRAPH: 'charge_telegraph', CHARGE_MOVE: 'charge_move',
    LIGHTNING_TELEGRAPH: 'lightning_telegraph', LIGHTNING_STRIKE: 'lightning_strike',
    SHIELDING: 'shielding'
};


export class Boss extends GameObject {
    /**
     * @param {number} level - Poziom bossa (zaczynając od 0)
     * @param {number} canvasWidth
     * @param {number} canvasHeight
     * @param {Player} player - Referencja do obiektu gracza
     * @param {Game} game - Referencja do obiektu gry // <-- DODANO argument 'game'
     */
    constructor(level, canvasWidth, canvasHeight, player, game) { // <-- DODANO 'game'
        const scale = BOSS_SCALE_FACTOR;
        const baseSizePixels = 8;
        const size = baseSizePixels * BASE_PIXEL_SIZE * scale;
        // Początkowa pozycja nad ekranem
        super(canvasWidth / 2 - size / 2, -size, baseSizePixels, baseSizePixels, scale);

        this.level = level;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.playerRef = player; // Zachowujemy referencję do gracza (np. dla max HP przy obrażeniach)
        this.game = game; // <-- ZAPISANO referencję do gry

        // Statystyki zależne od poziomu
        this.maxHp = BOSS_BASE_HP * Math.pow(BOSS_HP_MULTIPLIER, level);
        this.hp = this.maxHp;
        this.baseSpeed = BOSS_BASE_SPEED + level * BOSS_LEVEL_SPEED_INCREASE;
        this.currentSpeed = this.baseSpeed;

        // Stan i ataki
        this.state = BossStates.ENTERING;
        this.attackCooldownTimer = BOSS_ATTACK_COOLDOWN / 2;
        this.attackTelegraphTimer = 0;
        this.isImmune = false;
        this.tintColor = null;
        this.markedForDeletion = false;

        // Atak - Szarża
        this.chargeTargetX = 0; this.chargeTargetY = 0; this.chargeSpeed = 0;
        this.chargeShakeAmount = 0; this.chargeAngle = 0;

        // Atak - Błyskawice
        this.lightningStrikesMax = BOSS_LIGHTNING_COUNT; this.lightningStrikesLeft = 0;
        this.lightningStrikeDelay = BOSS_LIGHTNING_DELAY; this.lightningWarningDuration = BOSS_LIGHTNING_WARNING_DURATION;
        this.lightningStrikeTimer = 0;
        // Oblicz promień na podstawie aktualnej skali gracza
        this.lightningRadius = (PLAYER_BASE_WIDTH_PIXELS * BASE_PIXEL_SIZE * this.playerRef.scale) * BOSS_LIGHTNING_RADIUS_FACTOR;

        // Atak - Tarcze i Klony
        this.shields = []; this.shieldCount = BOSS_SHIELD_COUNT;
        this.shieldOrbitDuration = BOSS_SHIELD_ORBIT_DURATION; this.shieldPhaseTimer = 0;

        this.id = `boss_${level}`;
    }

    update(deltaTime, player, game) { // 'game' jest tu przekazywane, ale mamy też this.game
        if (this.markedForDeletion) return;

        const timeDeltaMs = deltaTime * 1000;
        const playerCenter = player.getCenter();
        const bossCenter = this.getCenter();

        // Podstawowy ruch
        if (this.state === BossStates.IDLE || this.state === BossStates.ATTACK_COOLDOWN || this.state === BossStates.ENTERING) {
             if (this.state === BossStates.ENTERING) {
                 const targetY = this.canvasHeight / 4;
                 if (this.y < targetY) this.y = Math.min(targetY, this.y + this.baseSpeed * deltaTime);
                 else { this.state = BossStates.ATTACK_COOLDOWN; this.attackCooldownTimer = BOSS_ATTACK_COOLDOWN / 2; }
             } else {
                 const angle = getAngle(bossCenter.cx, bossCenter.cy, playerCenter.cx, playerCenter.cy);
                 this.x += Math.cos(angle) * this.baseSpeed * deltaTime;
                 this.y += Math.sin(angle) * this.baseSpeed * deltaTime;
             }
         }

        // Maszyna stanów
        switch (this.state) {
            case BossStates.ATTACK_COOLDOWN:
                this.attackCooldownTimer -= timeDeltaMs;
                if (this.attackCooldownTimer <= 0) {
                    // Używamy this.game zapisanego w konstruktorze
                    this.chooseNextAttack(playerCenter /*, this.game*/); // game nie musi być przekazywane
                }
                break;

            case BossStates.CHARGE_TELEGRAPH:
                this.attackTelegraphTimer -= timeDeltaMs;
                this.chargeShakeAmount = Math.random() * 4 - 2;
                if (this.attackTelegraphTimer <= 0) {
                    this.state = BossStates.CHARGE_MOVE; this.tintColor = null; this.chargeShakeAmount = 0;
                    this.chargeSpeed = this.baseSpeed * BOSS_CHARGE_SPEED_MULTIPLIER;
                    this.chargeAngle = getAngle(bossCenter.cx, bossCenter.cy, this.chargeTargetX, this.chargeTargetY);
                }
                break;

            case BossStates.CHARGE_MOVE:
                const moveAmount = this.chargeSpeed * deltaTime;
                this.x += Math.cos(this.chargeAngle) * moveAmount; this.y += Math.sin(this.chargeAngle) * moveAmount;
                if (this.x <= 0 || this.x + this.width >= this.canvasWidth || this.y <= 0 || this.y + this.height >= this.canvasHeight) {
                    this.state = BossStates.ATTACK_COOLDOWN; this.attackCooldownTimer = BOSS_ATTACK_COOLDOWN;
                }
                // Kolizja z graczem obsługiwana w Game.handleCollisions
                break;

            case BossStates.LIGHTNING_TELEGRAPH:
                 this.attackTelegraphTimer -= timeDeltaMs;
                 if (this.attackTelegraphTimer <= 0) {
                     this.state = BossStates.LIGHTNING_STRIKE; this.tintColor = null;
                     this.lightningStrikesLeft = this.lightningStrikesMax; this.lightningStrikeTimer = this.lightningStrikeDelay / 2;
                     this.game.clearWarningCircles(); // Używamy this.game
                 }
                 break;

             case BossStates.LIGHTNING_STRIKE:
                 this.lightningStrikeTimer -= timeDeltaMs;
                 if (this.lightningStrikeTimer <= 0 && this.lightningStrikesLeft > 0) {
                    this.createLightningWarning(player /*, this.game*/); // game nie musi być przekazywane
                    this.lightningStrikesLeft--; this.lightningStrikeTimer = this.lightningStrikeDelay;
                 }
                 if (this.lightningStrikesLeft <= 0 && this.game.warningCircles.length === 0) { // Używamy this.game
                     this.state = BossStates.ATTACK_COOLDOWN; this.attackCooldownTimer = BOSS_ATTACK_COOLDOWN;
                 }
                 break;

            case BossStates.SHIELDING:
                 this.shieldPhaseTimer += timeDeltaMs;
                 if (this.shieldPhaseTimer >= this.shieldOrbitDuration) {
                     this.state = BossStates.ATTACK_COOLDOWN; this.attackCooldownTimer = BOSS_ATTACK_COOLDOWN;
                     this.isImmune = false; this.shields = []; this.game.clearBossClones(); // Używamy this.game
                 } else {
                     this.updateShields(deltaTime, bossCenter);
                 }
                 break;
        }

        // Granice ekranu
        this.x = Math.max(0, Math.min(this.canvasWidth - this.width, this.x));
        this.y = Math.max(0, Math.min(this.canvasHeight - this.height, this.y));
    }

    /**
     * Wybiera i inicjuje następny atak Bossa.
     * @param {{cx: number, cy: number}} playerCenter
     */
    // Usunięto argument 'game' - używamy this.game
    chooseNextAttack(playerCenter) { // <-- Usunięto 'game'
        const choice = Math.random();
        if (choice < 0.33) {
            this.state = BossStates.CHARGE_TELEGRAPH; this.attackTelegraphTimer = BOSS_CHARGE_TELEGRAPH;
            this.tintColor = 'rgba(255,0,0,0.3)'; this.chargeTargetX = playerCenter.cx; this.chargeTargetY = playerCenter.cy;
        } else if (choice < 0.66) {
            this.state = BossStates.LIGHTNING_TELEGRAPH; this.attackTelegraphTimer = BOSS_LIGHTNING_TELEGRAPH;
            this.tintColor = 'rgba(255,100,0,0.4)';
        } else {
            this.state = BossStates.SHIELDING; this.isImmune = true; this.shieldPhaseTimer = 0;
            this.shields = []; const angleIncrement = (Math.PI * 2) / this.shieldCount;
            for (let i = 0; i < this.shieldCount; i++) {
                this.shields.push({ angle: angleIncrement * i, distance: BOSS_SHIELD_ORBIT_MIN_DIST, x: 0, y: 0, width: BOSS_SHIELD_WIDTH, height: BOSS_SHIELD_HEIGHT });
            }
             // Użyj this.game zapisanego w konstruktorze
             this.game.spawnBossClones(BOSS_CLONE_COUNT, this.getCenter()); // <-- ZMIANA: Użyto this.game
        }
    }

    updateShields(deltaTime, bossCenter) {
         const progress = this.shieldPhaseTimer / this.shieldOrbitDuration;
         const distanceFactor = Math.sin(progress * Math.PI);
         const maxDist = Math.min(this.canvasWidth, this.canvasHeight) / 2.5 - BOSS_SHIELD_HEIGHT;
         const currentDistance = BOSS_SHIELD_ORBIT_MIN_DIST + distanceFactor * (maxDist - BOSS_SHIELD_ORBIT_MIN_DIST);
         const speedFactor = Math.sin(progress * Math.PI);
         const currentRotationSpeed = BOSS_SHIELD_BASE_ROT_SPEED + speedFactor * (BOSS_SHIELD_MAX_ROT_SPEED - BOSS_SHIELD_BASE_ROT_SPEED);
         this.shields.forEach(shield => {
             shield.angle = (shield.angle + currentRotationSpeed * deltaTime) % (Math.PI * 2);
             shield.distance = currentDistance;
             shield.x = bossCenter.cx + Math.cos(shield.angle) * shield.distance - shield.width / 2;
             shield.y = bossCenter.cy + Math.sin(shield.angle) * shield.distance - shield.height / 2;
         });
     }

     /**
      * Tworzy obiekt ostrzeżenia przed piorunem i dodaje go do gry.
      * @param {Player} player
      */
      // Usunięto argument 'game' - używamy this.game
     createLightningWarning(player) { // <-- Usunięto 'game'
        let targetX = player.x + player.width / 2; let targetY = player.y + player.height / 2;
        let playerDX = 0; let playerDY = 0;
        // Użyj this.game do dostępu do inputHandlera
        if (this.game.inputHandler.isKeyDown("a")) playerDX -= 1; if (this.game.inputHandler.isKeyDown("d")) playerDX += 1;
        if (this.game.inputHandler.isKeyDown("w")) playerDY -= 1; if (this.game.inputHandler.isKeyDown("s")) playerDY += 1;
        if (playerDX !== 0 || playerDY !== 0) {
            const playerAngle = Math.atan2(playerDY, playerDX);
            const predictionTime = this.lightningWarningDuration / 1000;
            targetX += Math.cos(playerAngle) * player.effectiveSpeed * predictionTime;
            targetY += Math.sin(playerAngle) * player.effectiveSpeed * predictionTime;
        }
        targetX = Math.max(this.lightningRadius, Math.min(this.canvasWidth - this.lightningRadius, targetX));
        targetY = Math.max(this.lightningRadius, Math.min(this.canvasHeight - this.lightningRadius, targetY));

        // Dodaj ostrzeżenie używając this.game
        this.game.addWarningCircle({ // <-- ZMIANA: Użyto this.game
            x: targetX, y: targetY, radius: this.lightningRadius,
            creationTime: Date.now(), duration: this.lightningWarningDuration,
            damage: calculateBossDamage(this.playerRef.maxLives, BOSS_DAMAGE_FACTOR)
        });
     }

    takeDamage(amount) {
        if (this.isImmune || this.state === BossStates.ENTERING) return false;
        this.hp -= amount;
        if (this.hp <= 0) { this.hp = 0; this.markedForDeletion = true; return true; }
        return false;
    }

    draw(ctx) {
        const scale = BASE_PIXEL_SIZE * this.scale; let drawX = this.x; let drawY = this.y;
        if (this.state === BossStates.CHARGE_TELEGRAPH) { drawX += this.chargeShakeAmount; drawY += this.chargeShakeAmount; }
        const black = "#333"; const white = "#EEE";
        const pixels = [ ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'], ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'], ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'], ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'], ['C', 'C', 'B', 'C', 'B', 'C', 'B', 'B'], ['C', 'C', 'B', 'C', 'B', 'C', 'B', 'B'], ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'], ['C', 'C', 'C', 'C', 'B', 'B', 'B', 'B'] ];
        ctx.save();
        for (let r = 0; r < 8; r++) { for (let c = 0; c < 8; c++) { const pixelType = pixels[r][c]; let pixelColor; if (pixelType === 'C') { pixelColor = ((r === 4 || r === 5) && c === 2) ? white : black; } else { pixelColor = ((r === 4 || r === 5) && c === 5) ? black : white; } ctx.fillStyle = pixelColor; ctx.fillRect(drawX + c * scale, drawY + r * scale, scale, scale); } }
        if (this.tintColor) { ctx.globalAlpha = 0.4; ctx.fillStyle = this.tintColor; ctx.fillRect(drawX, drawY, this.width, this.height); ctx.globalAlpha = 1.0; }
        ctx.restore();
        this.drawHealthBar(ctx);
        this.drawShields(ctx);
    }

     drawHealthBar(ctx) {
         if (this.hp > 0) {
             const barWidth = this.width * 0.8; const barHeight = 10; const barX = this.x + (this.width - barWidth) / 2; const barY = this.y - barHeight - 8; const hpRatio = this.hp / this.maxHp;
             ctx.save(); ctx.fillStyle = "grey"; ctx.fillRect(barX, barY, barWidth, barHeight);
             ctx.fillStyle = "red"; ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
             ctx.strokeStyle = "white"; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barWidth, barHeight);
             ctx.restore();
         }
     }

     drawShields(ctx) {
         if (!this.shields || this.shields.length === 0) return;
         ctx.save();
         this.shields.forEach(shield => { ctx.fillStyle = "#8B4513"; ctx.strokeStyle = "#A0522D"; ctx.lineWidth = 2; ctx.fillRect(shield.x, shield.y, shield.width, shield.height); ctx.strokeRect(shield.x, shield.y, shield.width, shield.height); });
         ctx.lineWidth = 1; ctx.restore();
     }
}