// Plik: js/bigMango.js

import { GameObject } from './gameObject.js';
import {
    BASE_PIXEL_SIZE, BIG_MANGO_WIDTH_PIXELS, BIG_MANGO_HEIGHT_PIXELS,
    BIG_MANGO_SPEED, BIG_MANGO_EXPLOSION_RADIUS, BIG_MANGO_KNOCKBACK_STRENGTH,
    BIG_MANGO_EXPLOSION_DAMAGE_FACTOR
} from './constants.js';
import { checkRectCollision } from './utils.js';
import { spawnExplosion } from './particle.js';

export class BigMango extends GameObject {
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
        this.lastHitTimestamps = new Map(); // Mapa przechowująca czas ostatniego trafienia dla ID wroga
        this.hitCooldown = 250; // ms - Jak często to samo mango może zadać obrażenia/odepchnąć tego samego wroga
        this.id = `bigmango_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }

    update(deltaTime, game) {
        if (this.markedForDeletion) return;

        // 1. Ruch i rotacja
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;
        this.rotation += this.rotationSpeed * deltaTime;

        // 2. Sprawdzenie kolizji z Bossem (niszczy mango)
        if (game.boss && !game.boss.markedForDeletion && !game.boss.isImmune && checkRectCollision(this, game.boss)) {
            const bossDied = game.boss.takeDamage(this.damage);
            // Efekt eksplozji przy trafieniu bossa
            const { cx, cy } = this.getCenter();
            spawnExplosion(cx, cy, game.particles);
            // Oznacz mango do usunięcia TYLKO przy trafieniu bossa
            this.markedForDeletion = true;
            if (bossDied) game.endBossFight();
            return; // Zakończ update dla tego mango
        }

        // 3. Sprawdzenie kolizji ze zwykłymi wrogami (NIE niszczy mango)
        const allEnemies = [...game.enemies, ...game.mangizards, ...game.fatMangoes];
        const now = Date.now();
        const { cx: mangoCenterX, cy: mangoCenterY } = this.getCenter();

        for (const enemy of allEnemies) {
            if (enemy.markedForDeletion) continue;

            // Sprawdź cooldown trafienia dla tego konkretnego wroga
            const lastHitTime = this.lastHitTimestamps.get(enemy.id) || 0;
            if (now - lastHitTime < this.hitCooldown) {
                continue; // Ten wróg został niedawno trafiony przez to mango
            }

            if (checkRectCollision(this, enemy)) {
                // --- Kolizja z wrogiem ---
                this.lastHitTimestamps.set(enemy.id, now); // Zapisz czas trafienia

                // a) Efekt wizualny eksplozji przy każdym trafieniu
                spawnExplosion(mangoCenterX, mangoCenterY, game.particles);

                // b) Bezpośrednie obrażenia
                const diedFromDirectHit = enemy.takeDamage(this.damage, 'bigMango');
                if (diedFromDirectHit) {
                    enemy.dropLoot(game);
                    // Wróg zabity, nie ma sensu go odpychać, przejdź do następnego
                    continue;
                }

                // c) Odepchnięcie wroga, który przeżył
                const knockbackForce = BIG_MANGO_KNOCKBACK_STRENGTH;
                const impulseDeltaTime = 1 / 60; // Symulacja impulsu
                // Używamy kąta lotu mango do określenia kierunku odepchnięcia
                const knockbackAngle = this.angle;
                enemy.x += Math.cos(knockbackAngle) * knockbackForce * impulseDeltaTime;
                enemy.y += Math.sin(knockbackAngle) * knockbackForce * impulseDeltaTime;
                // Ograniczenie pozycji wroga w granicach ekranu
                enemy.x = Math.max(0, Math.min(game.width - enemy.width, enemy.x));
                enemy.y = Math.max(0, Math.min(game.height - enemy.height, enemy.y));

                // d) Obrażenia obszarowe i odepchnięcie dla INNYCH wrogów w pobliżu miejsca trafienia
                const splashRadiusSq = BIG_MANGO_EXPLOSION_RADIUS * BIG_MANGO_EXPLOSION_RADIUS;
                const splashDamage = this.damage * BIG_MANGO_EXPLOSION_DAMAGE_FACTOR;

                allEnemies.forEach(otherEnemy => {
                    // Nie wpływaj na wroga trafionego bezpośrednio ani na samego siebie
                    if (otherEnemy.markedForDeletion || otherEnemy === enemy) return;

                    // Sprawdź cooldown trafienia splash dla tego innego wroga
                    const otherLastHitTime = this.lastHitTimestamps.get(otherEnemy.id) || 0;
                     if (now - otherLastHitTime < this.hitCooldown) {
                         return;
                     }

                    const otherCenter = otherEnemy.getCenter();
                    const dx = otherCenter.cx - mangoCenterX; // Od środka mango
                    const dy = otherCenter.cy - mangoCenterY;
                    const distSq = dx * dx + dy * dy;

                    if (distSq < splashRadiusSq) {
                         this.lastHitTimestamps.set(otherEnemy.id, now); // Zapisz czas trafienia splash

                        // Obrażenia splash
                         const diedFromSplash = otherEnemy.takeDamage(splashDamage, 'bigMango_splash');
                         if (diedFromSplash) {
                             otherEnemy.dropLoot(game);
                         } else {
                             // Odepchnięcie splash (jeśli przeżył)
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

                // WAŻNE: NIE oznaczaj mango do usunięcia i NIE przerywaj pętli wrogów
                // break; // Usuwamy break, aby mango mogło trafić wielu wrogów w jednej klatce
            }
        }

        // 4. Sprawdzenie wyjścia poza ekran (niszczy mango)
        if (this.isOutOfBounds(game.width, game.height)) {
            this.markedForDeletion = true;
            // Można dodać tu efekt eksplozji, jeśli mango ma eksplodować przy wyjściu poza ekran
            // const { cx, cy } = this.getCenter();
            // spawnExplosion(cx, cy, game.particles);
        }
    }

    // Metody isOutOfBounds i draw jak poprzednio
     isOutOfBounds(canvasWidth, canvasHeight) {
        return ( this.x + this.width < 0 || this.x > canvasWidth || this.y + this.height < 0 || this.y > canvasHeight );
    }

    draw(ctx) {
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