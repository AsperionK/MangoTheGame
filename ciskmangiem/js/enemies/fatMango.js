// Plik: js/enemies/fatMango.js

import { Player } from '../player.js';
import { Enemy } from '../enemy.js';
import {
    BASE_PIXEL_SIZE, PLAYER_BASE_WIDTH_PIXELS, PLAYER_BASE_HEIGHT_PIXELS,
    ENEMY_BASE_SPEED, FAT_MANGO_BASE_HP, FAT_MANGO_SPEED_FACTOR,
    FAT_MANGO_SCALE_FACTOR, FAT_MANGO_EAT_RADIUS_MULTIPLIER,
    FAT_MANGO_COINS_TO_SHOOT
} from '../constants.js';
import { getAngle, checkCircleCollision, checkRectCollision } from '../utils.js';
// Placeholders - będziemy potrzebować tych klas
import { FatMangoProjectile } from '../enemyBullet.js';
import { RedPearl } from '../pickup.js'; // Zakładamy, że Czerwona Perła będzie w pickup.js

export class FatMango extends Enemy {
    /**
     * @param {number} x - Początkowa pozycja X
     * @param {number} y - Początkowa pozycja Y
     * @param {number} healthMultiplier - Mnożnik zdrowia
     * @param {number} baseSpeed - Bazowa prędkość zwykłych wrogów
     */
    constructor(x, y, healthMultiplier = 1, baseSpeed = ENEMY_BASE_SPEED) {
        const health = Math.ceil(FAT_MANGO_BASE_HP * healthMultiplier);
        // Gruby Mango używa wymiarów gracza * skala
        super(x, y, PLAYER_BASE_WIDTH_PIXELS, PLAYER_BASE_HEIGHT_PIXELS, health, baseSpeed * FAT_MANGO_SPEED_FACTOR, FAT_MANGO_SCALE_FACTOR);

        this.target = null; // Cel (gracz, moneta lub perła)
        this.eatRadius = (this.width / 2) * FAT_MANGO_EAT_RADIUS_MULTIPLIER;
        this.coinsEaten = 0;

        // Kolory do rysowania
        this.color1 = "#FFB347"; // Jasnopomarańczowy
        this.color2 = "#FFA07A"; // Łososiowy
        this.color3 = "#FFE4B5"; // Miodowy
        this.leafColor = "#90EE90"; // Jasnozielony

        this.id = `fatmango_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    /**
     * Znajduje najbliższy cel (Perła > Moneta > Gracz).
     * @param {Player} player
     * @param {Array<Pickup>} pickups - Tablica wszystkich pickupów (monety, perły)
     */
    findTarget(player, pickups) {
        this.target = null;
        let closestTarget = null;
        let minTargetDistSq = Infinity;
        const { cx: fmCX, cy: fmCY } = this.getCenter();

        // Priorytet 1: Perły
        pickups.forEach(p => {
            if (p && p.type === 'pearl' && !p.markedForDeletion) { // Upewnij się, że perła istnieje i nie jest usuwana
                const dx = p.x - fmCX;
                const dy = p.y - fmCY;
                const distSq = dx * dx + dy * dy;
                if (distSq < minTargetDistSq) {
                    minTargetDistSq = distSq;
                    closestTarget = p;
                }
            }
        });

        // Priorytet 2: Monety (jeśli nie znaleziono perły)
        if (!closestTarget) {
            pickups.forEach(p => {
                 if (p && p.type === 'coin' && !p.markedForDeletion) { // Upewnij się, że moneta istnieje
                    const dx = p.x - fmCX;
                    const dy = p.y - fmCY;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < minTargetDistSq) {
                        minTargetDistSq = distSq;
                        closestTarget = p;
                    }
                }
            });
        }

        // Priorytet 3: Gracz (jeśli nic innego nie znaleziono)
        this.target = closestTarget ? closestTarget : player;
    }

    /**
     * Aktualizuje logikę Grubego Mango: szukanie celu, ruch, jedzenie, strzelanie.
     * @param {number} deltaTime - Czas od ostatniej klatki.
     * @param {Player} player - Obiekt gracza.
     * @param {Game} game - Główny obiekt gry.
     */
    update(deltaTime, player, game) {
        // 1. Znajdź cel
        this.findTarget(player, game.pickups); // Przekazujemy tablicę pickupów z gry

        // 2. Ruch w kierunku celu
        if (this.target) {
            const targetCenter = this.target instanceof Player ? this.target.getCenter() : { cx: this.target.x, cy: this.target.y };
            const enemyCenter = this.getCenter();
            const angle = getAngle(enemyCenter.cx, enemyCenter.cy, targetCenter.cx, targetCenter.cy);

            this.x += Math.cos(angle) * this.speed * deltaTime;
            this.y += Math.sin(angle) * this.speed * deltaTime;
        }

        // 3. Jedzenie pickupów
        const { cx: fmCX, cy: fmCY } = this.getCenter();
        const eatCircle = { x: fmCX, y: fmCY, radius: this.eatRadius };

        game.pickups.forEach(p => {
             if (p && !p.markedForDeletion) {
                // Używamy prostszej kolizji okrąg-punkt dla pickupów
                const dx = p.x - fmCX;
                const dy = p.y - fmCY;
                const distSq = dx*dx + dy*dy;

                if (distSq < this.eatRadius * this.eatRadius) {
                     if (p.type === 'pearl') {
                        p.markedForDeletion = true; // Oznacz perłę do usunięcia
                        this.shootRedPearl(game); // Wystrzel czerwoną perłę
                        game.showFeedback("Mniam Perła!", 'lightblue', 800);
                     } else if (p.type === 'coin') {
                        p.markedForDeletion = true; // Oznacz monetę do usunięcia
                        this.coinsEaten++;
                         game.showFeedback(`+1 (${this.coinsEaten})`, 'gold', 300);
                        if (this.coinsEaten >= FAT_MANGO_COINS_TO_SHOOT) {
                            this.coinsEaten = 0;
                            this.shootProjectile(game);
                        }
                     }
                }
             }
        });


        // 4. Kolizja z graczem (teleportacja) będzie obsługiwana w game.js
        //    checkPlayerCollision(player, game);
    }

    /**
     * Wystrzeliwuje brązowy pocisk.
     * @param {Game} game
     */
    shootProjectile(game) {
        const { cx, cy } = this.getCenter();
        const playerCenter = game.player.getCenter();
        const angle = getAngle(cx, cy, playerCenter.cx, playerCenter.cy);
         game.showFeedback("PLU!", 'brown', 500);
        // UWAGA: FatMangoProjectile nie jest jeszcze zdefiniowany!
        game.addEnemyProjectile(new FatMangoProjectile(cx, cy, angle));
    }

    /**
     * Wystrzeliwuje czerwoną perłę (traktowaną jak zagrożenie/pickup).
     * @param {Game} game
     */
    shootRedPearl(game) {
        const { cx, cy } = this.getCenter();
        const playerCenter = game.player.getCenter();
        const angle = getAngle(cx, cy, playerCenter.cx, playerCenter.cy);

        // UWAGA: RedPearl nie jest jeszcze zdefiniowany!
         // Czerwone perły są bardziej jak zagrożenia niż pociski wroga
         game.addPickup(new RedPearl(cx, cy, angle));
    }

    /**
     * Rysuje Grubego Mango.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        const pixelSize = BASE_PIXEL_SIZE; // Gruby mango ma własną skalę
        const scale = this.scale;
        const drawX = this.x;
        const drawY = this.y;

        const pixels = [ /* ... Skopiuj tablicę pikseli FatMango ... */
             // Używa this.color1, this.color2, this.color3, this.leafColor
             [4,0,this.leafColor],[5,0,this.leafColor],[5,1,this.leafColor],[3,1,this.color3],[4,1,this.color1],[6,1,this.color1],
             [2,2,this.color3],[3,2,this.color1],[4,2,this.color1],[5,2,this.color1],[6,2,this.color1],[7,2,this.color2],
             [1,3,this.color3],[2,3,this.color1],[3,3,this.color1],[4,3,this.color1],[5,3,this.color1],[6,3,this.color1],[7,3,this.color2],[8,3,this.color2],
             [1,4,this.color3],[2,4,this.color1],[3,4,this.color1],[4,4,this.color1],[5,4,this.color1],[6,4,this.color1],[7,4,this.color2],[8,4,this.color2],
             [1,5,this.color3],[2,5,this.color1],[3,5,this.color1],[4,5,this.color1],[5,5,this.color1],[6,5,this.color1],[7,5,this.color2],[8,5,this.color2],
             [1,6,this.color3],[2,6,this.color1],[3,6,this.color1],[4,6,this.color1],[5,6,this.color1],[6,6,this.color1],[7,6,this.color2],[8,6,this.color2],
             [1,7,this.color3],[2,7,this.color1],[3,7,this.color1],[4,7,this.color1],[5,7,this.color1],[6,7,this.color1],[7,7,this.color2],[8,7,this.color2],
             [1,8,this.color3],[2,8,this.color1],[3,8,this.color1],[4,8,this.color1],[5,8,this.color1],[6,8,this.color1],[7,8,this.color2],[8,8,this.color2],
             [2,9,this.color3],[3,9,this.color1],[4,9,this.color1],[5,9,this.color1],[6,9,this.color1],[7,9,this.color2],[8,9,this.color2],
             [3,10,this.color3],[4,10,this.color1],[5,10,this.color1],[6,10,this.color1],[7,10,this.color2],
             [4,11,this.color3],[5,11,this.color1],[6,11,this.color2],
             [5,12,this.color2]
        ];

        ctx.save();
        pixels.forEach(px => {
            ctx.fillStyle = px[2];
            // Rysowanie z uwzględnieniem skali obiektu
            ctx.fillRect(drawX + px[0] * pixelSize * scale, drawY + px[1] * pixelSize * scale, pixelSize * scale, pixelSize * scale);
        });
        ctx.restore();

        // Rysowanie paska zdrowia
        this.drawHealthBar(ctx);

        // Opcjonalnie: rysowanie promienia jedzenia dla debugowania
        // const { cx, cy } = this.getCenter();
        // ctx.strokeStyle = 'yellow';
        // ctx.beginPath();
        // ctx.arc(cx, cy, this.eatRadius, 0, Math.PI * 2);
        // ctx.stroke();
    }
}