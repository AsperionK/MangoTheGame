// Plik: js/bosses/mangodzillaQuarter.js

import { GameObject } from '../gameObject.js';
import { Player } from '../player.js';
import { Game } from '../game.js'; // Potrzebne dla typu argumentu game
import * as C from '../constants.js';
import * as Utils from '../utils.js'; // Potrzebne dla getAngle, getRandomFloat
import { QuarterLaser } from '../enemyBullet.js'; // Import lasera ćwiartki
import { spawnExplosion } from '../particle.js';

// Proponowane kolory dla Mangodzilli
const MG_COLOR_DARK_PURPLE = "#4B0082"; // Główny kolor ciała (Indigo)
const MG_COLOR_MID_PURPLE = "#8A2BE2";  // Średni fiolet (BlueViolet)
const MG_COLOR_LIGHT_PURPLE = "#9370DB"; // Jasny fiolet (MediumPurple)
const MG_COLOR_RED_EYE = "#FF0000";      // Czerwone "oko" / źródło lasera (Red)
const MG_COLOR_YELLOW_GLOW = "#FFFF00";  // Żółty blask oka (Yellow)
const MG_COLOR_LEAF = "#556B2F";        // Ciemna zieleń liścia (DarkOliveGreen)
const MG_COLOR_BLACK = "#222222";       // Ciemny zarys / cień

// Stany dla ćwiartki
const QuarterStates = {
    INACTIVE: 'inactive',
    ACTIVATING: 'activating', // Krótka animacja/opóźnienie
    ACTIVE: 'active'
};

// Ćwiartka 0 (Górna lewa)
const quarterPixels_0 = [
    [3,0,MG_COLOR_LEAF],[4,0,MG_COLOR_LEAF],[7,0,MG_COLOR_LEAF],
    [2,1,MG_COLOR_LEAF],[3,1,MG_COLOR_LEAF],[4,1,MG_COLOR_LEAF],[6,1,MG_COLOR_LEAF],[7,1,MG_COLOR_LEAF],
    [2,2,MG_COLOR_LEAF],[3,2,MG_COLOR_LEAF],[4,2,MG_COLOR_DARK_PURPLE],[5,2,MG_COLOR_DARK_PURPLE],[6,2,MG_COLOR_LEAF],[7,2,MG_COLOR_LEAF],
    [2,3,MG_COLOR_LEAF],[3,3,MG_COLOR_DARK_PURPLE],[4,3,MG_COLOR_DARK_PURPLE],[5,3,MG_COLOR_DARK_PURPLE],[6,3,MG_COLOR_DARK_PURPLE],[7,3,MG_COLOR_DARK_PURPLE],
    [2,4,MG_COLOR_DARK_PURPLE],[3,4,MG_COLOR_MID_PURPLE],[4,4,MG_COLOR_MID_PURPLE],[5,4,MG_COLOR_MID_PURPLE],[6,4,MG_COLOR_MID_PURPLE],[7,4,MG_COLOR_MID_PURPLE],
    [2,5,MG_COLOR_MID_PURPLE],[3,5,MG_COLOR_LIGHT_PURPLE],[4,5,MG_COLOR_LIGHT_PURPLE],[5,5,MG_COLOR_LIGHT_PURPLE],[6,5,MG_COLOR_LIGHT_PURPLE],[7,5,MG_COLOR_LIGHT_PURPLE],
    [2,6,MG_COLOR_MID_PURPLE],[3,6,MG_COLOR_LIGHT_PURPLE],[4,6,MG_COLOR_LIGHT_PURPLE],[5,6,MG_COLOR_LIGHT_PURPLE],[6,6,MG_COLOR_YELLOW_GLOW],[7,6,MG_COLOR_RED_EYE],
    [2,7,MG_COLOR_MID_PURPLE],[3,7,MG_COLOR_LIGHT_PURPLE],[4,7,MG_COLOR_LIGHT_PURPLE],[5,7,MG_COLOR_YELLOW_GLOW],[6,7,MG_COLOR_RED_EYE],[7,7,MG_COLOR_RED_EYE],
];

// Ćwiartka 1 (Górna prawa)
const quarterPixels_1 = [
    [0,0,MG_COLOR_LEAF],[1,0,MG_COLOR_LEAF],[4,0,MG_COLOR_LEAF],[5,0,MG_COLOR_LEAF],[6,0,MG_COLOR_LEAF],
    [0,1,MG_COLOR_LEAF],[1,1,MG_COLOR_LEAF],[2,1,MG_COLOR_LEAF],[3,1,MG_COLOR_LEAF],[4,1,MG_COLOR_LEAF],[5,1,MG_COLOR_LEAF],[6,1,MG_COLOR_LEAF],[7,1,MG_COLOR_LEAF],
    [0,2,MG_COLOR_LEAF],[1,2,MG_COLOR_LEAF],[2,2,MG_COLOR_LEAF],[3,2,MG_COLOR_DARK_PURPLE],[4,2,MG_COLOR_DARK_PURPLE],[5,2,MG_COLOR_LEAF],[6,2,MG_COLOR_LEAF],[7,2,MG_COLOR_LEAF],
    [0,3,MG_COLOR_LEAF],[1,3,MG_COLOR_DARK_PURPLE],[2,3,MG_COLOR_DARK_PURPLE],[3,3,MG_COLOR_DARK_PURPLE],[4,3,MG_COLOR_DARK_PURPLE],[5,3,MG_COLOR_DARK_PURPLE],[6,3,MG_COLOR_DARK_PURPLE],[7,3,MG_COLOR_LEAF],
    [0,4,MG_COLOR_MID_PURPLE],[1,4,MG_COLOR_MID_PURPLE],[2,4,MG_COLOR_MID_PURPLE],[3,4,MG_COLOR_MID_PURPLE],[4,4,MG_COLOR_MID_PURPLE],[5,4,MG_COLOR_MID_PURPLE],[6,4,MG_COLOR_DARK_PURPLE],[7,4,MG_COLOR_DARK_PURPLE],
    [0,5,MG_COLOR_LIGHT_PURPLE],[1,5,MG_COLOR_LIGHT_PURPLE],[2,5,MG_COLOR_LIGHT_PURPLE],[3,5,MG_COLOR_LIGHT_PURPLE],[4,5,MG_COLOR_LIGHT_PURPLE],[5,5,MG_COLOR_LIGHT_PURPLE],[6,5,MG_COLOR_MID_PURPLE],[7,5,MG_COLOR_MID_PURPLE],
    [0,6,MG_COLOR_RED_EYE],[1,6,MG_COLOR_YELLOW_GLOW],[2,6,MG_COLOR_LIGHT_PURPLE],[3,6,MG_COLOR_LIGHT_PURPLE],[4,6,MG_COLOR_LIGHT_PURPLE],[5,6,MG_COLOR_MID_PURPLE],[6,6,MG_COLOR_MID_PURPLE],[7,6,MG_COLOR_MID_PURPLE],
    [0,7,MG_COLOR_RED_EYE],[1,7,MG_COLOR_RED_EYE],[2,7,MG_COLOR_YELLOW_GLOW],[3,7,MG_COLOR_LIGHT_PURPLE],[4,7,MG_COLOR_LIGHT_PURPLE],[5,7,MG_COLOR_MID_PURPLE],[6,7,MG_COLOR_MID_PURPLE],[7,7,MG_COLOR_MID_PURPLE],
];

// Ćwiartka 2 (Dolna lewa)
const quarterPixels_2 = [
    [2,0,MG_COLOR_MID_PURPLE],[3,0,MG_COLOR_LIGHT_PURPLE],[4,0,MG_COLOR_LIGHT_PURPLE],[5,0,MG_COLOR_YELLOW_GLOW],[6,0,MG_COLOR_RED_EYE],[7,0,MG_COLOR_RED_EYE],
    [2,1,MG_COLOR_MID_PURPLE],[3,1,MG_COLOR_LIGHT_PURPLE],[4,1,MG_COLOR_LIGHT_PURPLE],[5,1,MG_COLOR_LIGHT_PURPLE],[6,1,MG_COLOR_YELLOW_GLOW],[7,1,MG_COLOR_RED_EYE],
    [2,2,MG_COLOR_DARK_PURPLE],[3,2,MG_COLOR_MID_PURPLE],[4,2,MG_COLOR_LIGHT_PURPLE],[5,2,MG_COLOR_LIGHT_PURPLE],[6,2,MG_COLOR_LIGHT_PURPLE],[7,2,MG_COLOR_LIGHT_PURPLE],
    [2,3,MG_COLOR_DARK_PURPLE],[3,3,MG_COLOR_DARK_PURPLE],[4,3,MG_COLOR_MID_PURPLE],[5,3,MG_COLOR_MID_PURPLE],[6,3,MG_COLOR_MID_PURPLE],[7,3,MG_COLOR_MID_PURPLE],
    [2,4,MG_COLOR_LEAF],[3,4,MG_COLOR_DARK_PURPLE],[4,4,MG_COLOR_DARK_PURPLE],[5,4,MG_COLOR_DARK_PURPLE],[6,4,MG_COLOR_DARK_PURPLE],[7,4,MG_COLOR_BLACK],
    [3,5,MG_COLOR_LEAF],[4,5,MG_COLOR_LEAF],[5,5,MG_COLOR_DARK_PURPLE],[6,5,MG_COLOR_DARK_PURPLE],[7,5,MG_COLOR_BLACK],
    [4,6,MG_COLOR_LEAF],[5,6,MG_COLOR_LEAF],[6,6,MG_COLOR_BLACK],[7,6,MG_COLOR_BLACK],
    [6,7,MG_COLOR_LEAF],[7,7,MG_COLOR_BLACK],
];

// Ćwiartka 3 (Dolna prawa)
const quarterPixels_3 = [
    [0,0,MG_COLOR_RED_EYE],[1,0,MG_COLOR_RED_EYE],[2,0,MG_COLOR_YELLOW_GLOW],[3,0,MG_COLOR_LIGHT_PURPLE],[4,0,MG_COLOR_LIGHT_PURPLE],[5,0,MG_COLOR_MID_PURPLE],[6,0,MG_COLOR_DARK_PURPLE],
    [0,1,MG_COLOR_RED_EYE],[1,1,MG_COLOR_RED_EYE],[2,1,MG_COLOR_YELLOW_GLOW],[3,1,MG_COLOR_LIGHT_PURPLE],[4,1,MG_COLOR_LIGHT_PURPLE],[5,1,MG_COLOR_MID_PURPLE],[6,1,MG_COLOR_DARK_PURPLE],
    [0,2,MG_COLOR_LIGHT_PURPLE],[1,2,MG_COLOR_LIGHT_PURPLE],[2,2,MG_COLOR_LIGHT_PURPLE],[3,2,MG_COLOR_LIGHT_PURPLE],[4,2,MG_COLOR_MID_PURPLE],[5,2,MG_COLOR_DARK_PURPLE],[6,2,MG_COLOR_DARK_PURPLE],
    [0,3,MG_COLOR_MID_PURPLE],[1,3,MG_COLOR_MID_PURPLE],[2,3,MG_COLOR_MID_PURPLE],[3,3,MG_COLOR_MID_PURPLE],[4,3,MG_COLOR_MID_PURPLE],[5,3,MG_COLOR_DARK_PURPLE],[6,3,MG_COLOR_DARK_PURPLE],
    [0,4,MG_COLOR_BLACK],[1,4,MG_COLOR_DARK_PURPLE],[2,4,MG_COLOR_DARK_PURPLE],[3,4,MG_COLOR_DARK_PURPLE],[4,4,MG_COLOR_DARK_PURPLE],[5,4,MG_COLOR_DARK_PURPLE],[6,4,MG_COLOR_LEAF],
    [0,5,MG_COLOR_BLACK],[1,5,MG_COLOR_DARK_PURPLE],[2,5,MG_COLOR_DARK_PURPLE],[3,5,MG_COLOR_LEAF],[4,5,MG_COLOR_LEAF],
    [0,6,MG_COLOR_BLACK],[1,6,MG_COLOR_BLACK],[2,6,MG_COLOR_LEAF],[3,6,MG_COLOR_LEAF],
    [0,7,MG_COLOR_BLACK],[1,7,MG_COLOR_LEAF],
];


// Tablica zbierająca wszystkie ćwiartki dla łatwiejszego dostępu
const allQuarterPixels = [quarterPixels_0, quarterPixels_1, quarterPixels_2, quarterPixels_3];

export class MangodzillaQuarter extends GameObject {
    /**
     * @param {number} x - Początkowa pozycja X (środek)
     * @param {number} y - Początkowa pozycja Y (środek)
     * @param {number} initialHp - Początkowe HP
     * @param {Game} game - Referencja do obiektu gry
     * @param {number} activationDelay - Opóźnienie aktywacji w ms
     */
    constructor(x, y, initialHp, game, activationDelay, quarterIndex) {
        const baseSizePixels = 8; // Mniejszy niż główny boss, np. 8x8
        const scale = C.BOSS_SCALE_FACTOR * 0.6; // Mniejsza skala niż główny boss
        const width = baseSizePixels * C.BASE_PIXEL_SIZE * scale;
        const height = baseSizePixels * C.BASE_PIXEL_SIZE * scale;

        // Przekaż x, y jako lewy górny róg
        super(x - width / 2, y - height / 2, baseSizePixels, baseSizePixels, scale);
		
		this.quarterIndex = quarterIndex;
        this.hp = initialHp;
        this.maxHp = initialHp;
        this.game = game; // Referencja do gry

        this.state = QuarterStates.ACTIVATING; // Zacznij od aktywacji
        this.activationTimer = activationDelay;
        this.markedForDeletion = false;

        // Ruch (podobny do klonów, ale wolniejszy i bez przyciągania?)
        this.angle = Math.random() * Math.PI * 2; // Losowy kierunek początkowy
        this.speed = C.QUARTER_MOVE_SPEED;
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;

        // Atak laserowy
        this.laserCooldownTimer = C.QUARTER_LASER_COOLDOWN * Utils.getRandomFloat(0.7, 1.3); // Losowy start cooldownu

        this.id = `quarter_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    update(deltaTime, player, game) {
        if (this.markedForDeletion) return;

        const timeDeltaMs = deltaTime * 1000;

        // Maszyna Stanów Ćwiartki
        switch (this.state) {
            case QuarterStates.INACTIVE:
                // Nic nie rób
                break;

            case QuarterStates.ACTIVATING:
                this.activationTimer -= timeDeltaMs;
                // Można dodać efekt wizualny aktywacji (np. miganie w draw)
                if (this.activationTimer <= 0) {
                    this.state = QuarterStates.ACTIVE;
                    console.log(`Quarter ${this.id} activated!`);
                    // Ustaw losowy kierunek ruchu po aktywacji
                    this.angle = Math.random() * Math.PI * 2;
                    this.vx = Math.cos(this.angle) * this.speed;
                    this.vy = Math.sin(this.angle) * this.speed;
                }
                break;

            case QuarterStates.ACTIVE:
                // --- Ruch ---
                this.x += this.vx * deltaTime;
                this.y += this.vy * deltaTime;

                // Proste odbijanie od krawędzi
                if ((this.x <= 0 && this.vx < 0) || (this.x + this.width >= game.width && this.vx > 0)) {
                    this.vx *= -1;
                }
                if ((this.y <= 0 && this.vy < 0) || (this.y + this.height >= game.height && this.vy > 0)) {
                    this.vy *= -1;
                }
                // Ograniczenie pozycji na wszelki wypadek
                this.x = Math.max(0, Math.min(game.width - this.width, this.x));
                this.y = Math.max(0, Math.min(game.height - this.height, this.y));

                // --- Atak ---
                this.laserCooldownTimer -= timeDeltaMs;
                if (this.laserCooldownTimer <= 0) {
                    this.fireLaserGrid();
                    this.laserCooldownTimer = C.QUARTER_LASER_COOLDOWN; // Reset cooldownu
                }
                break;
        }
    }

    /** Wystrzeliwuje siatkę laserów. */
    fireLaserGrid() {
        const { cx, cy } = this.getCenter();
        const numLasers = C.QUARTER_LASER_GRID_SIZE;
        const angleIncrement = (Math.PI * 2) / numLasers;

        console.log(`Quarter ${this.id} firing laser grid!`);

        for (let i = 0; i < numLasers; i++) {
            const angle = angleIncrement * i;
            // Stwórz pocisk lasera (klasa musi być zaimportowana)
            try {
                 this.game.addEnemyProjectile(new QuarterLaser(cx, cy, angle));
            } catch(e) {
                 console.error("Error creating QuarterLaser - make sure it's defined and imported in enemyBullet.js!", e);
            }
        }
    }

    /**
     * Metoda przyjmowania obrażeń przez ćwiartkę.
     * @param {number} amount - Ilość obrażeń.
     * @returns {boolean} - True, jeśli ćwiartka została zniszczona.
     */
    takeDamage(amount) {
        // Nie przyjmuj obrażeń, jeśli nieaktywna lub w trakcie aktywacji
        if (this.markedForDeletion || this.state !== QuarterStates.ACTIVE) return false;

        this.hp -= amount;
        console.log(`Quarter ${this.id} HP: ${this.hp}/${this.maxHp}`);

        if (this.hp <= 0) {
            this.hp = 0;
            this.markedForDeletion = true;
            console.log(`Quarter ${this.id} destroyed!`);
            // Efekt eksplozji
            spawnExplosion(this.x + this.width / 2, this.y + this.height / 2, this.game.particles);
            // Poinformuj grę, aby sprawdziła, czy to była ostatnia
            this.game.checkAllQuartersDefeated();
            return true; // Została zniszczona
        }
        return false; // Nadal żyje
    }

    /** Rysuje ćwiartkę (placeholder) i pasek HP. */
    draw(ctx) {
		ctx.save();
		const pixelSize = C.BASE_PIXEL_SIZE * this.scale;
		const drawX = this.x;
		const drawY = this.y;

		// Efekt wizualny aktywacji (miganie)
		if (this.state === QuarterStates.ACTIVATING) {
			 if (Math.floor(Date.now() / 150) % 2 === 0) {
				 ctx.globalAlpha = 0.5;
			 }
		}

		// Rysowanie z odpowiedniej tablicy pikseli
		const pixelsToDraw = allQuarterPixels[this.quarterIndex] || []; // Wybierz tablicę lub pustą, jeśli indeks jest zły
		pixelsToDraw.forEach(px => {
			ctx.fillStyle = px[2]; // Kolor z tablicy
			// Dodajemy 0.5, aby uniknąć potencjalnych przerw między pikselami przy niektórych skalowaniach
			ctx.fillRect(drawX + px[0] * pixelSize, drawY + px[1] * pixelSize, pixelSize + 0.5, pixelSize + 0.5);
		});

		ctx.restore(); // Przywróć alpha itp.

		// Rysuj pasek HP tylko jeśli aktywna
		if (this.state === QuarterStates.ACTIVE) {
			 this.drawHealthBar(ctx);
		}
	}	

    /** Rysuje pasek zdrowia ćwiartki. */
     drawHealthBar(ctx) {
         if (this.hp > 0) {
             const barWidth = this.width; const barHeight = 4; // Mniejszy pasek
             const barX = this.x; const barY = this.y - barHeight - 2; // Blisko góry
             const hpRatio = this.hp / this.maxHp;
             ctx.save();
             ctx.fillStyle = "#555"; ctx.fillRect(barX, barY, barWidth, barHeight);
             ctx.fillStyle = "purple"; ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
             ctx.strokeStyle = "magenta"; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barWidth, barHeight);
             ctx.restore();
         }
     }
}