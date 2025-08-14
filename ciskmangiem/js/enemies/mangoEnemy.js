// Plik: js/enemies/mangoEnemy.js

import { Enemy } from '../enemy.js'; // Ścieżka do bazowej klasy Enemy
import { BASE_PIXEL_SIZE, ENEMY_BASE_WIDTH_PIXELS, ENEMY_BASE_HEIGHT_PIXELS } from '../constants.js';

export class MangoEnemy extends Enemy {
    /**
     * @param {number} x - Początkowa pozycja X
     * @param {number} y - Początkowa pozycja Y
     * @param {number} health - Zdrowie (może być skalowane z wynikiem)
     * @param {number} speed - Prędkość (może być skalowana z wynikiem)
     */
    constructor(x, y, health, speed) {
        super(x, y, ENEMY_BASE_WIDTH_PIXELS, ENEMY_BASE_HEIGHT_PIXELS, health, speed);
        // Można tu dodać specyficzne właściwości dla tego wroga, jeśli potrzebne
    }

    // Metoda update() jest dziedziczona z klasy Enemy - podstawowe podążanie za graczem.
    // Jeśli ten wróg miałby mieć bardziej złożone zachowanie, nadpisalibyśmy ją tutaj.
    // update(deltaTime, player, game) {
    //     super.update(deltaTime, player, game); // Wywołanie logiki bazowej
    //     // ... dodatkowa logika specyficzna dla MangoEnemy
    // }

    /**
     * Rysuje wroga MangoEnemy na canvasie.
     * @param {CanvasRenderingContext2D} ctx - Kontekst rysowania.
     */
    draw(ctx) {
        const pixelSize = BASE_PIXEL_SIZE * this.scale;
        const drawX = this.x;
        const drawY = this.y;

        // Kolory dla tego wroga (przeniesione z oryginalnej funkcji drawEnemy)
        const color1 = "darkgreen";
        const color2 = "#556B2F";
        const color3 = "brown";
        const leafColor = "#4F4F2F";

        // Definicja pikseli wroga (jak w oryginalnym kodzie)
        const pixels = [
            [4,0,leafColor],[5,0,leafColor],[5,1,leafColor],[3,1,color2],[4,1,color1],[6,1,color1],[2,2,color2],[3,2,color1],[4,2,color3],[5,2,color1],[6,2,color1],[7,2,color2],[1,3,color2],[2,3,color1],[3,3,color1],[4,3,color1],[5,3,color3],[6,3,color1],[7,3,color2],[8,3,color2],[1,4,color2],[2,4,color3],[3,4,color1],[4,4,color1],[5,4,color1],[6,4,color1],[7,4,color2],[8,4,color2],[1,5,color2],[2,5,color1],[3,5,color1],[4,5,color3],[5,5,color1],[6,5,color1],[7,5,color2],[8,5,color3],[1,6,color2],[2,6,color1],[3,6,color3],[4,6,color1],[5,6,color1],[6,6,color3],[7,6,color2],[8,6,color2],[2,7,color2],[3,7,color1],[4,7,color1],[5,7,color3],[6,7,color1],[7,7,color2],[8,7,color2],[2,8,color2],[3,8,color3],[4,8,color1],[5,8,color1],[6,8,color1],[7,8,color2],[8,8,color2],[3,9,color2],[4,9,color1],[5,9,color3],[6,9,color1],[7,9,color2],[4,10,color2],[5,10,color1],[6,10,color2],[5,11,color2]
        ];

        ctx.save();
        pixels.forEach(px => {
            ctx.fillStyle = px[2];
            ctx.fillRect(drawX + px[0] * pixelSize, drawY + px[1] * pixelSize, pixelSize, pixelSize);
        });
        ctx.restore();

        // Rysowanie paska zdrowia (metoda odziedziczona z klasy Enemy)
        this.drawHealthBar(ctx);
    }
}