// Plik: js/player.js

import { GameObject } from './gameObject.js';
import { PlayerBullet } from './playerBullet.js';
import { BigMango } from './bigMango.js';
import { FatMango } from './enemies/fatMango.js'; // Potrzebne do instanceof w updateLaser
import {
    BASE_PIXEL_SIZE,
    PLAYER_BASE_WIDTH_PIXELS, PLAYER_BASE_HEIGHT_PIXELS,
    PLAYER_BASE_SPEED, BASE_HEALTH, SPEED_PENALTY_PER_EXTRA_LIFE,
    SCALE_INCREASE_PER_EXTRA_LIFE, MIN_PLAYER_SPEED, BASE_BULLET_SPEED,
    BASE_SHOOT_COOLDOWN, MIN_SHOOT_COOLDOWN, DASH_COOLDOWN, DASH_DURATION,
    DASH_IMMUNITY_DURATION, HIT_IMMUNITY_DURATION, DASH_DISTANCE_BASE,
    DASH_DISTANCE_BONUS_PER_LEVEL, LASER_ABILITY_COOLDOWN, LASER_CHARGE_TIME,
    LASER_DURATION, LASER_BASE_DAMAGE_PER_SECOND, LASER_TICK_RATE, LASER_WIDTH,
    BIG_MANGO_ABILITY_COOLDOWN, BIG_MANGO_DAMAGE_MULTIPLIER, MANGO_BLOCK_MAX_STAMINA,
    MANGO_BLOCK_IMMUNITY_DURATION, MANGO_BLOCK_CHARGE_REGEN_TIME_PER_CHARGE,
    MANGO_BLOCK_FULL_COOLDOWN, MANGNETO_ABILITY_COOLDOWN, UPGRADE_IMMUNITY_DURATION,
    // Stałe dla Magnetycznego Ciska
    MAGNETIC_CISK_BASE_RANGE, MAGNETIC_CISK_RANGE_INCREASE_PER_LEVEL
} from './constants.js';
import { getAngle, checkLineRectCollision } from './utils.js';

export class Player extends GameObject {
    constructor(x, y, canvasWidth, canvasHeight, game) {
        super(x, y, PLAYER_BASE_WIDTH_PIXELS, PLAYER_BASE_HEIGHT_PIXELS);
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.game = game;
        this.reset(); // Wywołaj reset, aby ustawić wszystkie wartości początkowe
    }

    reset() {
        this.score = 0;
        this.maxLives = BASE_HEALTH;
        this.lives = this.maxLives;
        this.baseSpeed = PLAYER_BASE_SPEED;
        this.damage = 1;
        this.scale = 1.0;
        this.bulletSpeed = BASE_BULLET_SPEED;
        this.shootCooldown = BASE_SHOOT_COOLDOWN;
        this.lastShotTime = 0;
        this.collectedUpgrades = [];

        // Ulepszenia zależne od stanu
        this.magneticCiskLevel = 0; // Reset poziomu Magnetycznego Ciska

        // Obliczenia początkowe
        this.calculatePlayerScale();
        this.calculateEffectiveSpeed();

        // Stan Zrywu (Dash)
        this.canDash = false;
        this.dashCooldown = DASH_COOLDOWN;
        this.lastDashTime = 0;
        this.dashDuration = DASH_DURATION;
        this.dashEndTime = 0;
        this.dashDistanceBase = DASH_DISTANCE_BASE;
        this.dashDistanceBonusPerLevel = DASH_DISTANCE_BONUS_PER_LEVEL;
        this.dashLevel = 0;
        this.dashSpeed = 0;
        this.isDashing = false;
        this.dashAngle = 0;

        // Stan Odporności
        this.dashImmunityDuration = DASH_IMMUNITY_DURATION;
        this.dashImmunityEndTime = 0;
        this.isDashImmune = false;
        this.hitImmunityDuration = HIT_IMMUNITY_DURATION;
        this.hitImmunityEndTime = 0;
        this.isHitImmune = false;
        this.upgradeImmunityDuration = UPGRADE_IMMUNITY_DURATION;
        this.upgradeImmunityEndTime = 0;
        this.isUpgradeImmune = false;
        this.isTakingDamage = false; // Do wizualnego efektu

        // Umiejętności Specjalne
        this.specialAbility = null;
        this.specialCooldown = 0;
        this.lastSpecialTime = 0;

        // Stan Lasera
        this.isChargingLaser = false;
        this.laserChargeTimer = 0;
        this.isFiringLaser = false;
        this.laserEndTime = 0;
        this.laserAngle = 0;
        this.laserLastDamageTime = 0;

        // Stan Mango Block
        this.stamina = MANGO_BLOCK_MAX_STAMINA;
        this.lastStaminaRegenTime = 0;
        this.blockImmunityEndTime = 0;
        this.isBlockImmune = false;
        this.isOnFullCooldown = false; // Dotyczy cooldownu po zużyciu całej staminy
        this.fullCooldownEndTime = 0;

        // Tryb Eksperta
        this.isExpertModeActive = false;

         // Reset pozycji (może być potrzebne, jeśli reset jest wywoływany w trakcie gry)
         // this.x = this.canvasWidth / 4;
         // this.y = this.canvasHeight / 2;
    }

    // Oblicza efektywną prędkość (może uwzględniać kary/bonusy)
    calculateEffectiveSpeed() {
        // Na razie prosta implementacja, ale można rozbudować
        this.effectiveSpeed = this.baseSpeed;
        // Ograniczenie minimalnej prędkości
        // this.effectiveSpeed = Math.max(MIN_PLAYER_SPEED, this.effectiveSpeed);
    }

    // Oblicza skalę gracza na podstawie max żyć
    calculatePlayerScale() {
        const scaleBonus = Math.max(0, this.maxLives - BASE_HEALTH) * SCALE_INCREASE_PER_EXTRA_LIFE;
        this.scale = 1.0 + scaleBonus;
        this.updateDimensions(); // Ważne, aby zaktualizować width/height po zmianie skali
    }

    update(deltaTime, inputHandler, game) {
        const now = Date.now();

        // Aktualizacja timerów odporności
        if (this.isUpgradeImmune && now >= this.upgradeImmunityEndTime) this.isUpgradeImmune = false;
        if (this.isDashImmune && now >= this.dashImmunityEndTime) this.isDashImmune = false;
        if (this.isHitImmune && now >= this.hitImmunityEndTime) {
            this.isHitImmune = false;
            this.isTakingDamage = false; // Zakończ efekt wizualny
        }
        if (this.isBlockImmune && now >= this.blockImmunityEndTime) this.isBlockImmune = false;

        // Logika ruchu (uwzględnia zryw)
        this.handleMovement(deltaTime, inputHandler);

        // Logika specyficznych umiejętności
        if (this.specialAbility === 'special_mango_block') this.updateStamina(now);
        if (this.specialAbility === 'special_laser') this.updateLaser(deltaTime, now, inputHandler.getMousePosition(), game);

        // Strzelanie
        if (inputHandler.isLeftMouseButtonDown()) {
            this.attemptShoot(now, inputHandler.getMousePosition(), game.bullets);
        }

        // Utrzymanie w granicach ekranu
        this.x = Math.max(0, Math.min(this.canvasWidth - this.width, this.x));
        this.y = Math.max(0, Math.min(this.canvasHeight - this.height, this.y));
    }

    handleMovement(deltaTime, inputHandler) {
        const now = Date.now();

        // Obsługa zrywu
        if (this.isDashing) {
            if (now >= this.dashEndTime) {
                this.isDashing = false; // Zakończ zryw
            } else {
                // Kontynuuj ruch zrywu
                const move = this.dashSpeed * deltaTime;
                this.x += Math.cos(this.dashAngle) * move;
                this.y += Math.sin(this.dashAngle) * move;
                return; // Jeśli trwa zryw, nie wykonuj normalnego ruchu
            }
        }

        // Normalny ruch na podstawie inputu
        let dx = 0, dy = 0;
        if (inputHandler.isKeyDown("a")) dx -= 1;
        if (inputHandler.isKeyDown("d")) dx += 1;
        if (inputHandler.isKeyDown("w")) dy -= 1;
        if (inputHandler.isKeyDown("s")) dy += 1;

        if (dx !== 0 || dy !== 0) {
            // Normalizuj wektor ruchu, aby prędkość była stała niezależnie od kierunku
            const angle = Math.atan2(dy, dx);
            this.x += Math.cos(angle) * this.effectiveSpeed * deltaTime;
            this.y += Math.sin(angle) * this.effectiveSpeed * deltaTime;
        }
    }

    updateStamina(currentTime) {
        // Regeneracja staminy tylko jeśli nie trwa pełny cooldown
        if (this.isOnFullCooldown) {
            if (currentTime >= this.fullCooldownEndTime) {
                this.isOnFullCooldown = false;
                this.stamina = MANGO_BLOCK_MAX_STAMINA; // Odnów całą staminę
                this.lastStaminaRegenTime = currentTime; // Zresetuj czas ostatniej regeneracji
            }
            return; // Nie rób nic więcej, jeśli trwa pełny cooldown
        }

        // Regeneruj ładunek, jeśli nie jest pełny i nie trwa odporność bloku
        if (this.stamina < MANGO_BLOCK_MAX_STAMINA && !this.isBlockImmune) {
            if (currentTime - this.lastStaminaRegenTime >= MANGO_BLOCK_CHARGE_REGEN_TIME_PER_CHARGE) {
                this.stamina++;
                this.lastStaminaRegenTime = currentTime; // Zaktualizuj czas tylko po pełnej regeneracji ładunku
            }
        }
    }

    updateLaser(deltaTime, currentTime, mousePos, game) {
        const timeDeltaMs = deltaTime * 1000;

        // Ładowanie lasera
        if (this.isChargingLaser) {
            this.laserChargeTimer -= timeDeltaMs;
            if (this.laserChargeTimer <= 0) {
                this.isChargingLaser = false;
                this.isFiringLaser = true;
                this.laserEndTime = currentTime + LASER_DURATION;
                this.laserLastDamageTime = 0; // Reset czasu ostatniego ticka obrażeń
            }
        }

        // Strzelanie laserem
        if (this.isFiringLaser) {
            if (currentTime >= this.laserEndTime) {
                this.isFiringLaser = false; // Koniec strzelania
            } else {
                // Ustaw kąt lasera w kierunku myszy
                const { cx, cy } = this.getCenter();
                this.laserAngle = getAngle(cx, cy, mousePos.x, mousePos.y);

                // Zadawaj obrażenia co tick
                if (currentTime - this.laserLastDamageTime >= LASER_TICK_RATE) {
                    this.laserLastDamageTime = currentTime;
                    const effectiveLaserDamagePerTick = (LASER_BASE_DAMAGE_PER_SECOND * this.damage) / (1000 / LASER_TICK_RATE);

                    // Oblicz punkt końcowy lasera (daleko poza ekranem)
                    const laserEndX = cx + Math.cos(this.laserAngle) * Math.max(this.canvasWidth, this.canvasHeight) * 1.5;
                    const laserEndY = cy + Math.sin(this.laserAngle) * Math.max(this.canvasWidth, this.canvasHeight) * 1.5;

                    // Sprawdź kolizje z wrogami
                    const enemiesToCheck = [...game.enemies, ...game.fatMangoes, ...game.mangizards];
                    enemiesToCheck.forEach(enemy => {
                        if (enemy && !enemy.markedForDeletion && enemy.health > 0 &&
                            checkLineRectCollision(cx, cy, laserEndX, laserEndY, enemy.x, enemy.y, enemy.width, enemy.height))
                        {
                            const died = enemy.takeDamage(effectiveLaserDamagePerTick, 'laser');
                            if (died && !(enemy instanceof FatMango)) { // Gruby mango nie dropi standardowo
                                enemy.dropLoot(game);
                            }
                        }
                    });

                    // Sprawdź kolizje z bossem (jeśli istnieje i nie jest odporny)
                    if (game.boss && !game.boss.markedForDeletion && !game.boss.isImmune) {
                        if (checkLineRectCollision(cx, cy, laserEndX, laserEndY, game.boss.x, game.boss.y, game.boss.width, game.boss.height)) {
                            const bossDied = game.boss.takeDamage(effectiveLaserDamagePerTick);
                            // EndBossFight jest wywoływane w takeDamage bossa
                        }
                    }
                    // Sprawdź kolizje z ćwiartkami bossa
                     if (game.bossQuarters && game.bossQuarters.length > 0) {
                        game.bossQuarters.forEach(quarter => {
                             if (!quarter.markedForDeletion &&
                                 checkLineRectCollision(cx, cy, laserEndX, laserEndY, quarter.x, quarter.y, quarter.width, quarter.height))
                             {
                                 quarter.takeDamage(effectiveLaserDamagePerTick); // takeDamage ćwiartki samo sprawdzi, czy zginęła
                             }
                        });
                     }
                }
            }
        }
    }

    canStartDash(currentTime) {
        return this.canDash && !this.isDashing && (currentTime - this.lastDashTime >= this.dashCooldown);
    }

    startDash(inputHandler, currentTime) {
        if (!this.canStartDash(currentTime)) return;

        this.isDashing = true;
        this.isDashImmune = true; // Odporność podczas zrywu
        this.lastDashTime = currentTime;
        this.dashEndTime = this.lastDashTime + this.dashDuration;
        this.dashImmunityEndTime = this.lastDashTime + this.dashImmunityDuration; // Czas trwania odporności

        // Określ kierunek zrywu
        let dx = 0, dy = 0;
        if (inputHandler.isKeyDown("a")) dx -= 1;
        if (inputHandler.isKeyDown("d")) dx += 1;
        if (inputHandler.isKeyDown("w")) dy -= 1;
        if (inputHandler.isKeyDown("s")) dy += 1;

        const mousePos = inputHandler.getMousePosition();
        const { cx, cy } = this.getCenter();

        if (dx === 0 && dy === 0) { // Jeśli gracz stoi w miejscu, zrywaj w kierunku myszy
            this.dashAngle = getAngle(cx, cy, mousePos.x, mousePos.y);
        } else { // W przeciwnym razie, zrywaj w kierunku ruchu
            this.dashAngle = Math.atan2(dy, dx);
        }

        // Oblicz prędkość zrywu na podstawie dystansu i czasu trwania
        const dist = this.dashDistanceBase + Math.max(0, this.dashLevel - 1) * this.dashDistanceBonusPerLevel;
        this.dashSpeed = dist / (this.dashDuration / 1000.0); // Dystans / czas w sekundach
    }

    attemptShoot(currentTime, mousePos, bulletsArray) {
        if (currentTime - this.lastShotTime >= this.shootCooldown) {
            this.shoot(mousePos, bulletsArray);
            this.lastShotTime = currentTime;
        }
    }

    shoot(mousePos, bulletsArray) {
        const { cx, cy } = this.getCenter();
        const angle = getAngle(cx, cy, mousePos.x, mousePos.y);
        const damage = this.damage;
        // Użyj getUpgradeValue do pobrania aktualnego stanu ulepszeń
        const doubleShotCount = this.game.getUpgradeValue('doubleShot', 'count', 1);
        const pierceCount = this.game.getUpgradeValue('piercing', 'pierceCount', 1) - 1; // -1 bo pierceCount=1 to brak przebicia

        // Sprawdź poziom Magnetycznego Ciska
        const magneticLevel = this.magneticCiskLevel;
        const isHoming = magneticLevel > 0;
        let homingRange = 0;
        if (isHoming) {
            homingRange = MAGNETIC_CISK_BASE_RANGE + Math.max(0, magneticLevel - 1) * MAGNETIC_CISK_RANGE_INCREASE_PER_LEVEL;
        }

        // Funkcja pomocnicza do tworzenia pocisków
        const createBullet = (offsetAngle = 0) => {
            return new PlayerBullet(
                cx, cy, angle + offsetAngle,
                this.bulletSpeed, damage, pierceCount,
                isHoming, homingRange // Przekaż parametry namierzania
            );
        };

        // Stwórz główny pocisk
        bulletsArray.push(createBullet());

        // Stwórz dodatkowe pociski dla DoubleShot
        if (doubleShotCount > 1) {
            const spread = 0.15; // Kąt rozrzutu dla dodatkowych pocisków
            for (let i = 1; i < doubleShotCount; i++) {
                // Symetryczny rozrzut
                bulletsArray.push(createBullet(i * spread));
                bulletsArray.push(createBullet(-i * spread));
            }
        }

        // Odtwórz dźwięk strzału
        if (this.game.shootSoundBuffer) this.game.playSound(this.game.shootSoundBuffer);
    }

    canUseSpecialAbility(currentTime) {
        if (!this.specialAbility) return false;
        switch (this.specialAbility) {
            case 'special_laser':
                return currentTime - this.lastSpecialTime >= this.specialCooldown && !this.isChargingLaser && !this.isFiringLaser;
            case 'special_big_mango':
            case 'special_mangneto':
                return currentTime - this.lastSpecialTime >= this.specialCooldown;
            case 'special_mango_block':
                return !this.isOnFullCooldown && this.stamina > 0; // Można użyć, jeśli jest stamina i nie ma pełnego cooldownu
            default:
                return false;
        }
    }

    activateMangneto(pickupsArray) {
        // Znajdź wszystkie monety, które nie orbitują
        pickupsArray.forEach(pickup => {
            // Upewnij się, że metoda istnieje i obiekt jest monetą
            if (pickup && typeof pickup.startOrbiting === 'function' && pickup.type === 'coin' && !pickup.isOrbiting && !pickup.isSnappingToOrbit) {
                pickup.startOrbiting(this); // Rozpocznij orbitowanie wokół tego gracza
            }
        });
         // Dźwięk Mangneto?
    }

    useSpecialAbility(currentTime, mousePos) {
        if (!this.canUseSpecialAbility(currentTime)) return;

        switch (this.specialAbility) {
            case 'special_laser':
                this.isChargingLaser = true;
                this.laserChargeTimer = LASER_CHARGE_TIME;
                this.lastSpecialTime = currentTime; // Rozpocznij cooldown
                break;
            case 'special_big_mango':
                this.shootBigMango(mousePos, this.game.bigMangoes);
                this.lastSpecialTime = currentTime; // Rozpocznij cooldown
                break;
            case 'special_mango_block':
                this.activateMangoBlock(currentTime);
                // Cooldown Mango Block jest zarządzany przez system staminy/pełnego cooldownu
                break;
            case 'special_mangneto':
                this.activateMangneto(this.game.pickups);
                this.lastSpecialTime = currentTime; // Rozpocznij cooldown
                 this.game.showFeedback("MAGNEZ!", 'magenta', 800);
                break;
        }
    }

    shootBigMango(mousePos, bigMangoesArray) {
        const { cx, cy } = this.getCenter();
        const angle = getAngle(cx, cy, mousePos.x, mousePos.y);
        const mangoDamage = this.damage * BIG_MANGO_DAMAGE_MULTIPLIER;
        bigMangoesArray.push(new BigMango(cx, cy, angle, mangoDamage));
         // Dźwięk Big Mango?
    }

    activateMangoBlock(currentTime) {
        if (this.stamina > 0 && !this.isOnFullCooldown) {
            this.stamina--;
            this.isBlockImmune = true; // Aktywuj odporność bloku
            this.blockImmunityEndTime = currentTime + MANGO_BLOCK_IMMUNITY_DURATION;
            this.lastStaminaRegenTime = currentTime; // Resetuj timer regeneracji dla ostatniego zużytego ładunku

            // Jeśli zużyto ostatni ładunek, rozpocznij pełny cooldown
            if (this.stamina === 0) {
                this.isOnFullCooldown = true;
                this.fullCooldownEndTime = currentTime + MANGO_BLOCK_FULL_COOLDOWN;
            }
            this.game.showFeedback("BLOK!", 'cyan', MANGO_BLOCK_IMMUNITY_DURATION);
             // Dźwięk bloku?
        }
    }

    /**
     * Sprawdza, czy gracz jest aktualnie odporny na obrażenia z jakiegokolwiek źródła.
     * @returns {boolean} True, jeśli gracz jest odporny.
     */
    isImmune() {
        const now = Date.now(); // Pobierz aktualny czas wewnątrz metody dla pewności
        // Sprawdź wszystkie aktywne flagi odporności i ich timery
        return (this.isDashImmune && now < this.dashImmunityEndTime) ||
               (this.isHitImmune && now < this.hitImmunityEndTime) ||
               (this.isBlockImmune && now < this.blockImmunityEndTime) ||
               (this.isUpgradeImmune && now < this.upgradeImmunityEndTime);
    }


    takeDamage(amount) {
        if (this.isImmune()) {
            //console.log("Gracz odporny, brak obrażeń.");
            return false; // Nie przyjmuj obrażeń, jeśli odporny
        }

        //console.log(`Gracz otrzymuje ${amount} obrażeń.`);
        this.lives -= amount;
        this.isTakingDamage = true; // Aktywuj efekt wizualny
        this.isHitImmune = true; // Aktywuj odporność po trafieniu
        this.hitImmunityEndTime = Date.now() + this.hitImmunityDuration;

        // Dźwięk otrzymania obrażeń?
        // if (this.game.playerHitSound) this.game.playSound(this.game.playerHitSound);

        if (this.lives <= 0) {
            this.lives = 0;
            //console.log("Gracz zginął.");
            // Stan GAME_OVER jest ustawiany w pętli gry
            return true; // Zwraca true, że obrażenia zostały przyjęte (i gracz zginął)
        }
        return true; // Gracz otrzymał obrażenia, ale przeżył
    }

    heal(amount) {
        this.lives = Math.min(this.maxLives, this.lives + amount);
    }

    addScore(amount) {
        this.score += amount;
        this.game.checkScoreForUpgrade(); // Sprawdź, czy osiągnięto próg ulepszenia
    }

    collectCoin() {
        this.addScore(1); // Moneta daje 1 punkt
         // Dźwięk zebrania monety?
         // if (this.game.coinSound) this.game.playSound(this.game.coinSound);
    }

    collectMedkit() {
        if (this.lives < this.maxLives) {
            this.heal(1); // Apteczka leczy 1 HP
             // Dźwięk zebrania apteczki?
            return true; // Zebrano pomyślnie
        }
        return false; // Nie zebrano (pełne życie)
    }

    // Ustawia umiejętność specjalną i jej cooldown
    setSpecialAbility(abilityId) {
        this.specialAbility = abilityId;
        switch (abilityId) {
            case 'special_laser':
                this.specialCooldown = LASER_ABILITY_COOLDOWN;
                break;
            case 'special_big_mango':
                this.specialCooldown = BIG_MANGO_ABILITY_COOLDOWN;
                break;
            case 'special_mango_block':
                this.specialCooldown = 0; // Cooldown zarządzany przez staminę
                this.stamina = MANGO_BLOCK_MAX_STAMINA; // Reset staminy przy wyborze
                this.lastStaminaRegenTime = Date.now();
                this.isOnFullCooldown = false; // Anuluj pełny cooldown
                break;
            case 'special_mangneto':
                this.specialCooldown = MANGNETO_ABILITY_COOLDOWN;
                break;
            default:
                this.specialCooldown = 0;
        }
        this.lastSpecialTime = 0; // Zresetuj czas ostatniego użycia
    }

    draw(ctx) {
        const pixelSize = BASE_PIXEL_SIZE * this.scale;
        const drawX = this.x;
        const drawY = this.y;

        ctx.save();

        // Efekt migania, jeśli gracz jest odporny
        if (this.isImmune()) {
            ctx.globalAlpha = (Math.floor(Date.now() / 100) % 2 === 0) ? 0.5 : 0.9;
        }

        // Zmień kolory, jeśli gracz otrzymuje obrażenia (isTakingDamage)
        const c1 = this.isTakingDamage ? 'rgba(255,100,100,0.9)' : "orange";
        const c2 = this.isTakingDamage ? 'rgba(200,50,50,0.9)' : "darkorange";
        const c3 = this.isTakingDamage ? 'rgba(255,150,150,0.9)' : "yellow";
        const lC = this.isTakingDamage ? 'rgba(100,0,0,0.9)' : "green";

        // Definicja pikseli gracza (mango)
        const pxs = [
            [4,0,lC],[5,0,lC], // Liść góra
            [5,1,lC], // Liść
            [3,1,c3],[4,1,c1],[6,1,c1], // Rząd 1
            [2,2,c3],[3,2,c1],[4,2,c1],[5,2,c1],[6,2,c1],[7,2,c2], // Rząd 2
            [1,3,c3],[2,3,c1],[3,3,c1],[4,3,c1],[5,3,c1],[6,3,c1],[7,3,c2],[8,3,c2], // Rząd 3
            [1,4,c3],[2,4,c1],[3,4,c1],[4,4,c1],[5,4,c1],[6,4,c1],[7,4,c2],[8,4,c2], // Rząd 4
            [1,5,c3],[2,5,c1],[3,5,c1],[4,5,c1],[5,5,c1],[6,5,c1],[7,5,c2],[8,5,c2], // Rząd 5
            [1,6,c3],[2,6,c1],[3,6,c1],[4,6,c1],[5,6,c1],[6,6,c1],[7,6,c2],[8,6,c2], // Rząd 6
            [2,7,c3],[3,7,c1],[4,7,c1],[5,7,c1],[6,7,c1],[7,7,c2],[8,7,c2], // Rząd 7
            [2,8,c3],[3,8,c1],[4,8,c1],[5,8,c1],[6,8,c1],[7,8,c2],[8,8,c2], // Rząd 8
            [3,9,c3],[4,9,c1],[5,9,c1],[6,9,c1],[7,9,c2], // Rząd 9
            [4,10,c3],[5,10,c1],[6,10,c2], // Rząd 10
            [5,11,c2] // Rząd 11
        ];

        // Rysowanie pikseli
        pxs.forEach(p => {
            ctx.fillStyle = p[2]; // Ustaw kolor piksela
            // Używamy fillRect do rysowania każdego "piksela"
            ctx.fillRect(drawX + p[0] * pixelSize, drawY + p[1] * pixelSize, pixelSize, pixelSize);
        });

        ctx.restore(); // Przywróć przezroczystość itp.

        // Rysuj efekty specjalne (np. laser) na wierzchu
        this.drawLaser(ctx);
    }

    // Rysuje efekt wizualny lasera
    drawLaser(ctx) {
        if (this.specialAbility !== 'special_laser' || (!this.isFiringLaser && !this.isChargingLaser)) return;

        const { cx, cy } = this.getCenter();

        // Efekt ładowania
        if (this.isChargingLaser) {
            const chargeRatio = 1 - (this.laserChargeTimer / LASER_CHARGE_TIME);
            const radius = 5 + chargeRatio * 15;
            const alpha = 0.2 + chargeRatio * 0.5;
            ctx.fillStyle = `rgba(255, 255, 0, ${alpha})`; // Żółty, pulsujący
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        // Efekt strzelania
        else if (this.isFiringLaser) {
            const laserEndX = cx + Math.cos(this.laserAngle) * Math.max(this.canvasWidth, this.canvasHeight) * 1.5;
            const laserEndY = cy + Math.sin(this.laserAngle) * Math.max(this.canvasWidth, this.canvasHeight) * 1.5;

            // Grubsza zewnętrzna linia (np. żółta)
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(laserEndX, laserEndY);
            ctx.strokeStyle = "rgba(255, 255, 100, 0.8)"; // Półprzezroczysty żółty
            ctx.lineWidth = LASER_WIDTH;
            ctx.stroke();

            // Cieńsza wewnętrzna linia (np. biała)
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(laserEndX, laserEndY);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.9)"; // Prawie nieprzezroczysty biały
            ctx.lineWidth = LASER_WIDTH / 2; // Połowa szerokości
            ctx.stroke();

            ctx.lineWidth = 1; // Reset szerokości linii
        }
    }
}