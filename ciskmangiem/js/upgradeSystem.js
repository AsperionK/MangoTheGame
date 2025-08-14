// Plik: js/upgradeSystem.js

import {
    // Stałe dla opisów umiejętności specjalnych
    LASER_ABILITY_COOLDOWN, BIG_MANGO_ABILITY_COOLDOWN,
    BIG_MANGO_DAMAGE_MULTIPLIER, MANGO_BLOCK_IMMUNITY_DURATION,
    MANGO_BLOCK_MAX_STAMINA, MANGNETO_ABILITY_COOLDOWN,
    // Stałe dla opisów/logiki zwykłych ulepszeń
    BASE_HEALTH, PLAYER_BASE_SPEED, SPEED_PENALTY_PER_EXTRA_LIFE,
    BASE_BULLET_SPEED, BULLET_SPEED_INCREASE, BASE_SHOOT_COOLDOWN,
    SHOOT_COOLDOWN_REDUCTION, MIN_SHOOT_COOLDOWN, DASH_DISTANCE_BASE,
    DASH_DISTANCE_BONUS_PER_LEVEL, PEARL_GAMBLE_CHANCE,
    // Stałe dla Magnetycznego Ciska - UPEWNIJ SIĘ, ŻE SĄ ZDEFINIOWANE W constants.js
    MAGNETIC_CISK_BASE_RANGE, MAGNETIC_CISK_RANGE_INCREASE_PER_LEVEL
} from './constants.js';
import { getRandomInt } from './utils.js';

// --- Definicje Ulepszeń ---

// Definicje Umiejętności Specjalnych (tylko opis, logikę ustawia Player)
export const specialAbilities = [
    { id: "special_laser", name: "Sok Mango (Laser)", effect: `Wystrzeliwuje ciągły promień obrażeń [PPM]. Cooldown: ${LASER_ABILITY_COOLDOWN / 1000}s.`, type: 'special' },
    { id: "special_big_mango", name: "Cisk Big Mangiem", effect: `Wystrzeliwuje ogromne mango [PPM] (Obrażenia: ${BIG_MANGO_DAMAGE_MULTIPLIER}x), które odpycha wrogów. Cooldown: ${BIG_MANGO_ABILITY_COOLDOWN / 1000}s.`, type: 'special' },
    { id: "special_mango_block", name: "Mango Block", effect: `Daje ${MANGO_BLOCK_IMMUNITY_DURATION}ms nietykalności [PPM]. Ma ${MANGO_BLOCK_MAX_STAMINA} ładunki (stamina).`, type: 'special' },
    { id: "special_mangneto", name: "Mangneto", effect: `Przyciąga wszystkie monety [PPM]. Przyciągane monety mogą zniszczyć wrogów (50% szans na zniszczenie monety). Cooldown: ${MANGNETO_ABILITY_COOLDOWN / 1000}s.`, type: 'special' }
];
export const specialAbilityIds = specialAbilities.map(sa => sa.id);

// Definicje Zwykłych Ulepszeń
// 'apply' modyfikuje gracza i zwraca nowy opis efektu (string)
// 'reverse' cofa efekt na graczu
// UWAGA: Usunięto `state.level = (state.level || 0) + 1;` ze WSZYSTKICH apply poniżej!
const possibleUpgrades = [
    {
        id: "damage", name: "Więcej Obrażeń", type: 'common',
        effect: "+1 do obrażeń", icon: { text: "DMG", color: "#FF6347" },
        initialState: { level: 0 }, // Poziom bazowy
        apply: (player, state) => {
            player.damage++; // Zwiększ obrażenia gracza
            return `Obrażenia: ${player.damage}`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.damage = Math.max(1, player.damage - 1); // Zmniejsz obrażenia gracza
        }
    },
    {
        id: "doubleShot", name: "Podwójny Strzał", type: 'common',
        effect: "Strzela dodatkowym pociskiem", icon: { text: "x2", color: "#FFD700" },
        initialState: { level: 0, count: 1 }, // Zaczynamy od 1 pocisku
        apply: (player, state) => {
            state.count = (state.count || 1) + 1; // Zwiększ liczbę pocisków TYLKO w stanie
            return `Strzela ${state.count} pociskami`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            state.count = Math.max(1, (state.count || 1) - 1); // Zmniejsz liczbę pocisków w stanie
        }
    },
    {
        id: "attackSpeed", name: "Szybszy Atak", type: 'common',
        effect: `Zmniejsza czas odnowienia strzału o ${SHOOT_COOLDOWN_REDUCTION}ms`, icon: { text: "AS", color: "#00FFFF" },
        initialState: { level: 0 },
        apply: (player, state) => {
            player.shootCooldown = Math.max(MIN_SHOOT_COOLDOWN, player.shootCooldown - SHOOT_COOLDOWN_REDUCTION);
            return `Cooldown ataku: ${player.shootCooldown.toFixed(0)}ms`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.shootCooldown = Math.min(BASE_SHOOT_COOLDOWN, player.shootCooldown + SHOOT_COOLDOWN_REDUCTION);
        }
    },
    {
        id: "speed", name: "Szybszy Ruch", type: 'common',
        effect: `+${(SPEED_PENALTY_PER_EXTRA_LIFE).toFixed(0)} do prędkości bazowej`, icon: { text: "SPD", color: "#32CD32" },
        initialState: { level: 0 },
        apply: (player, state) => {
            player.baseSpeed += SPEED_PENALTY_PER_EXTRA_LIFE;
            player.calculateEffectiveSpeed();
            return `Prędkość bazowa: ${player.baseSpeed.toFixed(0)}`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.baseSpeed -= SPEED_PENALTY_PER_EXTRA_LIFE;
            player.calculateEffectiveSpeed();
        }
    },
    {
        id: "health", name: "Więcej Życia", type: 'common',
        effect: "+1 Maksymalne Życie", icon: { text: "HP", color: "#FF69B4" },
        initialState: { level: 0 },
        apply: (player, state) => {
            player.maxLives++;
            player.heal(1);
            player.calculatePlayerScale();
            player.calculateEffectiveSpeed();
            return `Maks. życia: ${player.maxLives}`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.maxLives = Math.max(BASE_HEALTH, player.maxLives - 1);
            player.lives = Math.min(player.lives, player.maxLives);
            player.calculatePlayerScale();
            player.calculateEffectiveSpeed();
        }
    },
    {
        id: "piercing", name: "Przebijający Strzał", type: 'common',
        effect: "Pociski przebijają 1 wroga", icon: { text: "PRC", color: "#FFFFFF" },
        initialState: { level: 0, pierceCount: 1 }, // 1 = brak przebicia
        apply: (player, state) => {
            state.pierceCount = (state.pierceCount || 1) + 1; // Modyfikuj tylko stan
            return `Przebija ${state.pierceCount - 1} wrogów`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            state.pierceCount = Math.max(1, (state.pierceCount || 1) - 1); // Modyfikuj stan
        }
    },
    {
        id: "bulletSpeed", name: "Szybsze Pociski", type: 'common',
        effect: `+${BULLET_SPEED_INCREASE.toFixed(0)} do prędkości pocisków`, icon: { text: "BSP", color: "#FFA500" },
        initialState: { level: 0 },
        apply: (player, state) => {
            player.bulletSpeed += BULLET_SPEED_INCREASE;
            return `Prędkość pocisków: ${player.bulletSpeed.toFixed(0)}`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.bulletSpeed = Math.max(BASE_BULLET_SPEED, player.bulletSpeed - BULLET_SPEED_INCREASE);
        }
    },
    {
        id: "dash", name: "Zryw / Ulepsz Zryw", type: 'common',
        effect: "Odblokowuje Zryw (Spacja)", icon: { text: "DSH", color: "#87CEEB" },
        initialState: { level: 0 },
        apply: (player, state) => {
            player.dashLevel = state.level; // Ustaw poziom na graczu (już poprawny po inkrementacji w applyUpgrade)
            const dist = player.dashDistanceBase + Math.max(0, player.dashLevel - 1) * player.dashDistanceBonusPerLevel;
            if (!player.canDash) {
                player.canDash = true;
                return `Odblokowano Zryw! Dystans: ${dist.toFixed(0)}`;
            } else {
                return `Zryw Lvl ${player.dashLevel}! Dystans: ${dist.toFixed(0)}`;
            }
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.dashLevel = state.level; // Aktualizuj poziom na graczu
            if (player.dashLevel === 0) { player.canDash = false; }
        }
    },
    { // Magnetyczny Cisk
        id: "magneticCisk", name: "Magnetyczny Cisk", type: 'common',
        effect: `Pociski namierzają wrogów w zasięgu ${MAGNETIC_CISK_BASE_RANGE}px.`,
        icon: { text: "MAG", color: "#ADD8E6" },
        initialState: { level: 0 },
        apply: (player, state) => {
            player.magneticCiskLevel = state.level; // Ustaw poziom na graczu (już poprawny)
            const currentRange = MAGNETIC_CISK_BASE_RANGE + Math.max(0, state.level - 1) * MAGNETIC_CISK_RANGE_INCREASE_PER_LEVEL;
            return `Pociski namierzają wrogów w zasięgu ${currentRange.toFixed(0)}px.`;
        },
        reverse: (player, state) => {
            state.level = Math.max(0, (state.level || 0) - 1);
            player.magneticCiskLevel = state.level; // Aktualizacja poziomu na graczu
        }
    }
];

// Opcja Trybu Eksperta
export const expertModeOption = {
    id: "mode_expert", name: "Tryb Eksperta (Latarka)", type: 'expert',
    effect: "Znacząco ogranicza pole widzenia. Kliknij, aby przełączyć."
};

// --- Klasa Systemu Ulepszeń ---

export class UpgradeSystem {
    constructor() {
        this.allUpgrades = [...possibleUpgrades, ...specialAbilities, expertModeOption];
        this.currentPearlUpgrade = null;
    }

    getUpgradeDefinition(id) {
        return this.allUpgrades.find(upg => upg.id === id);
    }

    getSpecialAbilities() {
        return specialAbilities;
    }

    getCommonUpgrades() {
        return possibleUpgrades;
    }

    generateUpgradeChoices(player) {
        const available = [...possibleUpgrades];
        const choices = [];
        available.sort(() => Math.random() - 0.5);

        while (choices.length < 3 && available.length > 0) {
            const choice = available.pop();
            choices.push(choice);
        }
        while (choices.length < 3 && possibleUpgrades.length > 0) {
            const fallbackChoice = possibleUpgrades[getRandomInt(0, possibleUpgrades.length - 1)];
             if (!choices.some(c => c.id === fallbackChoice.id)) {
                choices.push(fallbackChoice);
            }
        }
        return choices;
    }

    /**
     * Stosuje efekt wybranego ulepszenia na graczu i aktualizuje jego listę ulepszeń.
     * Poziom jest zwiększany TUTAJ, a funkcja apply danego ulepszenia tylko modyfikuje gracza/stan.
     * @param {Player} player - Obiekt gracza.
     * @param {string} upgradeId - ID wybranego ulepszenia.
     */
    applyUpgrade(player, upgradeId) {
        const definition = this.getUpgradeDefinition(upgradeId);
        if (!definition || definition.type === 'special' || definition.type === 'expert') {
            console.warn(`Attempted to apply invalid or special/expert upgrade: ${upgradeId}`);
            return;
        }

        let existingUpgradeData = player.collectedUpgrades.find(upg => upg.id === upgradeId);
        let effectDesc = "";
        const baseLevel = definition.initialState ? definition.initialState.level : 0;

        if (existingUpgradeData) {
            // Ulepszenie już istnieje - zwiększ poziom w obiekcie stanu
            existingUpgradeData.level = (existingUpgradeData.level || baseLevel) + 1;
            if (definition.apply) {
                // Wywołaj apply - zmodyfikuje gracza i zwróci opis
                effectDesc = definition.apply(player, existingUpgradeData);
            } else {
                console.warn(`Upgrade ${upgradeId} has no apply function defined.`);
                effectDesc = definition.effect;
            }
            existingUpgradeData.effect = effectDesc; // Zaktualizuj opis
            console.log(`Applied upgrade: ${upgradeId}. New level: ${existingUpgradeData.level}`);
        } else {
            // Pierwsze zdobycie - stwórz nowy obiekt stanu
            let newUpgradeData = {
                id: definition.id,
                name: definition.name,
                level: baseLevel + 1, // Poziom startowy to base + 1
                icon: definition.icon,
                // Skopiuj stan początkowy, jeśli istnieje, ale nadpisz level
                ...(definition.initialState ? { ...definition.initialState } : {}),
                level: baseLevel + 1
            };

            if (definition.apply) {
                // Wywołaj apply - zmodyfikuje gracza i zwróci opis
                effectDesc = definition.apply(player, newUpgradeData);
            } else {
                console.warn(`Upgrade ${upgradeId} has no apply function defined.`);
                effectDesc = definition.effect;
            }
            newUpgradeData.effect = effectDesc; // Zapisz opis
            player.collectedUpgrades.push(newUpgradeData); // Dodaj do listy gracza
            console.log(`Applied new upgrade: ${upgradeId}. Level: ${newUpgradeData.level}`);
        }
         // console.log(`Collected upgrades:`, player.collectedUpgrades);
    }


    getUpgradeValue(player, upgradeId, propertyName, defaultValue) {
        const upgradeData = player.collectedUpgrades.find(upg => upg.id === upgradeId);
        if (upgradeData && typeof upgradeData[propertyName] !== 'undefined') {
            return upgradeData[propertyName];
        }
        return defaultValue;
    }

    offerPearlUpgrade() {
        const commonUpgrades = this.getCommonUpgrades();
        if (commonUpgrades.length === 0) return null;
        this.currentPearlUpgrade = commonUpgrades[getRandomInt(0, commonUpgrades.length - 1)];
        return this.currentPearlUpgrade;
    }

    resolvePearlChoice(player, didGamble, game) {
        if (!this.currentPearlUpgrade) return;
        const upgradeId = this.currentPearlUpgrade.id;

        if (didGamble) {
            const success = Math.random() <= PEARL_GAMBLE_CHANCE;
            if (success) {
                 game.showFeedback("SZAKA LAKA!", 'lime');
                 this.applyUpgrade(player, upgradeId);
                 this.applyUpgrade(player, upgradeId);
            } else {
                 game.showFeedback("ZASYSASZ GÓWIENKO", 'red');
                 this.removeRandomUpgrade(player, game); // Kara za przegraną
            }
        } else {
             game.showFeedback(`${this.currentPearlUpgrade.name}!`, 'lightblue');
             this.applyUpgrade(player, upgradeId);
        }
        this.currentPearlUpgrade = null;
    }

    /**
     * Usuwa lub osłabia losowe, zwykłe ulepszenie gracza.
     * UWAGA: Zakłada, że funkcje reverse modyfikują stan i gracza, a apply tylko gracza i zwraca opis.
     * @param {Player} player
     * @param {Game} game - Dla komunikatów.
     * @returns {boolean} - True, jeśli udało się usunąć/osłabić ulepszenie.
     */
    removeRandomUpgrade(player, game) {
        const removableUpgrades = player.collectedUpgrades.filter(upgData => {
            const def = this.getUpgradeDefinition(upgData.id);
            return def && def.type === 'common' && upgData.level > (def.initialState ? def.initialState.level : 0);
        });

        if (removableUpgrades.length === 0) {
            console.log("No removable upgrades found for Red Pearl.");
            game.showFeedback("Nic do osłabienia...", 'grey');
            return false;
        }

        const randomIndex = getRandomInt(0, removableUpgrades.length - 1);
        const upgradeToRemoveData = removableUpgrades[randomIndex];
        const definition = this.getUpgradeDefinition(upgradeToRemoveData.id);

        if (definition && definition.reverse) {
            console.log(`Reversing upgrade: ${definition.name} (Level ${upgradeToRemoveData.level})`);

            // Zastosuj efekt odwrotny - modyfikuje gracza ORAZ stan (state.level--)
            definition.reverse(player, upgradeToRemoveData);

            game.showFeedback(`OSŁABIONO: ${definition.name}!`, 'orange');

            const baseLevel = definition.initialState ? definition.initialState.level : 0;
            if (upgradeToRemoveData.level <= baseLevel) {
                console.log(`Upgrade ${definition.name} reached base level (${baseLevel}), removing.`);
                player.collectedUpgrades = player.collectedUpgrades.filter(upg => upg.id !== upgradeToRemoveData.id);
            } else {
                // Zaktualizuj opis efektu, jeśli ulepszenie nadal istnieje
                 if (definition.apply) {
                     // Wywołaj apply, aby uzyskać nowy opis DLA OBECNEGO STANU
                     // Ważne: apply nie powinno już modyfikować poziomu w stanie!
                    upgradeToRemoveData.effect = definition.apply(player, upgradeToRemoveData);
                     console.log(`Upgrade ${definition.name} weakened to level ${upgradeToRemoveData.level}. New effect: ${upgradeToRemoveData.effect}`);
                 } else {
                    // Jeśli nie ma apply, użyj bazowego opisu (co może być nieprecyzyjne)
                    upgradeToRemoveData.effect = definition.effect;
                 }
            }
            return true;
        } else {
            console.warn(`Cannot reverse upgrade ${upgradeToRemoveData.id}. No reverse function defined or definition missing.`);
            return false;
        }
    }
}