// Plik: js/enemyBullet.js

import { Projectile } from './projectile.js';
import {
    BASE_PIXEL_SIZE,
    MANGIZARD_PROJECTILE_SPEED, MANGIZARD_PROJECTILE_SIZE_PIXELS,
    FAT_MANGO_PROJECTILE_SPEED, FAT_MANGO_PROJECTILE_SIZE_PIXELS,
    // Dodajemy stałe dla lasera ćwiartki
    QUARTER_LASER_SPEED, QUARTER_LASER_DAMAGE, QUARTER_LASER_WIDTH
} from './constants.js';

// --- Pocisk Mangizarda ---
export class MangizardProjectile extends Projectile {
    constructor(x, y, angle) {
        const damage = 1;
        const baseSizePixels = MANGIZARD_PROJECTILE_SIZE_PIXELS;
        super(x, y, angle, MANGIZARD_PROJECTILE_SPEED, damage, baseSizePixels, baseSizePixels);
        this.id = `mzp_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    draw(ctx) {
        const size = this.width; const drawX = this.x; const drawY = this.y;
        const color1 = "#FF00FF"; const color2 = "#8A2BE2"; const glowColor = "rgba(255, 105, 180, 0.7)";
        ctx.save();
        const blink = Math.sin(Date.now() / 100) > 0;
        ctx.fillStyle = blink ? color1 : color2; ctx.shadowBlur = blink ? 8 : 4; ctx.shadowColor = glowColor;
        ctx.beginPath();
        ctx.moveTo(drawX + size * 0.5, drawY); ctx.lineTo(drawX + size * 0.65, drawY + size * 0.35); ctx.lineTo(drawX + size, drawY + size * 0.5); ctx.lineTo(drawX + size * 0.65, drawY + size * 0.65); ctx.lineTo(drawX + size * 0.5, drawY + size); ctx.lineTo(drawX + size * 0.35, drawY + size * 0.65); ctx.lineTo(drawX, drawY + size * 0.5); ctx.lineTo(drawX + size * 0.35, drawY + size * 0.35);
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }
}


// --- Pocisk Grubego Mango ---
export class FatMangoProjectile extends Projectile {
    constructor(x, y, angle) {
        const damage = 1;
        const baseSizePixels = FAT_MANGO_PROJECTILE_SIZE_PIXELS;
        super(x, y, angle, FAT_MANGO_PROJECTILE_SPEED, damage, baseSizePixels, baseSizePixels);
        this.color = "#A0522D";
        this.id = `fmp_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    draw(ctx) {
        const pixelSize = BASE_PIXEL_SIZE; const { cx, cy } = this.getCenter();
        const spriteWidthPixels = 7; const spriteHeightPixels = 5;
        const drawOffsetX = (spriteWidthPixels / 2) * pixelSize; const drawOffsetY = (spriteHeightPixels / 2) * pixelSize;
        const color1 = "#CD853F"; const color2 = "#8B4513"; const highlight = "#DAA520";
        const pixels = [ [2,0,color1],[3,0,color1],[4,0,color1],[5,0,color1],[1,1,color1],[2,1,color2],[3,1,highlight],[4,1,color2],[5,1,color1],[6,1,color1],[1,2,color1],[2,2,color2],[3,2,highlight],[4,2,color2],[5,2,color1],[6,2,color1],[1,3,color1],[2,3,color2],[3,3,highlight],[4,3,color2],[5,3,color1],[6,3,color1],[2,4,color1],[3,4,color1],[4,4,color1],[5,4,color1] ];
        ctx.save(); pixels.forEach(px => { ctx.fillStyle = px[2]; ctx.fillRect(cx - drawOffsetX + px[0] * pixelSize, cy - drawOffsetY + px[1] * pixelSize, pixelSize, pixelSize); }); ctx.restore();
    }
}

// ---> POCZĄTEK NOWEJ KLASY: QuarterLaser <---
/**
 * Pocisk lasera wystrzeliwany przez ćwiartki Mangodzilli.
 */
export class QuarterLaser extends Projectile {
    /**
     * @param {number} x - Początkowa pozycja X (środek)
     * @param {number} y - Początkowa pozycja Y (środek)
     * @param {number} angle - Kąt lotu w radianach
     */
    constructor(x, y, angle) {
        // Laser to cienki prostokąt, użyjemy stałej szerokości i małej wysokości bazowej
        const baseWidthPixels = QUARTER_LASER_WIDTH / BASE_PIXEL_SIZE; // Obliczamy bazową szerokość
        const baseHeightPixels = 1; // Bardzo cienki
        const damage = QUARTER_LASER_DAMAGE;
        const speed = QUARTER_LASER_SPEED;

        super(x, y, angle, speed, damage, baseWidthPixels, baseHeightPixels);
        this.id = `ql_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    // Update dziedziczymy z Projectile (prosty ruch)

    /**
     * Rysuje laser ćwiartki jako cienki prostokąt.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        ctx.save();
        // Przesuń kontekst do środka pocisku, obróć zgodnie z kątem, cofnij przesunięcie
        // To sprawi, że prostokąt będzie obrócony w kierunku lotu
        const { cx, cy } = this.getCenter();
        ctx.translate(cx, cy);
        ctx.rotate(this.angle); // Obróć zgodnie z kierunkiem lotu
        ctx.translate(-cx, -cy);

        // Narysuj prostokąt w odpowiedniej pozycji (jego środek to cx, cy przed translacją)
        ctx.fillStyle = 'cyan'; // Kolor lasera ćwiartki
        // Długość prostokąta lasera (może być stała lub oparta na this.width)
        const laserLength = this.width * 2; // Trochę dłuższy niż szerokość dla lepszego efektu wizualnego
        const laserHeight = this.height; // Używamy wysokości z GameObject
        ctx.fillRect(cx - laserLength / 2, cy - laserHeight / 2, laserLength, laserHeight);

        ctx.restore(); // Przywróć stan kontekstu
    }
}
// ---> KONIEC NOWEJ KLASY: QuarterLaser <---