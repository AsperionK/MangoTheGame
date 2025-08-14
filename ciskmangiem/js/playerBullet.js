// Plik: js/playerBullet.js

import { Projectile } from './projectile.js';
import {
    BASE_PIXEL_SIZE, BULLET_BASE_WIDTH_PIXELS, BULLET_BASE_HEIGHT_PIXELS,
    MANGIZARD_REFLECTED_BULLET_DAMAGE, MAGNETIC_CISK_TURN_SPEED // Dodano stałą prędkości skrętu
} from './constants.js';
import { getAngle } from './utils.js'; // Potrzebujemy getAngle do namierzania

export class PlayerBullet extends Projectile {
    /**
     * @param {number} x - Początkowa pozycja X (środek)
     * @param {number} y - Początkowa pozycja Y (środek)
     * @param {number} angle - Kąt lotu w radianach
     * @param {number} speed - Prędkość
     * @param {number} damage - Obrażenia
     * @param {number} pierceLeft - Ile celów może jeszcze przebić (0 = brak przebicia)
     * @param {boolean} [isHoming=false] - Czy pocisk ma namierzać
     * @param {number} [homingRange=0] - Zasięg namierzania
     */
    constructor(x, y, angle, speed, damage, pierceLeft, isHoming = false, homingRange = 0) {
        super(x, y, angle, speed, damage, BULLET_BASE_WIDTH_PIXELS, BULLET_BASE_HEIGHT_PIXELS);

        this.pierceLeft = pierceLeft;
        this.hitEnemies = new Set(); // Zbiór ID trafionych wrogów, aby uniknąć podwójnych trafień

        // Do obsługi odbić przez Mangizarda
        this.isReflected = false;
        this.reflectedDamage = MANGIZARD_REFLECTED_BULLET_DAMAGE;

        // Właściwości dla Magnetycznego Ciska
        this.isHoming = isHoming;
        this.homingRange = homingRange;
        this.homingRangeSq = homingRange * homingRange; // Kwadrat zasięgu dla optymalizacji
        this.homingTarget = null; // Aktualny cel namierzania (obiekt wroga)
        this.turnSpeed = MAGNETIC_CISK_TURN_SPEED; // Prędkość skręcania (z constants.js)
        this.findTargetCooldown = 100; // ms - Jak często szukać nowego celu
        this.lastTargetFindTime = 0; // Czas ostatniego wyszukiwania celu
    }

    /**
     * Rejestruje trafienie wroga. Zmniejsza licznik przebicia.
     * Oznacza pocisk do usunięcia, jeśli nie może już przebijać.
     * @param {string | number} enemyId - Unikalny identyfikator trafionego wroga.
     */
    registerHit(enemyId) {
        if (!this.hitEnemies.has(enemyId)) {
            this.hitEnemies.add(enemyId);

            // Jeśli namierzaliśmy tego wroga, tracimy cel
            if (this.homingTarget && this.homingTarget.id === enemyId) {
                this.homingTarget = null;
            }

            if (this.pierceLeft <= 0) {
                this.markedForDeletion = true;
            } else {
                this.pierceLeft--;
            }
        }
    }

    /**
     * Zmienia stan pocisku na odbity przez Mangizarda.
     */
    reflect() {
        this.isReflected = true;
        this.isHoming = false; // Odbity pocisk przestaje namierzać
        this.homingTarget = null;
        this.pierceLeft = 0; // Odbity pocisk nie przebija dalej
        this.hitEnemies.clear(); // Może teraz trafić gracza
        this.angle += Math.PI + (Math.random() - 0.5) * 0.2; // Odwróć kąt + małe odchylenie
        this.damage = this.reflectedDamage; // Zmień obrażenia na obrażenia odbite
    }

    /**
     * Aktualizuje logikę pocisku, w tym namierzanie.
     * @param {number} deltaTime - Czas od ostatniej klatki w sekundach.
     * @param {Game} game - Referencja do obiektu gry dla dostępu do wrogów/bossa.
     */
    update(deltaTime, game) {
        if (this.markedForDeletion) return;

        const now = Date.now();

        // --- Logika Namierzania (Magnetyczny Cisk) ---
        if (this.isHoming && !this.isReflected) {

            // 1. Sprawdź, czy obecny cel nadal jest ważny (istnieje, nie jest usunięty, jest w zasięgu)
            if (this.homingTarget) {
                if (this.homingTarget.markedForDeletion) {
                    this.homingTarget = null; // Cel zginął
                } else {
                    const targetCenter = this.homingTarget.getCenter();
                    const bulletCenter = this.getCenter();
                    const dx = targetCenter.cx - bulletCenter.cx;
                    const dy = targetCenter.cy - bulletCenter.cy;
                    const distSq = dx * dx + dy * dy;
                    // Sprawdź, czy cel nie wyszedł za daleko (dodaj histerezę, np. 10% większy zasięg)
                    if (distSq > this.homingRangeSq * 1.1) {
                        this.homingTarget = null; // Cel za daleko
                    }
                }
            }

            // 2. Jeśli nie ma celu lub minął cooldown, szukaj nowego celu
            if (!this.homingTarget && now - this.lastTargetFindTime > this.findTargetCooldown) {
                this.findNearestEnemy(game); // Wywołaj funkcję szukającą celu
                this.lastTargetFindTime = now;
            }

            // 3. Jeśli mamy cel, skręcaj w jego kierunku
            if (this.homingTarget) {
                const targetCenter = this.homingTarget.getCenter();
                const bulletCenter = this.getCenter();
                const targetAngle = getAngle(bulletCenter.cx, bulletCenter.cy, targetCenter.cx, targetCenter.cy);

                // Oblicz różnicę kątów i znormalizuj ją do zakresu (-PI, PI]
                let angleDiff = targetAngle - this.angle;
                while (angleDiff <= -Math.PI) angleDiff += 2 * Math.PI;
                while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;

                // Maksymalna zmiana kąta w tej klatce
                const turnAmount = this.turnSpeed * deltaTime;

                // Skręć w odpowiednim kierunku, nie przekraczając maksymalnej prędkości skrętu
                if (Math.abs(angleDiff) < turnAmount) {
                    this.angle = targetAngle; // Ustaw bezpośrednio, jeśli jesteśmy blisko celu
                } else {
                    this.angle += Math.sign(angleDiff) * turnAmount; // Skręć o maksymalną wartość
                }

                // Upewnij się, że kąt pocisku pozostaje w zakresie [0, 2*PI)
                this.angle = (this.angle + 2 * Math.PI) % (2 * Math.PI);
            }
        }

        // --- Podstawowy Ruch Pocisku (zawsze wykonywany) ---
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;

        // Oznacz do usunięcia, jeśli pocisk wyleci poza ekran
        if (this.isOutOfBounds(game.width, game.height)) {
            this.markedForDeletion = true;
        }
    }

    /**
     * Znajduje najbliższego aktywnego wroga (w tym bossa/ćwiartki) w zasięgu namierzania
     * i ustawia go jako homingTarget.
     * @param {Game} game - Referencja do obiektu gry.
     */
    findNearestEnemy(game) {
        let nearestEnemy = null;
        let minDistanceSq = this.homingRangeSq; // Użyj kwadratu zasięgu
        const bulletCenter = this.getCenter();

        // Zbierz wszystkich potencjalnych wrogów do jednej tablicy
        const potentialTargets = [...game.enemies, ...game.mangizards, ...game.fatMangoes];
        // Dodaj aktywnego bossa (jeśli jest)
        if (game.boss && !game.boss.markedForDeletion) {
            potentialTargets.push(game.boss);
        }
        // Dodaj aktywne ćwiartki bossa (jeśli są)
        if (game.bossQuarters && game.bossQuarters.length > 0) {
            potentialTargets.push(...game.bossQuarters.filter(q => !q.markedForDeletion));
        }
        // Można by też dodać klony, jeśli mają być namierzane
        // if (game.bossClones && game.bossClones.length > 0) {
        //    potentialTargets.push(...game.bossClones.filter(c => !c.markedForDeletion));
        // }

        // Przejdź przez wszystkich potencjalnych wrogów
        for (const enemy of potentialTargets) {
            // Pomiń, jeśli wróg nie istnieje lub jest już oznaczony do usunięcia
            if (!enemy || enemy.markedForDeletion) continue;

            const enemyCenter = enemy.getCenter();
            const dx = enemyCenter.cx - bulletCenter.cx;
            const dy = enemyCenter.cy - bulletCenter.cy;
            const distanceSq = dx * dx + dy * dy;

            // Jeśli wróg jest bliżej niż dotychczasowy najbliższy i jest w zasięgu
            if (distanceSq < minDistanceSq) {
                minDistanceSq = distanceSq;
                nearestEnemy = enemy;
            }
        }

        // Ustaw znaleziony najbliższy cel (lub null, jeśli nic nie znaleziono w zasięgu)
        this.homingTarget = nearestEnemy;
    }

    /**
     * Rysuje pocisk gracza, zmieniając kolor, jeśli namierza cel.
     * @param {CanvasRenderingContext2D} ctx - Kontekst rysowania.
     */
    draw(ctx) {
        const pixelSize = BASE_PIXEL_SIZE * this.scale;
        const drawX = this.x; // GameObject przechowuje lewy górny róg
        const drawY = this.y;

        // Zmień kolory w zależności od stanu pocisku
        const color1 = this.isReflected ? "purple" : (this.isHoming ? "cyan" : "yellow");
        const color2 = this.isReflected ? "magenta" : (this.isHoming ? "blue" : "orange");
        const leafColor = this.isReflected ? "darkviolet" : (this.isHoming ? "lightblue" : "lightgreen"); // Nazwa 'leaf' historyczna

        // Definicja pikseli pocisku
        const pixels = [
            [1,0,leafColor],[2,0,leafColor],
            [1,1,color1],[2,1,color1],
            [0,2,color1],[1,2,color1],[2,2,color1],[3,2,color2],
            [0,3,color1],[1,3,color1],[2,3,color2],[3,3,color2],
            [1,4,color2],[2,4,color2]
        ];

        ctx.save();
        // Rysuj każdy piksel
        pixels.forEach(px => {
            ctx.fillStyle = px[2];
            ctx.fillRect(drawX + px[0] * pixelSize, drawY + px[1] * pixelSize, pixelSize, pixelSize);
        });
        ctx.restore();

        // Opcjonalne rysowanie bounding boxa dla debugowania
        // ctx.strokeStyle = 'red';
        // ctx.strokeRect(this.x, this.y, this.width, this.height);
        // Opcjonalne rysowanie linii do celu dla debugowania
        // if(this.isHoming && this.homingTarget) {
        //    const bc = this.getCenter();
        //    const tc = this.homingTarget.getCenter();
        //    ctx.strokeStyle = 'lime';
        //    ctx.beginPath();
        //    ctx.moveTo(bc.cx, bc.cy);
        //    ctx.lineTo(tc.cx, tc.cy);
        //    ctx.stroke();
        // }
    }
}
