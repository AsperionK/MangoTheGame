// Plik: js/bosses/bigMangoBoss.js
// Skopiowany z js/bigMango.js i zmodyfikowany dla bossa

import { GameObject } from '../gameObject.js'; // Ścieżka do gameObject może wymagać '../'
import {
    BASE_PIXEL_SIZE, BIG_MANGO_WIDTH_PIXELS, BIG_MANGO_HEIGHT_PIXELS,
    BIG_MANGO_SPEED, BIG_MANGO_EXPLOSION_RADIUS, BIG_MANGO_KNOCKBACK_STRENGTH,
    BIG_MANGO_EXPLOSION_DAMAGE_FACTOR
} from '../constants.js'; // Ścieżka do constants może wymagać '../'
import { checkRectCollision } from '../utils.js'; // Ścieżka do utils może wymagać '../'
import { spawnExplosion } from '../particle.js'; // Ścieżka do particle może wymagać '../'

// ZMIENIONA NAZWA KLASY
export class BigMangoBoss extends GameObject {
    constructor(cx, cy, angle, damage) {
        const width = BIG_MANGO_WIDTH_PIXELS * BASE_PIXEL_SIZE;
        const height = BIG_MANGO_HEIGHT_PIXELS * BASE_PIXEL_SIZE;
        const x = cx - width / 2;
        const y = cy - height / 2;
        super(x, y, BIG_MANGO_WIDTH_PIXELS, BIG_MANGO_HEIGHT_PIXELS);

        this.angle = angle;
        this.damage = damage;
        this.speed = BIG_MANGO_SPEED;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 5;
        this.markedForDeletion = false;
        this.lastHitTimestamps = new Map();
        this.hitCooldown = 250;
        // ZMIENIONE ID (opcjonalnie)
        this.id = `bigmangoboss_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    update(deltaTime, game) {
        // Usunięto logi debugowania dla czystości
        if (this.markedForDeletion) return;

        // 1. Ruch i rotacja
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;
        this.rotation += this.rotationSpeed * deltaTime;

        // --- USUNIĘTY BLOK SPRAWDZANIA KOLIZJI Z game.boss ---

        // 2. Sprawdzenie kolizji ze zwykłymi wrogami
        const allEnemies = [...game.enemies, ...game.mangizards, ...game.fatMangoes];
        const now = Date.now();
        const { cx: mangoCenterX, cy: mangoCenterY } = this.getCenter();

        for (const enemy of allEnemies) {
             if (enemy.markedForDeletion) continue;
             const lastHitTime = this.lastHitTimestamps.get(enemy.id) || 0;
             if (now - lastHitTime < this.hitCooldown) continue;

             if (checkRectCollision(this, enemy)) {
                 this.lastHitTimestamps.set(enemy.id, now);
                 spawnExplosion(mangoCenterX, mangoCenterY, game.particles); // Efekt przy trafieniu wroga

                 const diedFromDirectHit = enemy.takeDamage(this.damage, 'bigMangoBoss'); // Można zmienić typ obrażeń
                 if (diedFromDirectHit) {
                     enemy.dropLoot(game);
                     continue;
                 }

                 // Odepchnięcie wroga
                 const knockbackForce = BIG_MANGO_KNOCKBACK_STRENGTH;
                 const impulseDeltaTime = 1 / 60;
                 const knockbackAngle = this.angle;
                 enemy.x += Math.cos(knockbackAngle) * knockbackForce * impulseDeltaTime;
                 enemy.y += Math.sin(knockbackAngle) * knockbackForce * impulseDeltaTime;
                 enemy.x = Math.max(0, Math.min(game.width - enemy.width, enemy.x));
                 enemy.y = Math.max(0, Math.min(game.height - enemy.height, enemy.y));

                 // Obrażenia i odepchnięcie obszarowe (splash)
                 const splashRadiusSq = BIG_MANGO_EXPLOSION_RADIUS * BIG_MANGO_EXPLOSION_RADIUS;
                 const splashDamage = this.damage * BIG_MANGO_EXPLOSION_DAMAGE_FACTOR;

                 allEnemies.forEach(otherEnemy => {
                     if (otherEnemy.markedForDeletion || otherEnemy === enemy) return;
                     const otherLastHitTime = this.lastHitTimestamps.get(otherEnemy.id) || 0;
                      if (now - otherLastHitTime < this.hitCooldown) return;

                     const otherCenter = otherEnemy.getCenter();
                     const dx = otherCenter.cx - mangoCenterX;
                     const dy = otherCenter.cy - mangoCenterY;
                     const distSq = dx * dx + dy * dy;

                     if (distSq < splashRadiusSq) {
                          this.lastHitTimestamps.set(otherEnemy.id, now);
                          const diedFromSplash = otherEnemy.takeDamage(splashDamage, 'bigMangoBoss_splash');
                          if (diedFromSplash) {
                              otherEnemy.dropLoot(game);
                          } else {
                              const distance = Math.sqrt(distSq);
                              const normDx = distance > 0 ? dx / distance : 0;
                              const normDy = distance > 0 ? dy / distance : 0;
                              otherEnemy.x += normDx * knockbackForce * impulseDeltaTime;
                              otherEnemy.y += normDy * knockbackForce * impulseDeltaTime;
                              otherEnemy.x = Math.max(0, Math.min(game.width - otherEnemy.width, otherEnemy.x));
                              otherEnemy.y = Math.max(0, Math.min(game.height - otherEnemy.height, otherEnemy.y));
                          }
                     }
                 });
             }
        }

        // 3. Sprawdzenie wyjścia poza ekran
        if (this.isOutOfBounds(game.width, game.height)) {
            this.markedForDeletion = true;
        }
    }

     isOutOfBounds(canvasWidth, canvasHeight) {
        return ( this.x + this.width < 0 || this.x > canvasWidth || this.y + this.height < 0 || this.y > canvasHeight );
    }

    // Metoda draw pozostaje taka sama jak w BigMango
    draw(ctx) {
        // Usunięto log debugowania
        const pixelSize = BASE_PIXEL_SIZE; const drawX = this.x; const drawY = this.y;
        const color1 = "orange", color2 = "darkorange", color3 = "yellow", leafColor = "green";
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        ctx.translate(-(this.x + this.width / 2), -(this.y + this.height / 2));
        ctx.fillStyle = color1; ctx.fillRect(drawX, drawY, this.width, this.height);
        ctx.fillStyle = color2; ctx.fillRect(drawX + this.width * 0.6, drawY + this.height * 0.1, this.width * 0.4, this.height * 0.9); ctx.fillRect(drawX + this.width * 0.1, drawY + this.height * 0.6, this.width * 0.9, this.height * 0.4);
        ctx.fillStyle = color3; ctx.fillRect(drawX + this.width * 0.1, drawY + this.height * 0.1, this.width * 0.3, this.height * 0.3);
        ctx.fillStyle = leafColor; const leafW = this.width * 0.3; const leafH = this.height * 0.3; ctx.fillRect(drawX + this.width * 0.5 - leafW / 2, drawY - leafH * 0.8, leafW, leafH);
        ctx.restore();
    }
}