// Plik: js/pickup.js

import { GameObject } from './gameObject.js';
import {
    BASE_PIXEL_SIZE, COIN_BASE_RADIUS_PIXELS, MEDKIT_BASE_WIDTH_PIXELS,
    MEDKIT_BASE_HEIGHT_PIXELS, PEARL_BASE_RADIUS_PIXELS,
    RED_PEARL_RADIUS_PIXELS, RED_PEARL_SPEED, RED_PEARL_COLOR,
    // Stałe Mangneto
    COIN_ORBIT_RADIUS_BASE, COIN_ORBIT_RADIUS_RANDOM_FACTOR, COIN_ORBIT_SPEED,
    COIN_ORBIT_SNAP_SPEED, MANGNETO_COIN_DESTROY_CHANCE
} from './constants.js';
import { getAngle, getRandomFloat, checkCircleRectCollision } from './utils.js';
import { Player } from './player.js';
import { spawnExplosion } from './particle.js';

export class Pickup extends GameObject {
    constructor(x, y, baseWidthPixels, baseHeightPixels, type) { /* ... jak poprzednio ... */ const width = baseWidthPixels * BASE_PIXEL_SIZE; const height = baseHeightPixels * BASE_PIXEL_SIZE; const isCircle = (type === 'coin' || type === 'pearl' || type === 'red_pearl'); const initialX = isCircle ? x - width / 2 : x; const initialY = isCircle ? y - height / 2 : y; super(initialX, initialY, baseWidthPixels, baseHeightPixels); this.type = type; this.markedForDeletion = false; this.radius = isCircle ? width / 2 : Math.max(width, height) / 2; this.centerX = initialX + this.width / 2; this.centerY = initialY + this.height / 2; this.id = `${type}_${Date.now()}_${Math.random().toString(16).slice(2)}`; }
    update(deltaTime, game) { this.centerX = this.x + this.width / 2; this.centerY = this.y + this.height / 2; }
    draw(ctx) { /* ... Placeholder ... */ }
    onCollect(player, game) { if (this.markedForDeletion) return false; this.markedForDeletion = true; return true; }
}

// --- Moneta ---
export class Coin extends Pickup {
    constructor(x, y) {
        super(x, y, COIN_BASE_RADIUS_PIXELS * 2, COIN_BASE_RADIUS_PIXELS * 2, 'coin');
        this.isOrbiting = false; this.orbitTarget = null; this.orbitRadius = 0;
        this.orbitAngle = 0; this.orbitSpeed = COIN_ORBIT_SPEED * (getRandomFloat(0.8, 1.2));
        this.isSnappingToOrbit = false; this.targetOrbitRadius = 0; this.snapSpeed = COIN_ORBIT_SNAP_SPEED;
        this.lastCollisionTime = 0; this.collisionCooldown = 100; // ms
    }

    startOrbiting(player) {
        if (this.isOrbiting || this.isSnappingToOrbit) return;
        this.isSnappingToOrbit = true; this.isOrbiting = false; this.orbitTarget = player;
        const playerCenter = player.getCenter(); const coinCenter = this.getCenter();
        this.targetOrbitRadius = COIN_ORBIT_RADIUS_BASE + getRandomFloat(0, COIN_ORBIT_RADIUS_RANDOM_FACTOR);
        this.orbitAngle = getAngle(playerCenter.cx, playerCenter.cy, coinCenter.cx, coinCenter.cy);
    }

    /**
     * Aktualizuje logikę monety: dolot, orbitowanie, kolizje z wrogami I BOSSEM.
     */
    update(deltaTime, game) {
        if (!this.orbitTarget || this.markedForDeletion) { super.update(deltaTime, game); return; }
        const targetCenter = this.orbitTarget.getCenter();
        const coinCenter = this.getCenter();
        const now = Date.now();

        if (this.isSnappingToOrbit) {
            // --- Faza Dolotu na Orbitę ---
            const targetOrbitX = targetCenter.cx + Math.cos(this.orbitAngle) * this.targetOrbitRadius;
            const targetOrbitY = targetCenter.cy + Math.sin(this.orbitAngle) * this.targetOrbitRadius;
            const dx = targetOrbitX - coinCenter.cx; const dy = targetOrbitY - coinCenter.cy;
            const distance = Math.sqrt(dx * dx + dy * dy); const moveAmount = this.snapSpeed * deltaTime;
            if (distance <= moveAmount) {
                this.x = targetOrbitX - this.width / 2; this.y = targetOrbitY - this.height / 2;
                this.orbitRadius = this.targetOrbitRadius; this.isSnappingToOrbit = false; this.isOrbiting = true;
            } else {
                const moveX = (dx / distance) * moveAmount; const moveY = (dy / distance) * moveAmount;
                this.x += moveX; this.y += moveY;
            }
            this.centerX = this.x + this.width / 2; this.centerY = this.y + this.height / 2;

        } else if (this.isOrbiting) {
            // --- Faza Orbitowania ---
            this.orbitAngle += this.orbitSpeed * deltaTime; this.orbitAngle %= (Math.PI * 2);
            const newCenterX = targetCenter.cx + Math.cos(this.orbitAngle) * this.orbitRadius;
            const newCenterY = targetCenter.cy + Math.sin(this.orbitAngle) * this.orbitRadius;
            this.x = newCenterX - this.width / 2; this.y = newCenterY - this.height / 2;
            this.centerX = newCenterX; this.centerY = newCenterY;

            // --- Kolizje Orbitującej Monety ---
            if (now - this.lastCollisionTime > this.collisionCooldown) {
                const coinHitbox = { x: this.centerX, y: this.centerY, radius: this.radius };
                let hitTarget = false; // Flaga, czy trafiono cokolwiek w tej klatce

                // ---> POCZĄTEK ZMIANY: Kolizja z Bossem <---
                if (game.boss && !game.boss.markedForDeletion && !game.boss.isImmune) {
                    if (checkCircleRectCollision(coinHitbox, game.boss)) {
                        hitTarget = true; // Trafiono bossa
                        this.lastCollisionTime = now;
                        const damageToDeal = this.orbitTarget.damage || 1;
                        const bossDied = game.boss.takeDamage(damageToDeal);
                        if (bossDied) {
                            game.endBossFight(); // Gra obsługuje koniec walki
                        }

                        if (Math.random() < MANGNETO_COIN_DESTROY_CHANCE) {
                            this.markedForDeletion = true;
                            spawnExplosion(this.centerX, this.centerY, game.particles);
                            game.showFeedback("Zonk!", 'grey', 300);
                        } else {
                            game.showFeedback("BAM BOSS!", 'yellow', 300);
                        }
                    }
                }
                // ---> KONIEC ZMIANY <---

                // Kolizja ze zwykłymi wrogami (tylko jeśli nie trafiono bossa I moneta nie została zniszczona)
                if (!hitTarget && !this.markedForDeletion) {
                    const allEnemies = [...game.enemies, ...game.mangizards, ...game.fatMangoes];
                    for (const enemy of allEnemies) {
                        if (enemy.markedForDeletion) continue;
                        if (checkCircleRectCollision(coinHitbox, enemy)) {
                             hitTarget = true; // Trafiono wroga
                             this.lastCollisionTime = now;
                             const damageToDeal = this.orbitTarget.damage || 1;
                             const died = enemy.takeDamage(damageToDeal, 'orbiting_coin');
                             if (died) { enemy.dropLoot(game); }

                             if (Math.random() < MANGNETO_COIN_DESTROY_CHANCE) {
                                 this.markedForDeletion = true;
                                 spawnExplosion(this.centerX, this.centerY, game.particles);
                                 game.showFeedback("Zonk!", 'grey', 300);
                                 break; // Przerwij pętlę wrogów, bo moneta zniknęła
                             } else {
                                  game.showFeedback("BAM!", 'orange', 300);
                             }
                             // Jeśli moneta nie została zniszczona, może trafić kolejnego wroga?
                             // Obecnie `break` jest tylko przy zniszczeniu. Można dodać break tutaj,
                             // jeśli moneta ma trafiać tylko jednego wroga na klatkę.
                        }
                    }
                }
            } // Koniec sprawdzania cooldownu kolizji
        } else {
             super.update(deltaTime, game); // Stan spoczynku
        }
    }

    onCollect(player, game) {
        if (this.isOrbiting || this.isSnappingToOrbit) return false;
        if (this.markedForDeletion) return false;
        player.collectCoin(); this.markedForDeletion = true; return true;
    }

    draw(ctx) { /* ... jak poprzednio ... */ const pixelSize = BASE_PIXEL_SIZE; const { cx, cy } = this.getCenter(); const spriteWidthPixels = 7; const spriteHeightPixels = 5; const drawOffsetX = (spriteWidthPixels / 2) * pixelSize; const drawOffsetY = (spriteHeightPixels / 2) * pixelSize; const color1 = "gold"; const color2 = "goldenrod"; const highlight = "lightyellow"; const pixels = [ [2,0,color1],[3,0,color1],[4,0,color1],[5,0,color1],[1,1,color1],[2,1,color2],[3,1,highlight],[4,1,color2],[5,1,color1],[6,1,color1],[1,2,color1],[2,2,color2],[3,2,highlight],[4,2,color2],[5,2,color1],[6,2,color1],[1,3,color1],[2,3,color2],[3,3,highlight],[4,3,color2],[5,3,color1],[6,3,color1],[2,4,color1],[3,4,color1],[4,4,color1],[5,4,color1] ]; ctx.save(); pixels.forEach(px => { ctx.fillStyle = px[2]; ctx.fillRect(cx - drawOffsetX + px[0] * pixelSize, cy - drawOffsetY + px[1] * pixelSize, pixelSize, pixelSize); }); ctx.restore(); }
}

// --- Apteczka --- (bez zmian)
export class Medkit extends Pickup { /* ... jak poprzednio ... */ constructor(x,y){super(x,y,MEDKIT_BASE_WIDTH_PIXELS,MEDKIT_BASE_HEIGHT_PIXELS,'medkit');this.glowPhase=Math.random()*Math.PI*2;this.glowSpeed=0.05;this.baseGlow=5;this.pulseGlow=10;} update(dt,game){super.update(dt,game);this.glowPhase=(this.glowPhase+this.glowSpeed*(dt*60))%(Math.PI*2);} draw(ctx){const pS=BASE_PIXEL_SIZE;const dX=this.x;const dY=this.y;const c1="gold",c2="darkgoldenrod",c3="lightyellow",lC="yellowgreen";const p=[[3,0,lC],[4,0,lC],[4,1,lC],[2,1,c3],[3,1,c1],[5,1,c1],[1,2,c3],[2,2,c1],[3,2,c1],[4,2,c1],[5,2,c1],[6,2,c2],[1,3,c3],[2,3,c1],[3,3,c1],[4,3,c1],[5,3,c1],[6,3,c2],[1,4,c3],[2,4,c1],[3,4,c1],[4,4,c1],[5,4,c1],[6,4,c2],[1,5,c3],[2,5,c1],[3,5,c1],[4,5,c1],[5,5,c1],[6,5,c1],[7,5,c2],[2,6,c3],[3,6,c1],[4,6,c1],[5,6,c2],[2,7,c3],[3,7,c1],[4,7,c2],[3,8,c3],[4,8,c2],[3,9,c2]];const cG=this.baseGlow+Math.sin(this.glowPhase)*this.pulseGlow;ctx.save();ctx.shadowBlur=cG;ctx.shadowColor="rgba(255,255,150,0.7)";p.forEach(px=>{ctx.fillStyle=px[2];ctx.fillRect(dX+px[0]*pS,dY+px[1]*pS,pS,pS);});ctx.restore();} onCollect(player,game){if(this.markedForDeletion)return false;if(player.lives<player.maxLives){player.heal(1);this.markedForDeletion=true;game.showFeedback("ŻYCIE +1",'lime',1000);return true;}game.showFeedback("MAX ŻYCIA",'grey',800);return false;} }

// --- Perła --- (bez zmian)
export class Pearl extends Pickup { /* ... jak poprzednio ... */ constructor(x,y){super(x,y,PEARL_BASE_RADIUS_PIXELS*2,PEARL_BASE_RADIUS_PIXELS*2,'pearl');this.color="lightblue";this.glowPhase=Math.random()*Math.PI*2;this.glowSpeed=0.08;this.baseGlow=8;this.pulseGlow=15;} update(dt,game){super.update(dt,game);this.glowPhase=(this.glowPhase+this.glowSpeed*(dt*60))%(Math.PI*2);} draw(ctx){const cG=this.baseGlow+Math.sin(this.glowPhase)*this.pulseGlow;ctx.save();ctx.shadowBlur=cG;ctx.shadowColor="rgba(173,216,230,0.8)";ctx.beginPath();ctx.arc(this.centerX,this.centerY,this.radius,0,Math.PI*2);ctx.fillStyle=this.color;ctx.fill();ctx.beginPath();ctx.arc(this.centerX+this.radius*0.3,this.centerY-this.radius*0.3,this.radius*0.3,0,Math.PI*2);ctx.fillStyle="rgba(255,255,255,0.7)";ctx.fill();ctx.restore();} onCollect(player,game){if(this.markedForDeletion)return false;this.markedForDeletion=true;game.offerPearlUpgrade();return true;} }

// --- Czerwona Perła --- (bez zmian)
export class RedPearl extends Pickup { /* ... jak poprzednio ... */ constructor(x,y,angle){super(x,y,RED_PEARL_RADIUS_PIXELS*2,RED_PEARL_RADIUS_PIXELS*2,'red_pearl');this.color=RED_PEARL_COLOR;this.angle=angle;this.speed=RED_PEARL_SPEED;} update(dt,game){this.x+=Math.cos(this.angle)*this.speed*dt;this.y+=Math.sin(this.angle)*this.speed*dt;this.centerX=this.x+this.width/2;this.centerY=this.y+this.height/2;if(this.isOutOfBounds(game.width,game.height))this.markedForDeletion=true;} isOutOfBounds(cW,cH){return(this.centerX+this.radius<0||this.centerX-this.radius>cW||this.centerY+this.radius<0||this.centerY-this.radius>cH);} draw(ctx){ctx.save();ctx.beginPath();ctx.arc(this.centerX,this.centerY,this.radius,0,Math.PI*2);ctx.fillStyle=this.color;ctx.fill();ctx.beginPath();ctx.arc(this.centerX+this.radius*0.3,this.centerY-this.radius*0.3,this.radius*0.3,0,Math.PI*2);ctx.fillStyle="rgba(255,100,100,0.8)";ctx.fill();ctx.restore();} onCollect(player,game){if(this.markedForDeletion)return false;if(!player.isDashImmune&&!player.isBlockImmune&&!player.isHitImmune&&!player.isUpgradeImmune){const downgraded=game.upgradeSystem.removeRandomUpgrade(player,game);if(!downgraded){const tookDamage=player.takeDamage(1);if(tookDamage)game.showFeedback("AŁA! (Perła)",'red',800);}}this.markedForDeletion=true;return true;} }