// Plik: js/bosses/mangodzilla.js

import { GameObject } from '../gameObject.js'; // Dziedziczymy po GameObject
import { Player } from '../player.js'; // Potrzebne do typu argumentu i referencji
import { Game } from '../game.js'; // Potrzebne do typu argumentu i referencji
import * as C from '../constants.js'; // Importujemy wszystkie stałe
import { getAngle, calculateBossDamage } from '../utils.js'; // Potrzebne funkcje
import { spawnExplosion } from '../particle.js'; // Dla efektu śmierci (później)
// Importuj BigMango, jeśli rzut ma używać tej klasy
import { BigMango } from '../bigMango.js';
import { BigMangoBoss } from './bigMangoBoss.js';
// Importuj pocisk lasera, jeśli go stworzymy
// import { MangodzillaLaser } from './mangodzillaProjectiles.js'; // Przykład

// Stany dla maszyny stanów Mangodzilli
// Proponowane kolory dla Mangodzilli
const MG_COLOR_DARK_PURPLE = "#4B0082"; // Główny kolor ciała (Indigo)
const MG_COLOR_MID_PURPLE = "#8A2BE2";  // Średni fiolet (BlueViolet)
const MG_COLOR_LIGHT_PURPLE = "#9370DB"; // Jasny fiolet (MediumPurple)
const MG_COLOR_RED_EYE = "#FF0000";      // Czerwone "oko" / źródło lasera (Red)
const MG_COLOR_YELLOW_GLOW = "#FFFF00";  // Żółty blask oka (Yellow)
const MG_COLOR_LEAF = "#556B2F";        // Ciemna zieleń liścia (DarkOliveGreen)
const MG_COLOR_BLACK = "#222222";       // Ciemny zarys / cień


const MangodzillaStates = {
    ENTERING: 'entering',
    IDLE: 'idle', // Stan spoczynku / lekkiego ruchu między atakami
    ATTACK_COOLDOWN: 'attack_cooldown', // Czas do następnego wyboru ataku
    LASER_CHARGE: 'laser_charge',
    LASER_FIRE: 'laser_fire',
    MANGO_THROW: 'mango_throw',
    TRANSITIONING: 'transitioning' // Stan po pokonaniu fazy 1
};

const mangodzillaPixels = [
    // x, y, color
    // Górne liście (skupione na rogach)
    [3,0,MG_COLOR_LEAF],[4,0,MG_COLOR_LEAF],[7,0,MG_COLOR_LEAF],[8,0,MG_COLOR_LEAF],[9,0,MG_COLOR_LEAF],[11,0,MG_COLOR_LEAF],[12,0,MG_COLOR_LEAF],
    [2,1,MG_COLOR_LEAF],[3,1,MG_COLOR_LEAF],[4,1,MG_COLOR_LEAF],[6,1,MG_COLOR_LEAF],[7,1,MG_COLOR_LEAF],[8,1,MG_COLOR_LEAF],[9,1,MG_COLOR_LEAF],[10,1,MG_COLOR_LEAF],[11,1,MG_COLOR_LEAF],[12,1,MG_COLOR_LEAF],[13,1,MG_COLOR_LEAF],
    [2,2,MG_COLOR_LEAF],[3,2,MG_COLOR_LEAF],[4,2,MG_COLOR_DARK_PURPLE],[5,2,MG_COLOR_DARK_PURPLE],[6,2,MG_COLOR_LEAF],[7,2,MG_COLOR_LEAF],[8,2,MG_COLOR_LEAF],[9,2,MG_COLOR_LEAF],[10,2,MG_COLOR_DARK_PURPLE],[11,2,MG_COLOR_DARK_PURPLE],[12,2,MG_COLOR_LEAF],[13,2,MG_COLOR_LEAF],
    [2,3,MG_COLOR_LEAF],[3,3,MG_COLOR_DARK_PURPLE],[4,3,MG_COLOR_DARK_PURPLE],[5,3,MG_COLOR_DARK_PURPLE],[6,3,MG_COLOR_DARK_PURPLE],[7,3,MG_COLOR_DARK_PURPLE],[8,3,MG_COLOR_DARK_PURPLE],[9,3,MG_COLOR_DARK_PURPLE],[10,3,MG_COLOR_DARK_PURPLE],[11,3,MG_COLOR_DARK_PURPLE],[12,3,MG_COLOR_DARK_PURPLE],[13,3,MG_COLOR_LEAF],
    // Górna-środkowa część ciała (trochę grubsza)
    [2,4,MG_COLOR_DARK_PURPLE],[3,4,MG_COLOR_MID_PURPLE],[4,4,MG_COLOR_MID_PURPLE],[5,4,MG_COLOR_MID_PURPLE],[6,4,MG_COLOR_MID_PURPLE],[7,4,MG_COLOR_MID_PURPLE],[8,4,MG_COLOR_MID_PURPLE],[9,4,MG_COLOR_MID_PURPLE],[10,4,MG_COLOR_MID_PURPLE],[11,4,MG_COLOR_MID_PURPLE],[12,4,MG_COLOR_MID_PURPLE],[13,4,MG_COLOR_DARK_PURPLE],
    [2,5,MG_COLOR_MID_PURPLE],[3,5,MG_COLOR_LIGHT_PURPLE],[4,5,MG_COLOR_LIGHT_PURPLE],[5,5,MG_COLOR_LIGHT_PURPLE],[6,5,MG_COLOR_LIGHT_PURPLE],[7,5,MG_COLOR_LIGHT_PURPLE],[8,5,MG_COLOR_LIGHT_PURPLE],[9,5,MG_COLOR_LIGHT_PURPLE],[10,5,MG_COLOR_LIGHT_PURPLE],[11,5,MG_COLOR_LIGHT_PURPLE],[12,5,MG_COLOR_LIGHT_PURPLE],[13,5,MG_COLOR_MID_PURPLE],
    // Środek z "okiem" (trochę grubszy)
    [2,6,MG_COLOR_MID_PURPLE],[3,6,MG_COLOR_LIGHT_PURPLE],[4,6,MG_COLOR_LIGHT_PURPLE],[5,6,MG_COLOR_LIGHT_PURPLE],[6,6,MG_COLOR_YELLOW_GLOW],[7,6,MG_COLOR_RED_EYE],[8,6,MG_COLOR_RED_EYE],[9,6,MG_COLOR_YELLOW_GLOW],[10,6,MG_COLOR_LIGHT_PURPLE],[11,6,MG_COLOR_LIGHT_PURPLE],[12,6,MG_COLOR_LIGHT_PURPLE],[13,6,MG_COLOR_MID_PURPLE],
    [2,7,MG_COLOR_MID_PURPLE],[3,7,MG_COLOR_LIGHT_PURPLE],[4,7,MG_COLOR_LIGHT_PURPLE],[5,7,MG_COLOR_YELLOW_GLOW],[6,7,MG_COLOR_RED_EYE],[7,7,MG_COLOR_RED_EYE],[8,7,MG_COLOR_RED_EYE],[9,7,MG_COLOR_RED_EYE],[10,7,MG_COLOR_YELLOW_GLOW],[11,7,MG_COLOR_LIGHT_PURPLE],[12,7,MG_COLOR_LIGHT_PURPLE],[13,7,MG_COLOR_MID_PURPLE],
    [2,8,MG_COLOR_MID_PURPLE],[3,8,MG_COLOR_LIGHT_PURPLE],[4,8,MG_COLOR_LIGHT_PURPLE],[5,8,MG_COLOR_YELLOW_GLOW],[6,8,MG_COLOR_RED_EYE],[7,8,MG_COLOR_RED_EYE],[8,8,MG_COLOR_RED_EYE],[9,8,MG_COLOR_RED_EYE],[10,8,MG_COLOR_YELLOW_GLOW],[11,8,MG_COLOR_LIGHT_PURPLE],[12,8,MG_COLOR_LIGHT_PURPLE],[13,8,MG_COLOR_MID_PURPLE],
    [2,9,MG_COLOR_MID_PURPLE],[3,9,MG_COLOR_LIGHT_PURPLE],[4,9,MG_COLOR_LIGHT_PURPLE],[5,9,MG_COLOR_LIGHT_PURPLE],[6,9,MG_COLOR_YELLOW_GLOW],[7,9,MG_COLOR_RED_EYE],[8,9,MG_COLOR_RED_EYE],[9,9,MG_COLOR_YELLOW_GLOW],[10,9,MG_COLOR_LIGHT_PURPLE],[11,9,MG_COLOR_LIGHT_PURPLE],[12,9,MG_COLOR_LIGHT_PURPLE],[13,9,MG_COLOR_MID_PURPLE],
    // Dolna-środkowa część ciała (trochę grubsza)
    [2,10,MG_COLOR_DARK_PURPLE],[3,10,MG_COLOR_MID_PURPLE],[4,10,MG_COLOR_LIGHT_PURPLE],[5,10,MG_COLOR_LIGHT_PURPLE],[6,10,MG_COLOR_LIGHT_PURPLE],[7,10,MG_COLOR_LIGHT_PURPLE],[8,10,MG_COLOR_LIGHT_PURPLE],[9,10,MG_COLOR_LIGHT_PURPLE],[10,10,MG_COLOR_LIGHT_PURPLE],[11,10,MG_COLOR_LIGHT_PURPLE],[12,10,MG_COLOR_MID_PURPLE],[13,10,MG_COLOR_DARK_PURPLE],
    [2,11,MG_COLOR_DARK_PURPLE],[3,11,MG_COLOR_DARK_PURPLE],[4,11,MG_COLOR_MID_PURPLE],[5,11,MG_COLOR_MID_PURPLE],[6,11,MG_COLOR_MID_PURPLE],[7,11,MG_COLOR_MID_PURPLE],[8,11,MG_COLOR_MID_PURPLE],[9,11,MG_COLOR_MID_PURPLE],[10,11,MG_COLOR_MID_PURPLE],[11,11,MG_COLOR_MID_PURPLE],[12,11,MG_COLOR_DARK_PURPLE],[13,11,MG_COLOR_DARK_PURPLE],
    // Dolne rogi z liśćmi
    [2,12,MG_COLOR_LEAF],[3,12,MG_COLOR_DARK_PURPLE],[4,12,MG_COLOR_DARK_PURPLE],[5,12,MG_COLOR_DARK_PURPLE],[6,12,MG_COLOR_DARK_PURPLE],[7,12,MG_COLOR_BLACK],[8,12,MG_COLOR_BLACK],[9,12,MG_COLOR_DARK_PURPLE],[10,12,MG_COLOR_DARK_PURPLE],[11,12,MG_COLOR_DARK_PURPLE],[12,12,MG_COLOR_DARK_PURPLE],[13,12,MG_COLOR_LEAF],
    [3,13,MG_COLOR_LEAF],[4,13,MG_COLOR_LEAF],[5,13,MG_COLOR_DARK_PURPLE],[6,13,MG_COLOR_DARK_PURPLE],[7,13,MG_COLOR_BLACK],[8,13,MG_COLOR_BLACK],[9,13,MG_COLOR_BLACK],[10,13,MG_COLOR_DARK_PURPLE],[11,13,MG_COLOR_LEAF],[12,13,MG_COLOR_LEAF],
    [4,14,MG_COLOR_LEAF],[5,14,MG_COLOR_LEAF],[6,14,MG_COLOR_BLACK],[7,14,MG_COLOR_BLACK],[8,14,MG_COLOR_BLACK],[9,14,MG_COLOR_BLACK],[10,14,MG_COLOR_LEAF],[11,14,MG_COLOR_LEAF],
    [6,15,MG_COLOR_LEAF],[7,15,MG_COLOR_BLACK],[8,15,MG_COLOR_BLACK],[9,15,MG_COLOR_BLACK],[10,15,MG_COLOR_LEAF],
];
export class Mangodzilla extends GameObject {
    /**
     * @param {number} level - Poziom bossa (wpływa na HP, prędkość)
     * @param {number} canvasWidth
     * @param {number} canvasHeight
     * @param {Player} player - Referencja do gracza
     * @param {Game} game - Referencja do obiektu gry
     */
    constructor(level, canvasWidth, canvasHeight, player, game) {
        // Ustalmy bazowy rozmiar Mangodzilli (np. większy niż standardowy boss)
        const baseWidthPixels = 16; // Przykładowo, 16x16 pikseli bazowych
        const baseHeightPixels = 16;
        // Użyjemy tej samej skali co standardowy boss lub zdefiniujemy nową
        const scale = C.BOSS_SCALE_FACTOR; // Można użyć C.MANGODZILLA_SCALE_FACTOR, jeśli dodamy
        const width = baseWidthPixels * C.BASE_PIXEL_SIZE * scale;
        const height = baseHeightPixels * C.BASE_PIXEL_SIZE * scale;

        // Pozycja startowa (nad ekranem, na środku)
        super(canvasWidth / 2 - width / 2, -height, baseWidthPixels, baseHeightPixels, scale);

        this.level = level;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.playerRef = player;
        this.game = game;

        // Statystyki (używamy tych samych stałych skalowania co standardowy boss)
        this.maxHp = C.BOSS_BASE_HP * Math.pow(C.BOSS_HP_MULTIPLIER, level);
        this.hp = this.maxHp;
        this.baseSpeed = C.BOSS_BASE_SPEED + level * C.BOSS_LEVEL_SPEED_INCREASE;
        this.currentSpeed = this.baseSpeed;

        // Stan i Faza
        this.state = MangodzillaStates.ENTERING;
        this.phase = 1;
        this.markedForDeletion = false; // Ważne dla Game.cleanupObjects()

        // Timery i stan ataków (początkowe wartości)
        this.attackCooldownTimer = C.BOSS_ATTACK_COOLDOWN / 1.5; // Pierwszy atak trochę szybciej
        this.laserChargeTimer = 0;
        this.laserFireTimer = 0;
        this.mangoThrowTimer = 0;
        this.laserTargetAngle = 0; // Kąt, w którym strzela laserem
		this.laserSweepDirection = 1;
		this.laserSweepAngle = 2;

        this.id = `mangodzilla_${level}`; // ID bossa
    }

    update(deltaTime, player, game) {
        if (this.markedForDeletion || this.phase !== 1) return; // Aktualizuj tylko w fazie 1

        const timeDeltaMs = deltaTime * 1000;
        const playerCenter = player.getCenter();
        const bossCenter = this.getCenter();

        // ----- MASZYNA STANÓW -----
        switch (this.state) {
            case MangodzillaStates.ENTERING:
                // Ruch w dół na pozycję startową
                const targetY = this.canvasHeight / 5; // Trochę wyżej niż standardowy boss?
                if (this.y < targetY) {
                    this.y += this.baseSpeed * deltaTime;
                } else {
                    this.y = targetY; // Ustaw dokładnie
                    this.state = MangodzillaStates.ATTACK_COOLDOWN; // Gotowy do ataku
                    this.attackCooldownTimer = C.MANGODZILLA_ATTACK_CHOICE_COOLDOWN / 2; // Pierwszy wybór ataku szybciej
                    console.log("Mangodzilla entered, starting attack cooldown.");
                }
                break;

            case MangodzillaStates.IDLE: // Stan między atakami
            case MangodzillaStates.ATTACK_COOLDOWN:
                // Prosty ruch - lekkie podążanie za graczem (jak stary boss)
                const angle = getAngle(bossCenter.cx, bossCenter.cy, playerCenter.cx, playerCenter.cy);
                this.x += Math.cos(angle) * this.baseSpeed * 0.5 * deltaTime; // Wolniejszy ruch
                this.y += Math.sin(angle) * this.baseSpeed * 0.3 * deltaTime;

                // Zmniejszaj timer do wyboru następnego ataku
                this.attackCooldownTimer -= timeDeltaMs;
                if (this.attackCooldownTimer <= 0) {
                    this.chooseNextAttack(playerCenter);
                }
                break;

            case MangodzillaStates.LASER_CHARGE:
                this.laserChargeTimer -= timeDeltaMs;
                // Tutaj można dodać efekt wizualny ładowania (np. zmiana koloru w draw)
                if (this.laserChargeTimer <= 0) {
                    this.state = MangodzillaStates.LASER_FIRE;
                    this.laserFireTimer = C.MANGODZILLA_LASER_DURATION;
                    // Oblicz kąt do gracza W MOMENCIE rozpoczęcia strzału - usunięte, obliczane w LASER_FIRE
                    // this.laserTargetAngle = getAngle(bossCenter.cx, bossCenter.cy, playerCenter.cx, playerCenter.cy);
                    console.log("Mangodzilla firing laser!");
                    // Tutaj można stworzyć obiekt lasera, jeśli to pocisk
                }
                break;

            case MangodzillaStates.LASER_FIRE:
				this.laserFireTimer -= timeDeltaMs;

				// ---> POCZĄTEK ZMIAN: Logika "machania" laserem <---
				// 1. Oblicz kąt bezpośrednio do gracza (kąt bazowy)
				const currentBossCenter = this.getCenter();
				const currentPlayerCenter = player.getCenter();
				const targetAngleToPlayer = getAngle(currentBossCenter.cx, currentBossCenter.cy, currentPlayerCenter.cx, currentPlayerCenter.cy);

				// 2. Zaktualizuj kąt machania (sweep)
				this.laserSweepAngle += this.laserSweepDirection * C.MANGODZILLA_LASER_SWEEP_SPEED * deltaTime;

				// 3. Sprawdź, czy kąt machania nie przekroczył limitu i zmień kierunek
				if (Math.abs(this.laserSweepAngle) >= C.MANGODZILLA_LASER_SWEEP_MAX_ANGLE) {
					// Ogranicz kąt do maksymalnego wychylenia
					this.laserSweepAngle = Math.sign(this.laserSweepAngle) * C.MANGODZILLA_LASER_SWEEP_MAX_ANGLE;
					// Odwróć kierunek machania
					this.laserSweepDirection *= -1;
				}

				// 4. Ustaw ostateczny kąt lasera jako suma kąta do gracza i kąta machania
				this.laserTargetAngle = targetAngleToPlayer + this.laserSweepAngle;
				// ---> KONIEC ZMIAN <---

				// Logika zadawania obrażeń laserem (obsługiwana w Game.handleCollisions)

				if (this.laserFireTimer <= 0) {
					this.state = MangodzillaStates.ATTACK_COOLDOWN;
					this.attackCooldownTimer = C.MANGODZILLA_ATTACK_CHOICE_COOLDOWN;
					// Zresetuj kąt machania na następny raz (opcjonalne)
					this.laserSweepAngle = 2;
					this.laserSweepDirection = 1;
				}
				break;


            case MangodzillaStates.MANGO_THROW:
                // Tutaj logika rzucania mangami
                console.log("Mangodzilla próbuje rzucić mangami!"); // Log do debugowania
                this.throwMangoes(playerCenter); 
                this.state = MangodzillaStates.ATTACK_COOLDOWN;
                this.attackCooldownTimer = C.MANGODZILLA_ATTACK_CHOICE_COOLDOWN;
                break;

             case MangodzillaStates.TRANSITIONING:
                // Boss pokonany (faza 1), czeka na usunięcie i start fazy 2 przez Game
                // Można dodać animację "rozpadania się" tutaj
                break;

        }

        // Utrzymanie bossa w granicach ekranu
        this.x = Math.max(0, Math.min(this.canvasWidth - this.width, this.x));
        this.y = Math.max(0, Math.min(this.canvasHeight - this.height, this.y));
    }

    /**
     * Wybiera następny atak dla Mangodzilli.
     * @param {{cx: number, cy: number}} playerCenter
     */
    chooseNextAttack(playerCenter) {
        const choice = Math.random();
        console.log("Wybór ataku Mangodzilli:", choice < 0.5 ? "Laser" : "Mango Throw"); // <-- DODANO LOG
        if (choice < 0.5) { // 50% szans na laser
            this.state = MangodzillaStates.LASER_CHARGE;
            this.laserChargeTimer = C.MANGODZILLA_LASER_CHARGE_TIME;
            console.log("Mangodzilla charging laser...");
        } else { // 50% szans na rzut mangami
            this.state = MangodzillaStates.MANGO_THROW;
            // Można ustawić krótki timer rzutu, jeśli ma być telegraph
            // this.mangoThrowTimer = 500; // np. 0.5 sekundy
        }
    }


    /**
     * Logika tworzenia i wystrzeliwania dużych mango.
     * @param {{cx: number, cy: number}} playerCenter
     */
    throwMangoes(playerCenter) {
		console.log(">>> Wewnątrz metody throwMangoes <<<"); // LOG 1
		const bossCenter = this.getCenter();
		const count = C.MANGODZILLA_MANGO_THROW_COUNT;
		const baseAngle = getAngle(bossCenter.cx, bossCenter.cy, playerCenter.cx, playerCenter.cy);
		const spread = Math.PI / 6; // Kąt rozrzutu (np. 30 stopni)

		for (let i = 0; i < count; i++) {
			console.log(`>>> Tworzenie mango nr ${i + 1} <<<`); // LOG 2
			const angleOffset = (Math.random() - 0.5) * spread;
			const angle = baseAngle + angleOffset;
			const damage = this.playerRef.damage * 1.5;
			const mango = new BigMangoBoss(bossCenter.cx, bossCenter.cy, angle, damage); // Najpierw stwórz
			console.log(`>>> Próba dodania mango do gry: `, mango); // LOG 3
			this.game.addBigMango(mango); // Potem dodaj
		}
		console.log(">>> Zakończono pętlę w throwMangoes <<<"); // LOG 4
	}

    /**
     * Metoda przyjmowania obrażeń przez Mangodzillę (Faza 1).
     * @param {number} amount - Ilość obrażeń.
     * @param {string} [type='bullet'] - Typ obrażeń (opcjonalnie).
     * @returns {boolean} - Zawsze false w Fazie 1, bo walka przechodzi do Fazy 2.
     */
    takeDamage(amount, type = 'bullet') {
        if (this.markedForDeletion || this.phase !== 1 || this.state === MangodzillaStates.ENTERING) return false;

        this.hp -= amount;
        console.log(`Mangodzilla HP: ${this.hp}/${this.maxHp}`);

        if (this.hp <= 0) {
            this.hp = 0;
            console.log("Mangodzilla Phase 1 defeated! Transitioning...");
            this.state = MangodzillaStates.TRANSITIONING; // Stan przejściowy
            this.markedForDeletion = true; // Oznacz główny obiekt do usunięcia przez cleanup
            // Wywołaj metodę w Game, aby stworzyć ćwiartki
            this.game.startMangodzillaPhase2(this);
            return false; // Walka się nie kończy, przechodzi do fazy 2
        }
        return false; // Nadal żyje w fazie 1
    }

    /**
     * Rysuje Mangodzillę (na razie jako placeholder).
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
    // Główne save/restore obejmujące teksturę i efekt ładowania
    ctx.save();
		const pixelSize = C.BASE_PIXEL_SIZE * this.scale;
		const drawX = this.x;
		const drawY = this.y;

		// 1. Rysowanie podstawowej tekstury bossa
		mangodzillaPixels.forEach(px => {
			ctx.fillStyle = px[2]; // Kolor z tablicy
			// Dodajemy +0.5 do rozmiaru, aby uniknąć przerw między pikselami
			ctx.fillRect(drawX + px[0] * pixelSize, drawY + px[1] * pixelSize, pixelSize + 0.5, pixelSize + 0.5);
		});

		// 2. Nakładanie efektu ładowania lasera (jeśli trwa ładowanie)
		// Ten blok MUSI być PO narysowaniu podstawowej tekstury
		if (this.state === MangodzillaStates.LASER_CHARGE) {
			const alpha = 0.4 + Math.sin(Date.now() / 100) * 0.2; // Pulsowanie alpha
			ctx.fillStyle = `rgba(255, 255, 0, ${alpha})`; // Półprzezroczysty żółty

			// Rysuj efekt tylko na istniejących pikselach tekstury
			mangodzillaPixels.forEach(px => {
				ctx.fillRect(drawX + px[0] * pixelSize, drawY + px[1] * pixelSize, pixelSize + 0.5, pixelSize + 0.5);
			});
		}

		// Koniec bloku dla tekstury i efektu ładowania
		ctx.restore();

		// 3. Rysowanie samego lasera (jeśli trwa strzelanie)
		// Rysowane POZA głównym save/restore tekstury
		if (this.state === MangodzillaStates.LASER_FIRE) {
			// Opcjonalne, osobne save/restore tylko dla lasera
			ctx.save();
			const { cx, cy } = this.getCenter();
			const laserLength = this.canvasWidth + this.canvasHeight;
			const endX = cx + Math.cos(this.laserTargetAngle) * laserLength;
			const endY = cy + Math.sin(this.laserTargetAngle) * laserLength;

			// Grubsza zewnętrzna linia
			ctx.strokeStyle = 'red';
			ctx.lineWidth = C.LASER_WIDTH * 2; // Upewnij się, że C.LASER_WIDTH > 0
			ctx.beginPath(); // Rozpocznij nową ścieżkę dla linii
			ctx.moveTo(cx, cy);
			ctx.lineTo(endX, endY);
			ctx.stroke(); // Narysuj grubszą linię

			// Cieńsza wewnętrzna linia
			ctx.strokeStyle = 'white';
			ctx.lineWidth = C.LASER_WIDTH; // Upewnij się, że C.LASER_WIDTH > 0
			// Rysuj tę samą linię, ale cieńszą i inną farbą
			ctx.stroke(); // Narysuj cieńszą linię na wierzchu

			ctx.restore(); // Przywróć stan sprzed rysowania lasera
		}

		// 4. Rysowanie paska HP (zawsze na wierzchu)
		this.drawHealthBar(ctx);
	}
    /**
     * Rysuje pasek zdrowia Bossa.
     * @param {CanvasRenderingContext2D} ctx
     */
     drawHealthBar(ctx) {
         if (this.hp > 0) {
             const barWidth = this.width * 0.8; const barHeight = 10;
             const barX = this.x + (this.width - barWidth) / 2; const barY = this.y - barHeight - 8;
             const hpRatio = this.hp / this.maxHp;
             ctx.save();
             ctx.fillStyle = "grey"; ctx.fillRect(barX, barY, barWidth, barHeight);
             ctx.fillStyle = "purple"; ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
             ctx.strokeStyle = "white"; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barWidth, barHeight);
             ctx.restore();
         }
     }
}