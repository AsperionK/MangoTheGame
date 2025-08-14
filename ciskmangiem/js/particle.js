// Plik: js/particle.js

import {
    PARTICLE_LIFETIME,
    PARTICLE_COUNT,
    PARTICLE_SPEED,
    PARTICLE_DRAG
} from './constants.js'; // Importujemy potrzebne stałe
import { getRandomFloat } from './utils.js'; // Importujemy funkcję losującą

// Definicja klasy dla pojedynczej cząsteczki
export class Particle {
    constructor(x, y, vx, vy, size, color, life) {
        this.x = x;
        this.y = y;
        this.vx = vx; // Prędkość pozioma
        this.vy = vy; // Prędkość pionowa
        this.size = size;
        this.color = color;
        this.initialLife = life; // Początkowy czas życia w ms
        this.life = life;        // Aktualny czas życia w ms
        this.creationTime = Date.now(); // Czas stworzenia (opcjonalnie, jeśli `life` to max czas)
    }

    /**
     * Aktualizuje pozycję i stan cząsteczki.
     * @param {number} deltaTime - Czas od ostatniej klatki w sekundach.
     */
    update(deltaTime) {
        // Przesunięcie
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        // Spowolnienie (drag)
        this.vx *= PARTICLE_DRAG;
        this.vy *= PARTICLE_DRAG;

        // Zmniejszenie czasu życia
        this.life -= deltaTime * 1000; // deltaTime jest w sekundach
    }

    /**
     * Rysuje cząsteczkę na canvasie.
     * @param {CanvasRenderingContext2D} ctx - Kontekst rysowania canvasa.
     */
    draw(ctx) {
        // Oblicz przezroczystość na podstawie pozostałego życia
        const lifeRatio = Math.max(0, this.life / this.initialLife);
        ctx.save(); // Zapisz stan kontekstu (w tym globalAlpha)
        ctx.globalAlpha = lifeRatio;
        ctx.fillStyle = this.color;
        // Rysuj prostokąt (lub inny kształt) cząsteczki
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        ctx.restore(); // Przywróć poprzedni stan kontekstu (globalAlpha)
    }

    /**
     * Sprawdza, czy cząsteczka powinna zostać usunięta.
     * @returns {boolean} - True jeśli cząsteczka "umarła".
     */
    isDead() {
        return this.life <= 0;
    }
}

/**
 * Tworzy zestaw cząsteczek (eksplozję) w danym miejscu i dodaje je do podanej tablicy.
 * @param {number} x - Współrzędna X środka eksplozji.
 * @param {number} y - Współrzędna Y środka eksplozji.
 * @param {Array<Particle>} particlesArray - Tablica, do której zostaną dodane cząsteczki.
 */
export function spawnExplosion(x, y, particlesArray) {
    // Paleta kolorów dla eksplozji (można ją dostosować)
    const colors = ["#556B2F", "darkgreen", "brown", "#4F4F2F", "gold", "orange", "purple", "magenta", "#FF00FF", "#8A2BE2"];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const angle = getRandomFloat(0, Math.PI * 2); // Losowy kąt
        const speed = getRandomFloat(PARTICLE_SPEED / 2, PARTICLE_SPEED * 1.5); // Losowa prędkość
        const size = getRandomFloat(2, 5); // Losowy rozmiar
        const color = colors[Math.floor(Math.random() * colors.length)]; // Losowy kolor z palety

        const particle = new Particle(
            x,
            y,
            Math.cos(angle) * speed, // Prędkość X
            Math.sin(angle) * speed, // Prędkość Y
            size,
            color,
            PARTICLE_LIFETIME // Czas życia
        );
        particlesArray.push(particle);
    }
}