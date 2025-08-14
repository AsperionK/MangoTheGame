// Plik: js/constants.js

// --- PODSTAWOWE USTAWIENIA GRY ---
export const BASE_PIXEL_SIZE = 3;
export const FEEDBACK_MESSAGE_DURATION = 1500;
export const MAX_ENEMIES = 75;
export const GAME_STATES = {
    START_UPGRADE: 'start_upgrade', PLAYING: 'playing', BOSS_FIGHT: 'bossFight',
    UPGRADE: 'upgrade', PAUSED: 'paused', GAME_OVER: 'gameOver'
};
// ---> NOWOŚĆ: Stała dla leaderboardu <---
export const LEADERBOARD_MAX_ENTRIES = 10; // Ile wyników pokazywać

// --- GRACZ ---
export const BASE_HEALTH = 3;
export const SPEED_PENALTY_PER_EXTRA_LIFE = (0.5 * 60) * 1.5; // Nie używane? Może baseSpeed increase?
export const SCALE_INCREASE_PER_EXTRA_LIFE = 0.1;
export const MIN_PLAYER_SPEED = (0.5 * 60) * 1.5;
export const PLAYER_BASE_WIDTH_PIXELS = 10;
export const PLAYER_BASE_HEIGHT_PIXELS = 12;
export const PLAYER_BASE_SPEED = (2 * 60) * 1.5;
export const HIT_IMMUNITY_DURATION = 1000;
export const UPGRADE_IMMUNITY_DURATION = 2000;

// --- POCISKI GRACZA ---
export const BASE_BULLET_SPEED = (6 * 60) * 1.5;
export const BULLET_SPEED_INCREASE = (2 * 60) * 1.5;
export const BASE_SHOOT_COOLDOWN = 280;
export const SHOOT_COOLDOWN_REDUCTION = 40;
export const MIN_SHOOT_COOLDOWN = 80;
export const BULLET_BASE_WIDTH_PIXELS = 4;
export const BULLET_BASE_HEIGHT_PIXELS = 5;
export const BULLET_BASE_RADIUS_PIXELS = 3; // Nie używane?

// --- ZRYW (DASH) ---
export const DASH_COOLDOWN = 1500 / 1.5;
export const DASH_DURATION = 150 / 1.5;
export const DASH_IMMUNITY_DURATION = 250 / 1.5;
export const DASH_DISTANCE_BASE = 80;
export const DASH_DISTANCE_BONUS_PER_LEVEL = 40;

// --- WROGOWIE (PODSTAWOWI) ---
export const ENEMY_BASE_SPEED = (1 * 60) * 1.5;
export const ENEMY_SCORE_SPEED_FACTOR = 1.0 * 1.5;
export const ENEMY_BASE_WIDTH_PIXELS = 10;
export const ENEMY_BASE_HEIGHT_PIXELS = 12;
export const ENEMY_BASE_RADIUS_PIXELS = 8; // Nie używane?
export const ENEMY_BASE_HEALTH_MIN = 1;
export const ENEMY_BASE_HEALTH_RANDOM = 3;
export const ENEMY_HEALTH_SCORE_FACTOR = 50;

// --- SPAWNOWANIE ---
export const ENEMY_SPAWN_BASE_CHANCE = 0.008 * 1.5;
export const ENEMY_SPAWN_SCORE_FACTOR = 5000 / 1.5;

// --- MANGIZARD ---
export const MANGIZARD_BASE_HP = 5;
export const MANGIZARD_SPEED_FACTOR = 0.8;
export const MANGIZARD_SAFE_DISTANCE = 250;
export const MANGIZARD_SHOOT_COOLDOWN = 2500 / 1.5;
export const MANGIZARD_PROJECTILE_SPEED = (4 * 60) * 1.5;
export const MANGIZARD_PROJECTILE_SIZE_PIXELS = 4;
export const MANGIZARD_SPAWN_CHANCE = 0.15;
export const MANGIZARD_SCORE_THRESHOLD = 0; // Od jakiego wyniku mogą się pojawiać
export const MANGIZARD_INITIAL_REFLECTIONS = 5;
export const MANGIZARD_REFLECTED_BULLET_DAMAGE = 1;
export const MANGIZARD_AURA_RADIUS = 180;
export const MANGIZARD_AURA_HEAL_RATE = 1.5; // HP per second
export const MANGIZARD_AURA_MAX_HP_MULTIPLIER = 10; // Jak bardzo wzmacnia max HP sojuszników

// --- GRUBY MANGO (FAT MANGO) ---
export const FAT_MANGO_COUNT = 2; // Ile ma być na ekranie
export const FAT_MANGO_BASE_HP = 10;
export const FAT_MANGO_SPEED_FACTOR = 1.05;
export const FAT_MANGO_SCALE_FACTOR = 2.5;
export const FAT_MANGO_EAT_RADIUS_MULTIPLIER = 1.0; // Mnożnik promienia jedzenia (bazuje na jego szerokości)
export const FAT_MANGO_PLAYER_TELEPORT_DISTANCE = 300; // Jak daleko teleportuje gracza
export const FAT_MANGO_PROJECTILE_SPEED = (3 * 60) * 1.5;
export const FAT_MANGO_PROJECTILE_SIZE_PIXELS = 5;
export const FAT_MANGO_COINS_TO_SHOOT = 10; // Ile monet musi zjeść, by strzelić

// --- PRZEDMIOTY (PICKUPS) ---
export const MEDKIT_DROP_CHANCE = 0.05; // 5% szansy
export const PEARL_DROP_CHANCE = 0.01; // 1% szansy (moneta jest domyślna, jeśli nie wypadnie nic innego)
export const COIN_BASE_RADIUS_PIXELS = 5; // Rozmiar monety
export const MEDKIT_BASE_WIDTH_PIXELS = 8;
export const MEDKIT_BASE_HEIGHT_PIXELS = 10;
export const PEARL_BASE_RADIUS_PIXELS = 6;
export const RED_PEARL_SPEED = (5 * 60) * 1.5; // Prędkość Czerwonej Perły (wystrzeliwanej przez Fat Mango)
export const RED_PEARL_RADIUS_PIXELS = 6;
export const RED_PEARL_COLOR = "red";

// --- BOSS (Oryginalny) ---
export const BOSS_SPAWN_INTERVAL = 5; // Co ile poziomów (upgrade'ów) pojawia się boss
export const BOSS_BASE_HP = 500;
export const BOSS_HP_MULTIPLIER = 2; // Mnożnik HP bossa co poziom
export const BOSS_SCALE_FACTOR = 4;
export const ENEMY_HP_SCALING_AFTER_BOSS = 1.5; // Jak bardzo skaluje się HP wrogów po pokonaniu bossa
export const BOSS_ATTACK_COOLDOWN = 4000 / 1.5; // Czas między atakami
export const BOSS_BASE_SPEED = (0.5 * 60) * 1.5;
export const BOSS_LEVEL_SPEED_INCREASE = (0.1 * 60) * 1.5; // Wzrost prędkości bossa co poziom
export const BOSS_DAMAGE_FACTOR = 1 / 3; // Jaką część MAX HP gracza zadaje boss jednym trafieniem
// Szarża
export const BOSS_CHARGE_TELEGRAPH = 1000 / 1.5; // Czas sygnalizowania szarży
export const BOSS_CHARGE_SPEED_MULTIPLIER = 30; // Mnożnik prędkości podczas szarży
// Błyskawice
export const BOSS_LIGHTNING_TELEGRAPH = 500 / 1.5; // Czas sygnalizowania ataku błyskawicami
export const BOSS_LIGHTNING_COUNT = 10; // Liczba błyskawic w serii
export const BOSS_LIGHTNING_DELAY = 800; // Czas między kolejnymi błyskawicami w serii
export const BOSS_LIGHTNING_WARNING_DURATION = 500; // Jak długo widoczne jest ostrzeżenie
export const BOSS_LIGHTNING_RADIUS_FACTOR = 1.5; // Mnożnik promienia błyskawicy (bazuje na rozmiarze gracza)
// Tarcze i Klony
export const BOSS_SHIELD_ORBIT_DURATION = (40000 / 1.5) / 2; // Czas trwania fazy z tarczami
export const BOSS_SHIELD_COUNT = 5; // Liczba tarcz
export const BOSS_SHIELD_WIDTH = 25;
export const BOSS_SHIELD_HEIGHT = 40;
export const BOSS_SHIELD_ORBIT_MIN_DIST = 60; // Minimalna odległość orbitowania tarcz
export const BOSS_SHIELD_BASE_ROT_SPEED = 0.5 * 1.5; // Podstawowa prędkość rotacji tarcz
export const BOSS_SHIELD_MAX_ROT_SPEED = 3.0 * 1.5; // Maksymalna prędkość rotacji tarcz
export const BOSS_CLONE_COUNT = 10; // Liczba klonów
export const BOSS_CLONE_SPEED = PLAYER_BASE_SPEED * 1.8; // Bazowa prędkość klonów
export const BOSS_CLONE_SCALE_FACTOR = 1.5; // Skala klonów
export const BOSS_CLONE_DAMAGE = 1; // Obrażenia od klona
export const CLONE_GRAVITY_STRENGTH = 220; // Siła przyciągania klonów do gracza
export const MAX_CLONE_SPEED_FACTOR = 1.5; // Mnożnik maksymalnej prędkości klonów

// --- CZĄSTECZKI (PARTICLES) ---
export const PARTICLE_LIFETIME = 500; // ms
export const PARTICLE_COUNT = 15; // Ile cząsteczek na eksplozję
export const PARTICLE_SPEED = 150; // Bazowa prędkość cząsteczek
export const PARTICLE_DRAG = 0.95; // Spowolnienie cząsteczek (0.0 - 1.0)

// --- UMIEJĘTNOŚCI SPECJALNE ---
// Laser
export const LASER_ABILITY_COOLDOWN = 20000; // ms
export const LASER_CHARGE_TIME = 1000; // ms
export const LASER_DURATION = 4000; // ms
export const LASER_BASE_DAMAGE_PER_SECOND = 5;
export const LASER_TICK_RATE = 100; // ms (co ile zadaje obrażenia)
export const LASER_WIDTH = 4; // px (szerokość wizualna)
// Big Mango
export const BIG_MANGO_ABILITY_COOLDOWN = 10000; // ms
export const BIG_MANGO_SPEED = (4 * 60) * 1.5;
export const BIG_MANGO_DAMAGE_MULTIPLIER = 4; // Mnożnik obrażeń gracza
export const BIG_MANGO_WIDTH_PIXELS = 16;
export const BIG_MANGO_HEIGHT_PIXELS = 18;
export const BIG_MANGO_EXPLOSION_RADIUS = 50; // px, promień obrażeń obszarowych
export const BIG_MANGO_EXPLOSION_DAMAGE_FACTOR = 0.5; // Mnożnik obrażeń obszarowych
export const BIG_MANGO_KNOCKBACK_STRENGTH = 200; // Siła odepchnięcia wrogów
// Mango Block
export const MANGO_BLOCK_IMMUNITY_DURATION = 670; // ms nietykalności po użyciu
export const MANGO_BLOCK_MAX_STAMINA = 3; // Liczba ładunków
export const MANGO_BLOCK_CHARGE_REGEN_TIME_PER_CHARGE = 10000 / MANGO_BLOCK_MAX_STAMINA; // ms na odnowienie 1 ładunku
export const MANGO_BLOCK_FULL_COOLDOWN = 20000; // ms, cooldown po zużyciu wszystkich ładunków
// Mangneto
export const MANGNETO_ABILITY_COOLDOWN = 15000; // ms
export const COIN_PULL_SPEED = (8 * 60) * 1.5; // Prędkość przyciągania monet (nieużywane?)
export const MANGNETO_COIN_DESTROY_CHANCE = 0.5; // Szansa na zniszczenie monety przy trafieniu wroga
export const COIN_ORBIT_RADIUS_BASE = 50; // Podstawowy promień orbity monet
export const COIN_ORBIT_RADIUS_RANDOM_FACTOR = 25; // Dodatkowy losowy promień orbity
export const COIN_ORBIT_SPEED = 2.5; // Prędkość kątowa orbitowania (radiany/s)
export const COIN_ORBIT_SNAP_SPEED = 400; // Prędkość dolotu monety na orbitę

// --- SYSTEM ULEPSZEŃ ---
export const NEXT_UPGRADE_SCORE_INCREMENT = 10; // Co ile punktów pojawia się ulepszenie
export const PEARL_GAMBLE_CHANCE = 0.45; // Szansa na podwójne ulepszenie z Perły
export const UPGRADE_CARD_WIDTH = 40; // px, wymiary kart ulepszeń na HUD
export const UPGRADE_CARD_HEIGHT = 50;
export const UPGRADE_CARD_PADDING = 5;
export const UPGRADE_CARD_Y_OFFSET = 20;

// --- AUDIO ---
export const AUDIO_FOLDER_PATH = 'assets/audio/'; // Ścieżka do folderu z dźwiękami
export const SHOOT_SOUND_PATH = AUDIO_FOLDER_PATH + 'shoot.mp3';
export const ENEMY_DEATH_SOUND_PATH = AUDIO_FOLDER_PATH + 'enemy_die.mp3';
export const BACKGROUND_MUSIC_PATH = AUDIO_FOLDER_PATH + 'background.mp3';
export const DEFAULT_MUSIC_VOLUME = 0.3; // 0.0 to 1.0
export const DEFAULT_SFX_VOLUME = 0.5;   // 0.0 to 1.0

// --- MANGODZILLA ---
// Faza 1 Ataki
export const MANGODZILLA_LASER_CHARGE_TIME = 1500; // ms
export const MANGODZILLA_LASER_DURATION = 5000; // ms
export const MANGODZILLA_LASER_DAMAGE = 1.5; // Nie używane bezpośrednio? Obrażenia liczone per tick
export const MANGODZILLA_MANGO_THROW_COUNT = 5; // Ile dużych mango rzuca
export const MANGODZILLA_MANGO_THROW_COOLDOWN = 2200; // ms (nie używane?)
export const MANGODZILLA_ATTACK_CHOICE_COOLDOWN = 4500; // ms
export const MANGODZILLA_LASER_SWEEP_SPEED = Math.PI / 12; // Radiany / sekundę
export const MANGODZILLA_LASER_SWEEP_MAX_ANGLE = Math.PI / 6; // Radiany (30 stopni)

// Faza 2 (Ćwiartki)
export const MANGODZILLA_PHASE2_DELAY = 4000; // ms opóźnienia aktywacji ćwiartek
export const MANGODZILLA_QUARTER_HP_FRACTION = 0.125; // Jaka część HP bossa na ćwiartkę (1/8)
export const QUARTER_LASER_GRID_SIZE = 8; // Ile laserów strzela ćwiartka naraz
export const QUARTER_LASER_COOLDOWN = 2500; // ms
export const QUARTER_LASER_DAMAGE = 1; // Obrażenia lasera ćwiartki
export const QUARTER_LASER_SPEED = (4 * 60) * 1.5;
export const QUARTER_LASER_WIDTH = 3; // px (szerokość wizualna)
export const QUARTER_MOVE_SPEED = (0.5 * 60) * 1.5; // Prędkość ruchu ćwiartek

// Kolory Mangodzilli
export const MG_COLOR_DARK_PURPLE = "#4B0082";
export const MG_COLOR_MID_PURPLE = "#8A2BE2";
export const MG_COLOR_LIGHT_PURPLE = "#9370DB";
export const MG_COLOR_RED_EYE = "#FF0000";
export const MG_COLOR_YELLOW_GLOW = "#FFFF00";
export const MG_COLOR_LEAF = "#556B2F";
export const MG_COLOR_BLACK = "#222222";

// --- Magnetyczny Cisk ---
export const MAGNETIC_CISK_BASE_RANGE = 150; // px, zasięg wykrywania wrogów
export const MAGNETIC_CISK_RANGE_INCREASE_PER_LEVEL = 50; // px
export const MAGNETIC_CISK_TURN_SPEED = Math.PI * 2; // Radiany na sekundę (360 stopni/s)

export const PLAYER_NICKNAME_KEY = 'ciskMangiemPlayerName_v1';