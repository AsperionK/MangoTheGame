// Plik: js/utils.js

/**
 * Sprawdza kolizję między odcinkiem (linia) a prostokątem.
 * Używane np. do sprawdzania kolizji lasera z obiektami.
 * @param {number} x1 - Współrzędna X początku linii
 * @param {number} y1 - Współrzędna Y początku linii
 * @param {number} x2 - Współrzędna X końca linii
 * @param {number} y2 - Współrzędna Y końca linii
 * @param {number} rx - Współrzędna X lewego górnego rogu prostokąta
 * @param {number} ry - Współrzędna Y lewego górnego rogu prostokąta
 * @param {number} rw - Szerokość prostokąta
 * @param {number} rh - Wysokość prostokąta
 * @returns {boolean} - True jeśli jest kolizja, false w przeciwnym razie
 */
export function checkLineRectCollision(x1, y1, x2, y2, rx, ry, rw, rh) {
    // Sprawdzenie, czy prostokąt otaczający linię w ogóle nachodzi na prostokąt docelowy
    const lineMinX = Math.min(x1, x2);
    const lineMaxX = Math.max(x1, x2);
    const lineMinY = Math.min(y1, y2);
    const lineMaxY = Math.max(y1, y2);

    if (lineMaxX < rx || lineMinX > rx + rw || lineMaxY < ry || lineMinY > ry + rh) {
        return false; // Brak nachodzenia prostokątów otaczających
    }

    // Funkcja wewnętrzna sprawdzająca przecięcie dwóch odcinków
    function linesIntersect(p0_x, p0_y, p1_x, p1_y, p2_x, p2_y, p3_x, p3_y) {
        const s1_x = p1_x - p0_x;
        const s1_y = p1_y - p0_y;
        const s2_x = p3_x - p2_x;
        const s2_y = p3_y - p2_y;

        const denominator = (-s2_x * s1_y + s1_x * s2_y);

        // Unikaj dzielenia przez zero; jeśli są równoległe
        if (denominator === 0) {
             return false;
        }

        const s = (-s1_y * (p0_x - p2_x) + s1_x * (p0_y - p2_y)) / denominator;
        const t = ( s2_x * (p0_y - p2_y) - s2_y * (p0_x - p2_x)) / denominator;

        return s >= 0 && s <= 1 && t >= 0 && t <= 1; // Czy punkt przecięcia leży na obu odcinkach?
    }

    // Sprawdź przecięcie linii z każdym z czterech boków prostokąta
    if (linesIntersect(x1, y1, x2, y2, rx, ry, rx + rw, ry)) return true;         // Górny bok
    if (linesIntersect(x1, y1, x2, y2, rx + rw, ry, rx + rw, ry + rh)) return true; // Prawy bok
    if (linesIntersect(x1, y1, x2, y2, rx + rw, ry + rh, rx, ry + rh)) return true; // Dolny bok
    if (linesIntersect(x1, y1, x2, y2, rx, ry + rh, rx, ry)) return true;         // Lewy bok

    // Dodatkowo: Sprawdź, czy któryś z końców linii znajduje się wewnątrz prostokąta
    // (na wypadek gdyby linia była w całości wewnątrz prostokąta)
    if (x1 >= rx && x1 <= rx + rw && y1 >= ry && y1 <= ry + rh) return true;
    // Nie musimy sprawdzać x2, y2, bo jeśli linia jest wewnątrz, to któryś z testów przecięcia
    // boków powinien to wykryć, chyba że linia jest punktem wewnątrz - ten warunek to łapie.

    return false; // Brak kolizji
}

/**
 * Oblicza obrażenia zadawane przez Bossa na podstawie maksymalnego zdrowia gracza.
 * @param {number} playerMaxLives - Maksymalna liczba żyć gracza
 * @param {number} bossDamageFactor - Mnożnik obrażeń bossa (np. 1/3)
 * @returns {number} - Zaokrąglona w górę liczba obrażeń
 */
export function calculateBossDamage(playerMaxLives, bossDamageFactor) {
    return Math.ceil(playerMaxLives * bossDamageFactor);
}

/**
 * Zwraca losową liczbę zmiennoprzecinkową między min (włącznie) a max (wyłącznie).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function getRandomFloat(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Zwraca losową liczbę całkowitą między min (włącznie) a max (włącznie).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function getRandomInt(min, max) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Zwraca kąt w radianach od punktu (x1, y1) do punktu (x2, y2).
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {number} Kąt w radianach
 */
export function getAngle(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
}

/**
 * Sprawdza, czy dwa prostokąty (obiekty z x, y, width, height) kolidują ze sobą.
 * @param {object} rect1 - Pierwszy prostokąt { x, y, width, height }
 * @param {object} rect2 - Drugi prostokąt { x, y, width, height }
 * @returns {boolean} - True jeśli jest kolizja, false w przeciwnym razie
 */
export function checkRectCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y
    );
}

/**
 * Sprawdza kolizję między okręgiem a prostokątem.
 * @param {object} circle - Okrąg { x, y, radius }
 * @param {object} rect - Prostokąt { x, y, width, height }
 * @returns {boolean} - True jeśli jest kolizja, false w przeciwnym razie
 */
export function checkCircleRectCollision(circle, rect) {
    // Znajdź najbliższy punkt na prostokącie do środka okręgu
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

    // Oblicz odległość między środkiem okręgu a tym najbliższym punktem
    const distX = circle.x - closestX;
    const distY = circle.y - closestY;

    // Jeśli odległość jest mniejsza niż promień okręgu, doszło do kolizji
    const distanceSquared = (distX * distX) + (distY * distY);
    return distanceSquared < (circle.radius * circle.radius);
}

/**
 * Sprawdza kolizję między dwoma okręgami.
 * @param {object} circle1 - Okrąg { x, y, radius }
 * @param {object} circle2 - Okrąg { x, y, radius }
 * @returns {boolean} - True jeśli jest kolizja, false w przeciwnym razie
 */
 export function checkCircleCollision(circle1, circle2) {
    const dx = circle1.x - circle2.x;
    const dy = circle1.y - circle2.y;
    const distanceSquared = dx * dx + dy * dy;
    const radiusSum = circle1.radius + circle2.radius;
    return distanceSquared < radiusSum * radiusSum;
}