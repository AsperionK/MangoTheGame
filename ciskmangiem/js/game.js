// Plik: js/game.js

// --- Importy ---
import { Player } from './player.js';
import { InputHandler } from './inputHandler.js';
import { UI } from './ui.js';
import { UpgradeSystem, specialAbilityIds, specialAbilities } from './upgradeSystem.js'; // Usunięto expertModeOption
import { Boss } from './boss.js';
import { Mangodzilla } from './bosses/mangodzilla.js';
import { MangodzillaQuarter } from './bosses/mangodzillaQuarter.js';
import { Particle, spawnExplosion } from './particle.js';
import { MangoEnemy } from './enemies/mangoEnemy.js';
import { Mangizard } from './enemies/mangizard.js';
import { FatMango } from './enemies/fatMango.js';
import { PlayerBullet } from './playerBullet.js';
import { MangizardProjectile, FatMangoProjectile, QuarterLaser } from './enemyBullet.js';
import { Pickup, Coin, Medkit, Pearl, RedPearl } from './pickup.js';
import { BigMango } from './bigMango.js';
import { BossClone } from './bossClone.js';
import { BigMangoBoss } from './bosses/bigMangoBoss.js';
import * as C from './constants.js';
import * as Utils from './utils.js';

// --- Stany Gry i Bossów ---
const BossStates = { ENTERING: 'entering', IDLE: 'idle', ATTACK_COOLDOWN: 'attack_cooldown', CHARGE_TELEGRAPH: 'charge_telegraph', CHARGE_MOVE: 'charge_move', LIGHTNING_TELEGRAPH: 'lightning_telegraph', LIGHTNING_STRIKE: 'lightning_strike', SHIELDING: 'shielding' };
const MangodzillaStates = { ENTERING: 'entering', IDLE: 'idle', ATTACK_COOLDOWN: 'attack_cooldown', LASER_CHARGE: 'laser_charge', LASER_FIRE: 'laser_fire', MANGO_THROW: 'mango_throw', TRANSITIONING: 'transitioning' };

// --- Dostęp do Firestore ---
const firestoreDB = typeof db !== 'undefined' ? db : null;

export class Game {
    constructor(canvasId) {
        // ... (inicjalizacja canvas, ctx, inputHandler, ui, upgradeSystem) ...
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) throw new Error(`Canvas element with id "${canvasId}" not found.`);
        this.ctx = this.canvas.getContext('2d');
        this.width = window.innerWidth; this.height = window.innerHeight;
        this.canvas.width = this.width; this.canvas.height = this.height;

        this.inputHandler = new InputHandler(this.canvas, this);
        this.ui = new UI(this.canvas, this.ctx, this);
        this.upgradeSystem = new UpgradeSystem();

        const playerStartX = this.width / 4; const playerStartY = this.height / 2;
        this.player = new Player(playerStartX, playerStartY, this.width, this.height, this);

        // Inicjalizacja tablic i stanu gry
        this.enemies = []; this.mangizards = []; this.fatMangoes = [];
        this.bullets = []; this.enemyProjectiles = []; this.pickups = [];
        this.particles = []; this.bigMangoes = []; this.bossClones = [];
        this.warningCircles = [];
        this.boss = null;
        this.bossQuarters = [];

        this.gameState = C.GAME_STATES.START_UPGRADE; this.lastTimestamp = 0;
        this.animationFrameId = null; this.isPostBossUpgrade = false;
        this.bossLevel = 0; this.nextBossLevelTrigger = C.BOSS_SPAWN_INTERVAL;
        this.enemyStatMultiplier = 1.0; this.nextUpgradeScore = C.NEXT_UPGRADE_SCORE_INCREMENT;
        this.feedbackMessage = null;

        // --- ZMIANA: Nickname i Leaderboard ---
        this.currentPlayerName = "Gracz"; // Domyślny nick, zostanie nadpisany z localStorage
        this.leaderboardData = [];
        this.leaderboardState = 'idle';

        // Audio
        // ... (inicjalizacja audio bez zmian) ...
        this.audioContext = null; this.shootSoundBuffer = null; this.enemyDeathSoundBuffer = null;
        this.backgroundMusicBuffer = null; this.backgroundMusicSourceNode = null; this.musicGainNode = null;
        this.sfxGainNode = null; this.audioInitialized = false; this.loadedAudioData = {};
        this.musicVolume = C.DEFAULT_MUSIC_VOLUME; this.sfxVolume = C.DEFAULT_SFX_VOLUME;
        this.loadAudioData('shoot', C.SHOOT_SOUND_PATH); this.loadAudioData('enemyDeath', C.ENEMY_DEATH_SOUND_PATH); this.loadAudioData('backgroundMusic', C.BACKGROUND_MUSIC_PATH);


        if (!firestoreDB) {
           console.error("Firestore (db) nie jest dostępne! Leaderboard nie będzie działać.");
           this.leaderboardState = 'error';
        }

        this.resetGame(); // resetGame teraz też wczyta nick
        this.interactionListener = () => this.initAudioOnInteraction();
        window.addEventListener('click', this.interactionListener, { once: true }); window.addEventListener('keydown', this.interactionListener, { once: true });
        this.gameOverClickListener = () => { if (this.gameState === C.GAME_STATES.GAME_OVER) { this.canvas.removeEventListener('click', this.gameOverClickListener); this.canvas.onclick = null; this.resetGame(); } };
        this.isGameOverListenerAttached = false;
    }

    // --- Metody Audio (bez zmian) ---
    initAudioOnInteraction() { /* ... implementacja bez zmian ... */ window.removeEventListener('click',this.interactionListener);window.removeEventListener('keydown',this.interactionListener);if(!this.audioInitialized&&!this.audioContext){try{this.audioContext=new(window.AudioContext||window.webkitAudioContext)();this.musicGainNode=this.audioContext.createGain();this.sfxGainNode=this.audioContext.createGain();this.musicGainNode.gain.setValueAtTime(this.musicVolume,this.audioContext.currentTime);this.sfxGainNode.gain.setValueAtTime(this.sfxVolume,this.audioContext.currentTime);this.musicGainNode.connect(this.audioContext.destination);this.sfxGainNode.connect(this.audioContext.destination);this.audioInitialized=true;console.log("AudioContext initialized.");Object.keys(this.loadedAudioData).forEach(key=>{if(this.loadedAudioData[key])this.decodeAudio(key,this.loadedAudioData[key]);});this.loadedAudioData={};if(this.backgroundMusicBuffer&&!this.backgroundMusicSourceNode)this.playBackgroundMusic(this.backgroundMusicBuffer);}catch(e){console.error("Web Audio API not supported.",e);}}}
    async loadAudioData(key, path) { /* ... implementacja bez zmian ... */ try{const r=await fetch(path);if(!r.ok)throw new Error(`HTTP ${r.status} for ${path}`);this.loadedAudioData[key]=await r.arrayBuffer();console.log(`Audio data fetched: ${key}`);if(this.audioContext){this.decodeAudio(key,this.loadedAudioData[key]);delete this.loadedAudioData[key];}}catch(e){console.error(`Could not load: ${path}`,e);this.loadedAudioData[key]=null;} }
    decodeAudio(key, arrayBuffer) { /* ... implementacja bez zmian ... */ if(!this.audioContext||!arrayBuffer)return;this.audioContext.decodeAudioData(arrayBuffer.slice(0),(b)=>{switch(key){case 'shoot':this.shootSoundBuffer=b;break;case 'enemyDeath':this.enemyDeathSoundBuffer=b;break;case 'backgroundMusic':this.backgroundMusicBuffer=b;if(this.audioInitialized&&!this.backgroundMusicSourceNode)this.playBackgroundMusic(b);break;}console.log(`Audio decoded: ${key}`);},(e)=>console.error(`Decode fail ${key}`,e));}
    playSound(buffer) { /* ... implementacja bez zmian ... */ if(!this.audioContext||!buffer||!this.sfxGainNode){this.initAudioOnInteraction();if(!this.audioContext||!buffer||!this.sfxGainNode)return;}try{const s=this.audioContext.createBufferSource();s.buffer=buffer;s.connect(this.sfxGainNode);s.start(0);}catch(e){console.error("Play fail:",e);}}
    playBackgroundMusic(buffer) { /* ... implementacja bez zmian ... */ if(!this.audioContext||!buffer||!this.musicGainNode){this.initAudioOnInteraction();if(!this.audioContext||!buffer||!this.musicGainNode)return;}this.stopBackgroundMusic();try{this.backgroundMusicSourceNode=this.audioContext.createBufferSource();this.backgroundMusicSourceNode.buffer=buffer;this.backgroundMusicSourceNode.loop=true;this.backgroundMusicSourceNode.connect(this.musicGainNode);this.backgroundMusicSourceNode.start(0);console.log("BG music started.");}catch(e){console.error("Play BG fail:",e);this.backgroundMusicSourceNode=null;}}
    stopBackgroundMusic() { /* ... implementacja bez zmian ... */ if(this.backgroundMusicSourceNode){try{this.backgroundMusicSourceNode.stop();}catch(e){}this.backgroundMusicSourceNode=null;console.log("BG music stopped.");}}
    playEnemyDeathSound() { /* ... implementacja bez zmian ... */ if(this.enemyDeathSoundBuffer)this.playSound(this.enemyDeathSoundBuffer);}
    setMusicVolume(value) { /* ... implementacja bez zmian ... */ const volume=parseFloat(value);if(isNaN(volume)||volume<0||volume>1)return;this.musicVolume=volume;if(this.musicGainNode&&this.audioContext){this.musicGainNode.gain.linearRampToValueAtTime(this.musicVolume,this.audioContext.currentTime+0.05);}console.log(`Music volume: ${this.musicVolume}`);}
    setSfxVolume(value) { /* ... implementacja bez zmian ... */ const volume=parseFloat(value);if(isNaN(volume)||volume<0||volume>1)return;this.sfxVolume=volume;if(this.sfxGainNode&&this.audioContext){this.sfxGainNode.gain.linearRampToValueAtTime(this.sfxVolume,this.audioContext.currentTime+0.05);}console.log(`SFX volume: ${this.sfxVolume}`);}

    // --- Metody Gry ---

    // ZMODYFIKOWANA: Wczytuje nick z localStorage
    resetGame() {
        this.stopBackgroundMusic();
        this.player.reset(); this.player.x = this.width / 4; this.player.y = this.height / 2;
        // Reset tablic
        this.enemies = []; this.mangizards = []; this.fatMangoes = []; this.bullets = [];
        this.enemyProjectiles = []; this.pickups = []; this.particles = [];
        this.bigMangoes = []; this.bossClones = []; this.warningCircles = []; this.boss = null;
        this.bossQuarters = [];
        // Reset statystyk
        this.bossLevel = 0; this.nextBossLevelTrigger = C.BOSS_SPAWN_INTERVAL;
        this.enemyStatMultiplier = 1.0; this.nextUpgradeScore = C.NEXT_UPGRADE_SCORE_INCREMENT;
        this.isPostBossUpgrade = false; this.feedbackMessage = null;
        this.ui.hideUpgradeModal(); this.ui.hidePauseMenu();

        // ---> ZMIANA: Wczytaj nick i resetuj stan leaderboardu <---
        try {
            const storedName = localStorage.getItem(C.PLAYER_NICKNAME_KEY);
            this.currentPlayerName = storedName || "Gracz"; // Użyj zapisanego lub domyślnego
            console.log(`Loaded player name: ${this.currentPlayerName}`);
        } catch (e) {
             console.error("Error loading player name from localStorage", e);
             this.currentPlayerName = "Gracz";
        }
        this.leaderboardData = [];
        this.leaderboardState = firestoreDB ? 'idle' : 'error';

        this.gameState = C.GAME_STATES.START_UPGRADE; this.isGameOverListenerAttached = false; this.canvas.onclick = null;
        if (!this.audioInitialized) { window.addEventListener('click', this.interactionListener, { once: true }); window.addEventListener('keydown', this.interactionListener, { once: true }); }
        else if (this.backgroundMusicBuffer && !this.backgroundMusicSourceNode) this.playBackgroundMusic(this.backgroundMusicBuffer);

        // Ładowanie audio
        Object.keys(this.loadedAudioData).forEach(key=>{if(this.loadedAudioData[key]===null)this.loadAudioData(key, this.getAudioPathConstant(key));});
        if(!this.shootSoundBuffer&&this.loadedAudioData['shoot'])this.decodeAudio('shoot',this.loadedAudioData['shoot']);
        if(!this.enemyDeathSoundBuffer&&this.loadedAudioData['enemyDeath'])this.decodeAudio('enemyDeath',this.loadedAudioData['enemyDeath']);
        if(!this.backgroundMusicBuffer&&this.loadedAudioData['backgroundMusic'])this.decodeAudio('backgroundMusic',this.loadedAudioData['backgroundMusic']);

        this.displayStartModal(); // Pokaż *nowy* modal startowy
        if (this.animationFrameId !== null) cancelAnimationFrame(this.animationFrameId);
        this.lastTimestamp = performance.now(); const loop = (timestamp) => { this.gameLoop(timestamp); }; this.animationFrameId = requestAnimationFrame(loop);
    }

    getAudioPathConstant(key) { /* ... implementacja bez zmian ... */ switch(key){case 'shoot':return C.SHOOT_SOUND_PATH;case 'enemyDeath':return C.ENEMY_DEATH_SOUND_PATH;case 'backgroundMusic':return C.BACKGROUND_MUSIC_PATH;default:return null;} }
    gameLoop(timestamp) { /* ... implementacja bez zmian ... */ if(this.animationFrameId)cancelAnimationFrame(this.animationFrameId);this.animationFrameId=requestAnimationFrame((ts)=>this.gameLoop(ts));const deltaTime=(timestamp-this.lastTimestamp)/1000||(1/60);const finalDeltaTime=Math.min(deltaTime,1/15);this.lastTimestamp=timestamp;this.ctx.clearRect(0,0,this.width,this.height);switch(this.gameState){case C.GAME_STATES.GAME_OVER:this.draw();this.ui.drawGameOverScreen(this.player.score);if(this.inputHandler.isKeyDown('r')){console.log("Naciśnięto R - Restart gry!");this.resetGame();}return;case C.GAME_STATES.PAUSED:this.draw();return;case C.GAME_STATES.START_UPGRADE:case C.GAME_STATES.UPGRADE:this.updateParticles(finalDeltaTime);this.draw();return;case C.GAME_STATES.PLAYING:case C.GAME_STATES.BOSS_FIGHT:this.update(finalDeltaTime);this.draw();break;}if(this.player.lives<=0&&this.gameState!==C.GAME_STATES.GAME_OVER){this.setGameOver();}}
    update(deltaTime) { /* ... implementacja bez zmian ... */ this.player.update(deltaTime,this.inputHandler,this);this.updateParticles(deltaTime);this.bullets.forEach(bullet=>bullet.update(deltaTime,this));this.enemyProjectiles.forEach(proj=>proj.update(deltaTime,this));this.pickups.forEach(pickup=>pickup.update(deltaTime,this));this.bigMangoes.forEach(mango=>mango.update(deltaTime,this));if(this.gameState===C.GAME_STATES.PLAYING){this.enemies.forEach(e=>e.update(deltaTime,this.player,this));this.mangizards.forEach(mz=>mz.update(deltaTime,this.player,this));this.fatMangoes.forEach(fm=>fm.update(deltaTime,this.player,this));this.handleEnemySpawning();this.manageFatMangoes();this.applyMangizardAura(deltaTime);if(this.player.score>=this.nextBossLevelTrigger*C.NEXT_UPGRADE_SCORE_INCREMENT&&!this.boss&&this.bossQuarters.length===0){this.startBossFight();return;}}else if(this.gameState===C.GAME_STATES.BOSS_FIGHT){if(this.boss&&!this.boss.markedForDeletion){this.boss.update(deltaTime,this.player,this);if(this.boss instanceof Boss){this.updateBossClones(deltaTime);}}else if(this.bossQuarters.length>0){this.bossQuarters.forEach(q=>q.update(deltaTime,this.player,this));}if(this.boss instanceof Boss){this.updateLightningStrikes(deltaTime);}}this.handleCollisions(deltaTime);this.cleanupObjects();}
    updateParticles(deltaTime) { /* ... implementacja bez zmian ... */ for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];if(p){p.update(deltaTime);if(p.isDead())p.markedForDeletion=true;}else this.particles.splice(i,1);}}
    updateBossClones(deltaTime) { /* ... implementacja bez zmian ... */ this.bossClones.forEach(clone=>clone.update(deltaTime,this.player,this));}
    togglePause() { /* ... implementacja bez zmian ... */ if(this.gameState===C.GAME_STATES.PLAYING||this.gameState===C.GAME_STATES.BOSS_FIGHT){this.gameState=C.GAME_STATES.PAUSED;this.ui.showPauseMenu(this.musicVolume,this.sfxVolume);if(this.animationFrameId)cancelAnimationFrame(this.animationFrameId);this.animationFrameId=null;}else if(this.gameState===C.GAME_STATES.PAUSED){this.gameState=this.boss?C.GAME_STATES.BOSS_FIGHT:C.GAME_STATES.PLAYING;this.ui.hidePauseMenu();this.lastTimestamp=performance.now();if(this.animationFrameId===null){const loop=(timestamp)=>{this.gameLoop(timestamp);};this.animationFrameId=requestAnimationFrame(loop);}}}

    setGameOver() { /* ... implementacja z poprzedniej odpowiedzi (wysyła wynik, pobiera leaderboard) ... */ if(this.gameState!==C.GAME_STATES.GAME_OVER){this.stopBackgroundMusic();const finalScore=this.player.score;console.log(`Game Over! Final score: ${finalScore}, Player name: ${this.currentPlayerName}`);this.gameState=C.GAME_STATES.GAME_OVER;this.canvas.onclick=null;this.submitScoreToFirebase(finalScore);this.fetchLeaderboardScoresFromFirebase();}}

    // ZMODYFIKOWANA: Wysyła zapisany nick
    async submitScoreToFirebase(score) {
        if (!firestoreDB) {
             console.error("Firestore nie jest dostępne, nie można zapisać wyniku.");
             this.showFeedback("Błąd zapisu wyniku (brak DB)", 'red', 2000);
             return;
        }
        if (score <= 0) return;

        // ---> ZMIANA: Użyj zapisanego nicku <---
        const finalName = this.currentPlayerName || "Gracz"; // Użyj zapisanego lub domyślnego

        console.log(`Wysyłanie wyniku do Firestore: Name=${finalName}, Score=${score}`);

        const scoreData = {
            name: finalName,
            score: score,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            const docRef = await firestoreDB.collection('scores').add(scoreData);
            console.log("Wynik pomyślnie zapisany w Firestore z ID: ", docRef.id);
        } catch (error) {
            console.error("Błąd zapisu wyniku do Firestore: ", error);
            this.showFeedback(`Błąd zapisu wyniku!`, 'red', 2000);
        }
    }

    async fetchLeaderboardScoresFromFirebase() { /* ... implementacja bez zmian ... */ if(!firestoreDB){console.error("Firestore nie jest dostępne, nie można pobrać wyników.");this.leaderboardState='error';return;}this.leaderboardState='loading';this.leaderboardData=[];try{const scoresRef=firestoreDB.collection('scores');const q=scoresRef.orderBy('score','desc').limit(C.LEADERBOARD_MAX_ENTRIES);const querySnapshot=await q.get();const scores=[];querySnapshot.forEach((doc)=>{scores.push(doc.data());});this.leaderboardData=scores;this.leaderboardState='loaded';console.log("Leaderboard loaded from Firestore:",this.leaderboardData);}catch(error){console.error("Błąd pobierania leaderboardu z Firestore: ",error);this.leaderboardState='error';}}

    // NOWA METODA: Zapis nicku gracza
    savePlayerName(name) {
        // Przytnij, upewnij się, że nie jest pusty, ustaw domyślny jak trzeba
        const finalName = (name || "").trim().substring(0, 50) || "Gracz";
        this.currentPlayerName = finalName; // Zapisz w obiekcie gry
        try {
            // Zapisz też w localStorage dla persistence między restartami 'R'
            localStorage.setItem(C.PLAYER_NICKNAME_KEY, finalName);
            console.log(`Player name saved: ${finalName}`);
        } catch (e) {
            console.error("Error saving player name to localStorage", e);
            // Nie jest to krytyczne, gra może działać dalej z nickiem w pamięci
        }
    }

    // --- Reszta metod ---
    draw() { /* ... implementacja bez zmian ... */ if(this.player.isExpertModeActive){this.ui.setupFieldOfViewClip(this.player,this.inputHandler.getMousePosition());}this.particles.forEach(p=>p.draw(this.ctx));this.pickups.forEach(p=>p.draw(this.ctx));this.enemies.forEach(e=>e.draw(this.ctx));this.mangizards.forEach(mz=>mz.draw(this.ctx));this.fatMangoes.forEach(fm=>fm.draw(this.ctx));this.enemyProjectiles.forEach(p=>p.draw(this.ctx));this.bullets.forEach(b=>b.draw(this.ctx));this.bigMangoes.forEach(bm=>bm.draw(this.ctx));if(this.boss){this.boss.draw(this.ctx);if(this.boss instanceof Boss){this.bossClones.forEach(clone=>clone.draw(this.ctx));}if(this.boss instanceof Boss){this.ui.drawLightningWarnings(this.warningCircles);}}else if(this.bossQuarters.length>0){this.bossQuarters.forEach(q=>q.draw(this.ctx));}this.player.draw(this.ctx);if(this.player.isExpertModeActive){this.ctx.restore();this.ctx.save();this.ctx.fillStyle='rgba(0,0,0,0.85)';this.ctx.fillRect(0,0,this.width,this.height);this.ctx.restore();}this.ui.drawScore(this.player.score,this.nextUpgradeScore,this.gameState,this.bossLevel,this.nextBossLevelTrigger);this.ui.drawPlayerInfo(this.player);this.ui.drawOwnedUpgrades(this.player);this.ui.drawFeedbackMessage(this.feedbackMessage);}
    checkScoreForUpgrade() { /* ... implementacja bez zmian ... */ if (this.gameState === C.GAME_STATES.PLAYING && this.player.score >= this.nextUpgradeScore) this.startUpgradePhase(); }
    startUpgradePhase() { /* ... implementacja bez zmian ... */ if(this.gameState!==C.GAME_STATES.PLAYING&&this.gameState!==C.GAME_STATES.BOSS_FIGHT)return;this.gameState=C.GAME_STATES.UPGRADE;const choicesRaw=this.upgradeSystem.generateUpgradeChoices(this.player);const choicesForUI=choicesRaw.map(choiceDef=>{const existing=this.player.collectedUpgrades.find(upg=>upg.id===choiceDef.id);const currentEffect=existing?(existing.effect||choiceDef.effect):choiceDef.effect;return{...choiceDef,currentEffect:currentEffect};});this.ui.displayUpgradeModal(this.isPostBossUpgrade?"Nagroda za Bossa!":"Wybierz Ulepszenie!",choicesForUI,(upgradeId)=>this.resolveUpgradeChoice(upgradeId));} // Usunięto argumenty expert mode
    resolveUpgradeChoice(upgradeId) { /* ... implementacja bez zmian ... */ this.upgradeSystem.applyUpgrade(this.player, upgradeId); if (!this.isPostBossUpgrade) this.nextUpgradeScore += C.NEXT_UPGRADE_SCORE_INCREMENT; this.endUpgradePhase(); }

    // ZMODYFIKOWANA: Wywołuje nowy modal startowy w UI
    displayStartModal() {
        // Przygotuj tylko wybór umiejętności specjalnych
        const startChoicesRaw = [...this.upgradeSystem.getSpecialAbilities()];
        const choicesForUI = startChoicesRaw.map(choiceDef => ({ ...choiceDef, currentEffect: choiceDef.effect }));

        // Wywołaj nową funkcję w UI, przekazując aktualny nick i callback
        this.ui.displayStartModal( // Zmieniona nazwa funkcji w UI
            "Wpisz Nick i Wybierz Umiejętność",
            choicesForUI,
            this.currentPlayerName, // Przekaż aktualny/wczytany nick
            // Callback, który zostanie wywołany przez UI po kliknięciu umiejętności
            (abilityId, enteredName) => {
                // Wywołaj zmodyfikowaną funkcję kończącą fazę startową
                this.endUpgradePhase(true, abilityId, enteredName);
            }
        );
    }

    // USUNIĘTA: resolveStartChoice (logika przeniesiona do callbacku w displayStartModal)
    // USUNIĘTA: askForPlayerName (nie używamy już prompt)
    // USUNIĘTA: toggleExpertMode (nie ma już tej opcji)

    // ZMODYFIKOWANA: Przyjmuje nick i umiejętność, zapisuje nick
    endUpgradePhase(isStartPhase = false, chosenAbilityId = null, chosenName = null) {
        if (isStartPhase) {
            // Ustaw wybraną umiejętność specjalną
            if (chosenAbilityId) {
                this.player.setSpecialAbility(chosenAbilityId);
            }
            // ---> ZMIANA: Zapisz nick podany w modalu <---
            if (chosenName) {
                this.savePlayerName(chosenName);
            } else {
                // Na wszelki wypadek, jeśli nick nie został przekazany, zapisz domyślny
                 this.savePlayerName(this.currentPlayerName); // Użyj tego co jest lub domyślnego
            }
            this.gameState = C.GAME_STATES.PLAYING; // Rozpocznij grę
        } else {
             // Logika dla zwykłej fazy upgrade (po zdobyciu punktów / pokonaniu bossa)
             if (this.isPostBossUpgrade) this.isPostBossUpgrade = false;
             this.gameState = this.boss ? C.GAME_STATES.BOSS_FIGHT : C.GAME_STATES.PLAYING;
        }

        // Wspólna logika dla obu typów końca fazy
        this.player.isUpgradeImmune = true;
        this.player.upgradeImmunityEndTime = Date.now() + this.player.upgradeImmunityDuration;
        this.lastTimestamp = performance.now();
        this.ui.hideUpgradeModal(); // Ukryj modal
        if (this.audioInitialized && this.backgroundMusicBuffer && !this.backgroundMusicSourceNode) {
             this.playBackgroundMusic(this.backgroundMusicBuffer); // Włącz muzykę
        }
    }

    // --- Pozostałe metody bez istotnych zmian ---
    forceStartBossFight(bossTypeLevel) { /* ... implementacja bez zmian ... */ console.log(`WYMUSZONO WALKE Z BOSSEM - Poziom (Typ): ${bossTypeLevel}`);this.boss=null;this.bossQuarters=[];this.bossLevel=bossTypeLevel;if(this.bossLevel%2===0){console.log("Wymuszono spawn Starego Bossa");this.boss=new Boss(this.bossLevel,this.width,this.height,this.player,this);}else{console.log("Wymuszono spawn Mangodzilli");this.boss=new Mangodzilla(this.bossLevel,this.width,this.height,this.player,this);}this.enemies=[];this.mangizards=[];this.fatMangoes=[];this.bullets=[];this.enemyProjectiles=[];this.bigMangoes=[];this.bossClones=[];this.warningCircles=[];this.pickups=this.pickups.filter(p=>p instanceof Coin&&p.isOrbiting);this.isPostBossUpgrade=false;this.feedbackMessage=null;this.ui.hideUpgradeModal();this.ui.hidePauseMenu();this.gameState=C.GAME_STATES.BOSS_FIGHT;this.lastTimestamp=performance.now();if(this.animationFrameId===null){const loop=(timestamp)=>{this.gameLoop(timestamp);};this.animationFrameId=requestAnimationFrame(loop);}this.showFeedback(`TEST START: ${this.boss instanceof Boss?'Oryginalny Boss':'Mangodzilla'}!`,'yellow',3000);}
    startBossFight() { /* ... implementacja bez zmian ... */ if(this.gameState!==C.GAME_STATES.PLAYING)return;console.log(`Starting Boss Fight - Level ${this.bossLevel}`);this.gameState=C.GAME_STATES.BOSS_FIGHT;this.boss=null;this.bossQuarters=[];if(this.bossLevel%2===0){console.log("Spawning Original Boss");this.boss=new Boss(this.bossLevel,this.width,this.height,this.player,this);}else{console.log("Spawning Mangodzilla");this.boss=new Mangodzilla(this.bossLevel,this.width,this.height,this.player,this);}this.enemies=[];this.mangizards=[];this.fatMangoes=[];this.bullets=[];this.enemyProjectiles=[];this.bigMangoes=[];this.bossClones=[];this.warningCircles=[];this.pickups=this.pickups.filter(p=>p instanceof Coin&&p.isOrbiting);this.showFeedback(`BOSS LEVEL ${this.bossLevel+1}! ${this.boss instanceof Boss?'(Stary Znajomy)':'(MANGODZILLA!)'}`,'red',3000);this.lastTimestamp=performance.now();}
    startMangodzillaPhase2(deadBoss) { /* ... implementacja bez zmian ... */ if(!deadBoss||this.bossQuarters.length>0)return;console.log("Mangodzilla Phase 2 START!");this.boss=null;const quarterHp=Math.ceil(deadBoss.maxHp*C.MANGODZILLA_QUARTER_HP_FRACTION);const center=deadBoss.getCenter();const offset=deadBoss.width/3;const positions=[{x:center.cx-offset,y:center.cy-offset},{x:center.cx+offset,y:center.cy-offset},{x:center.cx-offset,y:center.cy+offset},{x:center.cx+offset,y:center.cy+offset}];positions.forEach((pos,index)=>{try{this.bossQuarters.push(new MangodzillaQuarter(pos.x,pos.y,quarterHp,this,C.MANGODZILLA_PHASE2_DELAY,index));}catch(e){console.error("Error creating MangodzillaQuarter - make sure the class is defined and imported!",e);this.showFeedback("BŁĄD FAZY 2!",'red',3000);this.endBossFight(true);return;}});this.showFeedback("Mangodzilla się rozpada!",'purple',3000);}
    checkAllQuartersDefeated() { /* ... implementacja bez zmian ... */ if(!this.boss&&this.bossQuarters.length>0){const allDefeated=this.bossQuarters.every(q=>q.markedForDeletion);if(allDefeated){console.log("All Mangodzilla quarters defeated!");this.endBossFight();}}}
    endBossFight(forceEnd = false) { /* ... implementacja bez zmian ... */ if(!forceEnd&&(this.boss||this.bossQuarters.some(q=>!q.markedForDeletion))){console.warn("endBossFight called prematurely.");return;}console.log("Ending boss fight sequence.");spawnExplosion(this.player.x,this.player.y,this.particles);this.boss=null;this.bossQuarters=[];this.bossLevel++;this.enemyStatMultiplier*=C.ENEMY_HP_SCALING_AFTER_BOSS;this.nextBossLevelTrigger+=C.BOSS_SPAWN_INTERVAL;this.clearBossClones();this.clearWarningCircles();this.enemyProjectiles=[];this.isPostBossUpgrade=true;this.startUpgradePhase();this.showFeedback(`BOSS POKONANY! (Poziom ${this.bossLevel})`,'lime',3000);}
    addBullet(bullet) { /* ... implementacja bez zmian ... */ this.bullets.push(bullet);}
    addEnemyProjectile(projectile) { /* ... implementacja bez zmian ... */ this.enemyProjectiles.push(projectile);}
    addPickup(pickupData) { /* ... implementacja bez zmian ... */ let p=null;if(pickupData instanceof Pickup)p=pickupData;else if(typeof pickupData==='object'&&pickupData.type){switch(pickupData.type){case 'coin':p=new Coin(pickupData.x,pickupData.y);break;case 'medkit':p=new Medkit(pickupData.x,pickupData.y);break;case 'pearl':p=new Pearl(pickupData.x,pickupData.y);break;case 'red_pearl':p=new RedPearl(pickupData.x,pickupData.y,pickupData.angle);break;}}else console.error("Invalid data:",pickupData);if(p)this.pickups.push(p);}
    addParticle(particle) { /* ... implementacja bez zmian ... */ this.particles.push(particle);}
    addBigMango(mango) { /* ... implementacja bez zmian ... */ console.log(">>> Metoda Game.addBigMango wywołana z: ",mango);if(mango instanceof BigMango||mango instanceof BigMangoBoss){this.bigMangoes.push(mango);console.log(">>> Mango dodane do tablicy this.bigMangoes <<<",this.bigMangoes);}else{console.error("!!! Próbowano dodać niepoprawny obiekt jako BigMango/BigMangoBoss: ",mango);}}
    addWarningCircle(circleData) { /* ... implementacja bez zmian ... */ this.warningCircles.push(circleData);}
    clearWarningCircles() { /* ... implementacja bez zmian ... */ this.warningCircles=[];}
    addBossClone(clone) { /* ... implementacja bez zmian ... */ this.bossClones.push(clone);}
    clearBossClones() { /* ... implementacja bez zmian ... */ this.bossClones=[];}
    spawnBossClones(count, spawnCenter) { /* ... implementacja bez zmian ... */ this.clearBossClones();const cS=8*C.BASE_PIXEL_SIZE*C.BOSS_CLONE_SCALE_FACTOR;const sR=this.boss?this.boss.width*0.7:100;for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2;const sX=spawnCenter.cx+Math.cos(a)*sR-cS/2;const sY=spawnCenter.cy+Math.sin(a)*sR-cS/2;const mA=Math.random()*Math.PI*2;const iVx=Math.cos(mA)*C.BOSS_CLONE_SPEED;const iVy=Math.sin(mA)*C.BOSS_CLONE_SPEED;this.addBossClone(new BossClone(sX,sY,iVx,iVy));}}
    cleanupArray(arr) { /* ... implementacja bez zmian ... */ for(let i=arr.length-1;i>=0;i--)if(arr[i]&&arr[i].markedForDeletion)arr.splice(i,1);}
    cleanupObjects() { /* ... implementacja bez zmian ... */ this.cleanupArray(this.enemies);this.cleanupArray(this.mangizards);this.cleanupArray(this.fatMangoes);this.cleanupArray(this.bullets);this.cleanupArray(this.enemyProjectiles);this.cleanupArray(this.pickups);this.cleanupArray(this.particles);this.cleanupArray(this.bigMangoes);this.cleanupArray(this.bossClones);this.cleanupArray(this.bossQuarters);}
    handleEnemySpawning() { /* ... implementacja bez zmian ... */ if(this.gameState!==C.GAME_STATES.PLAYING)return;const cEC=this.enemies.length+this.mangizards.length+this.fatMangoes.length;if(cEC>=C.MAX_ENEMIES)return;const sC=C.ENEMY_SPAWN_BASE_CHANCE+(this.player.score/C.ENEMY_SPAWN_SCORE_FACTOR);if(Math.random()<sC)this.spawnEnemy();}
    spawnEnemy() { /* ... implementacja bez zmian ... */ const edge=Math.floor(Math.random()*4);let x,y;const buffer=50;switch(edge){case 0:x=Math.random()*this.width;y=-buffer;break;case 1:x=this.width+buffer;y=Math.random()*this.height;break;case 2:x=Math.random()*this.width;y=this.height+buffer;break;default:x=-buffer;y=Math.random()*this.height;break;}const canSpawnMangizard=this.player.score>=C.MANGIZARD_SCORE_THRESHOLD&&Math.random()<C.MANGIZARD_SPAWN_CHANCE&&this.mangizards.length<this.bossLevel;if(canSpawnMangizard){this.mangizards.push(new Mangizard(x,y,this.enemyStatMultiplier,C.ENEMY_BASE_SPEED));}else{const baseHp=Utils.getRandomInt(C.ENEMY_BASE_HEALTH_MIN,C.ENEMY_BASE_HEALTH_MIN+C.ENEMY_BASE_HEALTH_RANDOM-1);const scaledHp=Math.ceil((baseHp+Math.floor(this.player.score/C.ENEMY_HEALTH_SCORE_FACTOR))*this.enemyStatMultiplier);const scaledSpeed=C.ENEMY_BASE_SPEED+(this.player.score/100)*C.ENEMY_SCORE_SPEED_FACTOR;this.enemies.push(new MangoEnemy(x,y,scaledHp,scaledSpeed));}}
    manageFatMangoes() { /* ... implementacja bez zmian ... */ if(this.gameState!==C.GAME_STATES.PLAYING)return;while(this.fatMangoes.length<C.FAT_MANGO_COUNT)this.spawnFatMango();}
    spawnFatMango() { /* ... implementacja bez zmian ... */ const edge=Math.floor(Math.random()*4);let x,y;const buffer=100;switch(edge){case 0:x=Math.random()*this.width;y=-buffer;break;case 1:x=this.width+buffer;y=Math.random()*this.height;break;case 2:x=Math.random()*this.width;y=this.height+buffer;break;default:x=-buffer;y=Math.random()*this.height;break;}this.fatMangoes.push(new FatMango(x,y,this.enemyStatMultiplier,C.ENEMY_BASE_SPEED));}
    applyMangizardAura(deltaTime) { /* ... implementacja bez zmian ... */ const allTargets=[...this.enemies,...this.fatMangoes];if(this.mangizards.length===0){allTargets.forEach(e=>{if(e&&e.isBuffedByMangizard){e.isBuffedByMangizard=false;e.maxHealth=e.originalMaxHealth;e.health=Math.min(e.health,e.maxHealth);}});return;}allTargets.forEach(t=>t.needsBuffCheck=false);this.mangizards.forEach(mz=>{const mc=mz.getCenter();const arSq=mz.auraRadius*mz.auraRadius;allTargets.forEach(t=>{if(t&&t!==mz&&!t.markedForDeletion){const tc=t.getCenter();const dx=mc.cx-tc.cx;const dy=mc.cy-tc.cy;const dSq=dx*dx+dy*dy;if(dSq<arSq){t.needsBuffCheck=true;t.health=Math.min(t.maxHealth,t.health+C.MANGIZARD_AURA_HEAL_RATE*deltaTime);}}});});allTargets.forEach(t=>{if(t){if(t.needsBuffCheck){if(!t.isBuffedByMangizard){t.isBuffedByMangizard=true;t.maxHealth=t.originalMaxHealth*C.MANGIZARD_AURA_MAX_HP_MULTIPLIER;}}else{if(t.isBuffedByMangizard){t.isBuffedByMangizard=false;t.maxHealth=t.originalMaxHealth;}}t.health=Math.min(t.health,t.maxHealth);t.needsBuffCheck=false;}});}
    handleCollisions(deltaTime) { /* ... implementacja bez zmian ... */ const allEnemies=[...this.enemies,...this.mangizards,...this.fatMangoes];this.bullets.forEach(bullet=>{if(bullet.markedForDeletion||bullet.isReflected)return;if(this.boss&&!this.boss.markedForDeletion&&!this.boss.isImmune&&Utils.checkRectCollision(bullet,this.boss)){const bossPhaseEnded=this.boss.takeDamage(bullet.damage);bullet.markedForDeletion=true;if(bossPhaseEnded&&!(this.boss instanceof Mangodzilla)){this.boss=null;this.endBossFight();}return;}if(this.boss instanceof Boss&&this.boss.shields.length>0){for(const shield of this.boss.shields){if(Utils.checkRectCollision(bullet,shield)){bullet.markedForDeletion=true;return;}}}if(this.bossQuarters.length>0){for(const quarter of this.bossQuarters){if(quarter.markedForDeletion)continue;if(Utils.checkRectCollision(bullet,quarter)){const quarterDied=quarter.takeDamage(bullet.damage);bullet.markedForDeletion=true;return;}}}for(const enemy of allEnemies){if(enemy.markedForDeletion||bullet.hitEnemies.has(enemy.id))continue;if(Utils.checkRectCollision(bullet,enemy)){const died=enemy.takeDamage(bullet.damage,'bullet',bullet,this);if(died)enemy.dropLoot(this);if(!bullet.isReflected)bullet.registerHit(enemy.id);if(bullet.markedForDeletion)break;}}});this.bigMangoes.forEach(mango=>{if(mango instanceof BigMangoBoss&&!mango.markedForDeletion){if(Utils.checkRectCollision(mango,this.player)){if(!this.player.isImmune()){const tookDamage=this.player.takeDamage(mango.damage);if(tookDamage){this.showFeedback("AŁA! (Mango!)",'orange',500);mango.markedForDeletion=true;}}}}});this.bullets.forEach(bullet=>{if(bullet.markedForDeletion||!bullet.isReflected)return;if(Utils.checkRectCollision(bullet,this.player)){console.log(`Kolizja odbitego pocisku z graczem. Gracz odporny? ${this.player.isImmune()}`);if(!this.player.isImmune()){const tookDamage=this.player.takeDamage(bullet.damage);if(tookDamage){bullet.markedForDeletion=true;this.showFeedback("AŁA! (Odbity)",'magenta',500);}}}});this.enemyProjectiles.forEach(proj=>{if(proj.markedForDeletion)return;if(Utils.checkRectCollision(proj,this.player)){console.log(`Kolizja pocisku wroga ${proj.id} z graczem. Gracz odporny? ${this.player.isImmune()}`);if(!this.player.isImmune()){const tookDamage=this.player.takeDamage(proj.damage);if(tookDamage){proj.markedForDeletion=true;this.showFeedback("AŁA!",'red',500);}}}});if(this.boss instanceof Mangodzilla&&this.boss.state===MangodzillaStates.LASER_FIRE){console.log(`Laser Mangodzilli aktywny. Gracz odporny? ${this.player.isImmune()}`);if(!this.player.isImmune()){const bossCenter=this.boss.getCenter();const laserEndX=bossCenter.cx+Math.cos(this.boss.laserTargetAngle)*Math.max(this.width,this.height)*1.5;const laserEndY=bossCenter.cy+Math.sin(this.boss.laserTargetAngle)*Math.max(this.width,this.height)*1.5;console.log(`Sprawdzanie kolizji lasera z graczem [${this.player.x.toFixed(0)}, ${this.player.y.toFixed(0)}]`);if(Utils.checkLineRectCollision(bossCenter.cx,bossCenter.cy,laserEndX,laserEndY,this.player.x,this.player.y,this.player.width,this.player.height)){console.log("WYKRYTO kolizję lasera z graczem!");const laserDamage=Utils.calculateBossDamage(this.player.maxLives,C.BOSS_DAMAGE_FACTOR);const tookDamage=this.player.takeDamage(laserDamage);if(tookDamage){this.showFeedback("Laser!",'red',500);this.player.hitImmunityEndTime=Date.now()+200;this.player.isHitImmune=true;}}}}let playerCollidedThisFrame=false;if(!this.player.isImmune()){if(!playerCollidedThisFrame&&this.boss&&!this.boss.markedForDeletion&&this.boss.state!==BossStates.ENTERING&&this.boss.state!==MangodzillaStates.ENTERING&&!(this.boss instanceof Boss&&this.boss.state===BossStates.CHARGE_MOVE)){console.log(`Sprawdzanie kolizji kontaktu z bossem. Gracz odporny? ${this.player.isImmune()}`);if(Utils.checkRectCollision(this.player,this.boss)){console.log("WYKRYTO kolizję kontaktu z bossem!");playerCollidedThisFrame=true;const bossDamage=Utils.calculateBossDamage(this.player.maxLives,C.BOSS_DAMAGE_FACTOR);const tookDamage=this.player.takeDamage(bossDamage);if(tookDamage){this.showFeedback("AŁA! (Boss)",'orange',500);}}}if(!playerCollidedThisFrame){for(const e of allEnemies){if(e.markedForDeletion)continue;if(Utils.checkRectCollision(this.player,e)){console.log(`WYKRYTO kolizję z wrogiem ${e.id||'zwykły'}`);playerCollidedThisFrame=true;if(e instanceof FatMango){}else{const tookDamage=this.player.takeDamage(1);if(tookDamage)this.showFeedback("AŁA!",'red',500);}break;}}}if(!playerCollidedThisFrame){for(const c of this.bossClones){if(c.markedForDeletion)continue;if(Utils.checkRectCollision(this.player,c)){console.log("WYKRYTO kolizję z klonem!");playerCollidedThisFrame=true;const tookDamage=this.player.takeDamage(C.BOSS_CLONE_DAMAGE);if(tookDamage)this.showFeedback("AŁA! (Klon)",'red',500);break;}}}if(!playerCollidedThisFrame&&this.boss instanceof Boss&&this.boss.shields.length>0){const bossDamage=Utils.calculateBossDamage(this.player.maxLives,C.BOSS_DAMAGE_FACTOR);for(const s of this.boss.shields){if(Utils.checkRectCollision(this.player,s)){console.log("WYKRYTO kolizję z tarczą!");playerCollidedThisFrame=true;const tookDamage=this.player.takeDamage(bossDamage);if(tookDamage)this.showFeedback("AŁA! (Tarcza)",'red',500);break;}}}if(!playerCollidedThisFrame&&this.bossQuarters.length>0){for(const quarter of this.bossQuarters){if(quarter.markedForDeletion)continue;if(Utils.checkRectCollision(this.player,quarter)){console.log(`WYKRYTO kolizję z ćwiartką ${quarter.id}!`);playerCollidedThisFrame=true;const tookDamage=this.player.takeDamage(1);if(tookDamage)this.showFeedback("AŁA! (Ćwiartka)",'purple',500);break;}}}}this.pickups.forEach(p=>{if(p.markedForDeletion)return;const pC={x:p.centerX,y:p.centerY,radius:p.radius};if(Utils.checkCircleRectCollision(pC,this.player)){if(!(p instanceof Coin&&p.isOrbiting)){p.onCollect(this.player,this);}}});if(this.boss instanceof Boss){this.updateLightningStrikes(deltaTime);}if(this.boss instanceof Boss&&this.boss.state===BossStates.CHARGE_MOVE){console.log(`Sprawdzanie kolizji szarży bossa. Gracz odporny? ${this.player.isImmune()}`);if(!this.player.isImmune()&&Utils.checkRectCollision(this.player,this.boss)){console.log("WYKRYTO kolizję szarży bossa z graczem!");const bossDamage=Utils.calculateBossDamage(this.player.maxLives,C.BOSS_DAMAGE_FACTOR);const tookDamage=this.player.takeDamage(bossDamage);if(tookDamage){this.showFeedback("AŁA! (Szarża)",'red',500);}this.boss.state=BossStates.ATTACK_COOLDOWN;this.boss.attackCooldownTimer=C.BOSS_ATTACK_COOLDOWN;}else if(Utils.checkRectCollision(this.player,this.boss)){this.boss.state=BossStates.ATTACK_COOLDOWN;this.boss.attackCooldownTimer=C.BOSS_ATTACK_COOLDOWN;}}}
    updateLightningStrikes(deltaTime) { /* ... implementacja bez zmian ... */ const now=Date.now();for(let i=this.warningCircles.length-1;i>=0;i--){const c=this.warningCircles[i];const tA=now-c.creationTime;if(tA>=c.duration){const pC=this.player.getCenter();const dx=pC.cx-c.x;const dy=pC.cy-c.y;const dSq=dx*dx+dy*dy;const pR=this.player.width/2;if(dSq<(c.radius+pR)*(c.radius+pR)){const tookDamage=this.player.takeDamage(c.damage);if(tookDamage)this.showFeedback("RAŻONY!",'yellow',800);}spawnExplosion(c.x,c.y,this.particles);this.warningCircles.splice(i,1);}}}
    offerPearlUpgrade() { /* ... implementacja bez zmian ... */ if(this.gameState!==C.GAME_STATES.PLAYING&&this.gameState!==C.GAME_STATES.BOSS_FIGHT)return;this.gameState=C.GAME_STATES.UPGRADE;const pU=this.upgradeSystem.offerPearlUpgrade();if(pU){this.ui.displayPearlModal(pU,(didGamble)=>this.resolvePearlChoice(didGamble));}else{this.showFeedback("Perła jest pusta?",'grey');this.endUpgradePhase();}}
    resolvePearlChoice(didGamble) { /* ... implementacja bez zmian ... */ this.upgradeSystem.resolvePearlChoice(this.player, didGamble, this); this.endUpgradePhase(); }
    showFeedback(text, color = 'white', duration = C.FEEDBACK_MESSAGE_DURATION) { /* ... implementacja bez zmian ... */ this.feedbackMessage={text:text,color:color,endTime:Date.now()+duration};}
    getUpgradeValue(upgradeId, property, defaultValue) { /* ... implementacja bez zmian ... */ return this.upgradeSystem.getUpgradeValue(this.player, upgradeId, property, defaultValue); }

} // Koniec klasy Game