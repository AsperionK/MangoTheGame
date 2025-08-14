// Plik: js/ui.js

import {
    GAME_STATES, UPGRADE_CARD_WIDTH, UPGRADE_CARD_HEIGHT,
    UPGRADE_CARD_PADDING, UPGRADE_CARD_Y_OFFSET, MANGO_BLOCK_MAX_STAMINA,
    MANGO_BLOCK_CHARGE_REGEN_TIME_PER_CHARGE,
    PEARL_GAMBLE_CHANCE,
    LEADERBOARD_MAX_ENTRIES
} from './constants.js';
import { specialAbilityIds } from './upgradeSystem.js';

export class UI {
    constructor(canvas, ctx, game) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.game = game;

        // Referencje DOM
        this.upgradeModal = document.getElementById("upgradeModal");
        this.upgradeOptionsContainer = document.getElementById("upgradeOptionsContainer");
        this.upgradeModalTitle = document.getElementById("upgradeModalTitle");
        this.pauseMenuElement = document.getElementById("pauseMenu");
        this.musicVolumeSlider = document.getElementById("musicVolumeSlider");
        this.sfxVolumeSlider = document.getElementById("sfxVolumeSlider");
        this.musicVolumeValueSpan = document.getElementById("musicVolumeValue");
        this.sfxVolumeValueSpan = document.getElementById("sfxVolumeValue");

        if (!this.pauseMenuElement || !this.musicVolumeSlider || !this.sfxVolumeSlider || !this.musicVolumeValueSpan || !this.sfxVolumeValueSpan) {
            console.error("Brakuje elementów menu pauzy w HTML!");
        } else {
            this.addSliderListeners();
        }
    }

    addSliderListeners() { /* ... implementacja bez zmian ... */ if(this.musicVolumeSlider){this.musicVolumeSlider.addEventListener('input',(event)=>{const value=parseFloat(event.target.value);this.game.setMusicVolume(value);if(this.musicVolumeValueSpan)this.musicVolumeValueSpan.textContent=`${Math.round(value*100)}%`;});}if(this.sfxVolumeSlider){this.sfxVolumeSlider.addEventListener('input',(event)=>{const value=parseFloat(event.target.value);this.game.setSfxVolume(value);if(this.sfxVolumeValueSpan)this.sfxVolumeValueSpan.textContent=`${Math.round(value*100)}%`;});}}
    showPauseMenu(currentMusicVolume, currentSfxVolume) { /* ... implementacja bez zmian ... */ if(!this.pauseMenuElement)return;if(this.musicVolumeSlider)this.musicVolumeSlider.value=currentMusicVolume;if(this.sfxVolumeSlider)this.sfxVolumeSlider.value=currentSfxVolume;if(this.musicVolumeValueSpan)this.musicVolumeValueSpan.textContent=`${Math.round(currentMusicVolume*100)}%`;if(this.sfxVolumeValueSpan)this.sfxVolumeValueSpan.textContent=`${Math.round(currentSfxVolume*100)}%`;this.pauseMenuElement.style.display='block';}
    hidePauseMenu() { /* ... implementacja bez zmian ... */ if(!this.pauseMenuElement)return;this.pauseMenuElement.style.display='none';}

    // --- Metody rysowania na Canvasie (bez zmian od ostatniej wersji) ---
    drawScore(score, nextUpgradeScore, gameState, bossLevel, nextBossLevelTrigger) { /* ... implementacja bez zmian ... */ this.ctx.save();this.ctx.fillStyle="white";this.ctx.font="16px Arial";this.ctx.textAlign="start";this.ctx.textBaseline="alphabetic";this.ctx.fillText("Wynik: "+score,10,20);if(gameState===GAME_STATES.BOSS_FIGHT&&bossLevel!==undefined){this.ctx.fillText(`POZIOM BOSSA: ${bossLevel+1}`,10,60);}else if(gameState!==GAME_STATES.GAME_OVER&&gameState!==GAME_STATES.START_UPGRADE){this.ctx.fillText(`Następny poziom: ${nextUpgradeScore}`,10,60);}this.ctx.restore();}
    drawPlayerInfo(player) { /* ... implementacja bez zmian ... */ this.ctx.save();this.ctx.fillStyle="white";this.ctx.font="16px Arial";this.ctx.textAlign="start";this.ctx.textBaseline="alphabetic";const now=Date.now();this.ctx.fillText(`Życia: ${player.lives}/${player.maxLives}`,10,40);this.ctx.fillText(`Prędkość: ${player.effectiveSpeed.toFixed(0)}`,10,80);this.ctx.fillText(`Prędkość pocisków: ${player.bulletSpeed.toFixed(0)}`,10,100);const dashYPos=120;if(player.canDash){const timeSinceDash=now-player.lastDashTime;const dashReady=timeSinceDash>=player.dashCooldown;const dashCooldownText=dashReady?"Gotowy!":((player.dashCooldown-timeSinceDash)/1000).toFixed(1)+"s";this.ctx.fillStyle=dashReady?"lime":"gray";this.ctx.fillText(`Zryw [Spacja]: ${dashCooldownText}`,10,dashYPos);}else{this.ctx.fillStyle="gray";this.ctx.fillText(`Zryw [Spacja]: Zablokowany`,10,dashYPos);}const specialYPos=140;this.ctx.fillStyle="white";if(player.specialAbility&&player.specialAbility!=='special_mango_block'){const timeSinceUsed=now-player.lastSpecialTime;const ready=player.specialCooldown===0||timeSinceUsed>=player.specialCooldown;let specialText="";let specialColor="gray";if(player.specialAbility==='special_laser'){specialText="Umiejętność: Laser [PPM]";if(player.isChargingLaser){specialText+=" (Ładowanie...)";specialColor="yellow";}else if(player.isFiringLaser){specialText+=" (Aktywny!)";specialColor="red";}else if(ready){specialText+=" (Gotowy!)";specialColor="cyan";}else{const cooldownLeft=((player.specialCooldown-timeSinceUsed)/1000).toFixed(1);specialText+=` (${Math.max(0,cooldownLeft)}s)`;}}else if(player.specialAbility==='special_big_mango'){specialText="Umiejętność: Big Mango [PPM]";if(ready){specialText+=" (Gotowy!)";specialColor="lime";}else{const cooldownLeft=((player.specialCooldown-timeSinceUsed)/1000).toFixed(1);specialText+=` (${Math.max(0,cooldownLeft)}s)`;}}else if(player.specialAbility==='special_mangneto'){specialText="Umiejętność: Mangneto [PPM]";if(ready){specialText+=" (Gotowy!)";specialColor="magenta";}else{const cooldownLeft=((player.specialCooldown-timeSinceUsed)/1000).toFixed(1);specialText+=` (${Math.max(0,cooldownLeft)}s)`;}}this.ctx.fillStyle=specialColor;this.ctx.fillText(specialText,10,specialYPos);}else if(player.specialAbility==='special_mango_block'){this.drawStaminaBar(player);}this.ctx.fillStyle="white";this.ctx.fillText(`Cooldown Ataku: ${player.shootCooldown.toFixed(0)}ms`,10,160);this.ctx.restore();}
    drawStaminaBar(player) { /* ... implementacja bez zmian ... */ const barWidth=60;const barHeight=10;const barX=10;const barY=140;const segmentWidth=barWidth/MANGO_BLOCK_MAX_STAMINA;const segmentSpacing=2;const now=Date.now();this.ctx.save();this.ctx.font="12px Arial";this.ctx.fillStyle="white";this.ctx.textAlign="start";this.ctx.textBaseline="alphabetic";let label="Blok [PPM]: ";if(player.isOnFullCooldown){const cooldownLeft=((player.fullCooldownEndTime-now)/1000).toFixed(1);label+=` COOLDOWN (${Math.max(0,cooldownLeft)}s)`;this.ctx.fillStyle="red";this.ctx.fillText(label,barX,barY-5);this.ctx.fillStyle="darkred";this.ctx.fillRect(barX,barY,barWidth,barHeight);this.ctx.strokeStyle="white";this.ctx.strokeRect(barX,barY,barWidth,barHeight);}else{this.ctx.fillText(label,barX,barY-5);for(let i=0;i<MANGO_BLOCK_MAX_STAMINA;i++){const segX=barX+i*(segmentWidth);const currentSegmentWidth=segmentWidth-segmentSpacing;if(i<player.stamina){this.ctx.fillStyle="lime";this.ctx.fillRect(segX,barY,currentSegmentWidth,barHeight);}else{if(i===player.stamina&&!player.isBlockImmune){const regenProgress=Math.max(0,now-player.lastStaminaRegenTime);const regenRatio=Math.min(1,regenProgress/MANGO_BLOCK_CHARGE_REGEN_TIME_PER_CHARGE);this.ctx.fillStyle="gray";this.ctx.fillRect(segX,barY,currentSegmentWidth,barHeight);this.ctx.fillStyle="yellow";this.ctx.fillRect(segX,barY,currentSegmentWidth*regenRatio,barHeight);}else{this.ctx.fillStyle="gray";this.ctx.fillRect(segX,barY,currentSegmentWidth,barHeight);}}this.ctx.strokeStyle="white";this.ctx.strokeRect(segX,barY,currentSegmentWidth,barHeight);}}this.ctx.restore();}
    drawOwnedUpgrades(player) { /* ... implementacja bez zmian ... */ const upgradesToShow=player.collectedUpgrades.filter(upg=>!specialAbilityIds.includes(upg.id)&&upg.id!=='mode_expert'&&upg.level>0);if(upgradesToShow.length===0)return;const totalWidth=upgradesToShow.length*UPGRADE_CARD_WIDTH+(upgradesToShow.length-1)*UPGRADE_CARD_PADDING;let startX=(this.canvas.width-totalWidth)/2;const startY=this.canvas.height-UPGRADE_CARD_HEIGHT-UPGRADE_CARD_Y_OFFSET;this.ctx.save();upgradesToShow.forEach((upg,index)=>{const cardX=startX+index*(UPGRADE_CARD_WIDTH+UPGRADE_CARD_PADDING);const icon=upg.icon||{text:"?",color:"grey"};const level=upg.level||1;this.ctx.fillStyle="rgba(50,50,50,0.7)";this.ctx.strokeStyle=icon.color||"grey";this.ctx.lineWidth=2;this.ctx.fillRect(cardX,startY,UPGRADE_CARD_WIDTH,UPGRADE_CARD_HEIGHT);this.ctx.strokeRect(cardX,startY,UPGRADE_CARD_WIDTH,UPGRADE_CARD_HEIGHT);this.ctx.fillStyle=icon.color||"white";this.ctx.font="bold 14px Arial";this.ctx.textAlign="center";this.ctx.textBaseline="middle";this.ctx.fillText(icon.text,cardX+UPGRADE_CARD_WIDTH/2,startY+UPGRADE_CARD_HEIGHT/2-5);this.ctx.fillStyle="white";this.ctx.font="bold 12px Arial";this.ctx.textAlign="right";this.ctx.textBaseline="bottom";this.ctx.fillText(`Lvl ${level}`,cardX+UPGRADE_CARD_WIDTH-5,startY+UPGRADE_CARD_HEIGHT-5);});this.ctx.restore();}
    drawGameOverScreen(score) { /* ... implementacja bez zmian (z obsługą leaderboardState) ... */ this.ctx.save();this.ctx.fillStyle="rgba(0, 0, 0, 0.8)";this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height);this.ctx.fillStyle="white";this.ctx.font="40px Arial";this.ctx.textAlign="center";this.ctx.textBaseline="middle";const centerX=this.canvas.width/2;let currentY=this.canvas.height/2-120;this.ctx.fillText("KONIEC GRY",centerX,currentY);currentY+=50;this.ctx.font="24px Arial";this.ctx.fillText(`Twój wynik: ${score}`,centerX,currentY);currentY+=40;this.ctx.font="18px Arial";this.ctx.fillText("Naciśnij [R], aby zagrać ponownie",centerX,currentY);currentY+=60;this.ctx.font="bold 20px Arial";this.ctx.fillStyle="gold";this.ctx.fillText("Najlepsze Wyniki (Globalne):",centerX,currentY);currentY+=35;const state=this.game.leaderboardState;const scores=this.game.leaderboardData;this.ctx.font="18px 'Courier New', Courier, monospace";this.ctx.textAlign="left";const startX=centerX-150;if(state==='loading'){this.ctx.fillStyle="grey";this.ctx.textAlign="center";this.ctx.fillText("Ładowanie wyników...",centerX,currentY);}else if(state==='error'){this.ctx.fillStyle="red";this.ctx.textAlign="center";this.ctx.fillText("Błąd ładowania wyników!",centerX,currentY);}else if(state==='loaded'&&scores&&scores.length>0){this.ctx.fillStyle="white";const maxNameWidth=10;scores.forEach((entry,index)=>{if(index<LEADERBOARD_MAX_ENTRIES){const rank=(index+1).toString().padStart(2,' ');const name=(entry.name||"???").substring(0,maxNameWidth).padEnd(maxNameWidth,' ');const scoreText=entry.score.toString();const lineText=`${rank}. ${name} - ${scoreText}`;this.ctx.fillText(lineText,startX,currentY);currentY+=25;}});}else{this.ctx.fillStyle="grey";this.ctx.textAlign="center";this.ctx.fillText("Brak zapisanych wyników.",centerX,currentY);}this.ctx.restore();}
    drawFeedbackMessage(messageData) { /* ... implementacja bez zmian ... */ if(!messageData||Date.now()>=messageData.endTime)return;const timeRemaining=messageData.endTime-Date.now();const fadeDuration=500;const alpha=Math.min(1,timeRemaining/fadeDuration);this.ctx.save();this.ctx.globalAlpha=alpha;this.ctx.font="bold 48px 'Arial Black',Gadget,sans-serif";this.ctx.textAlign="center";this.ctx.textBaseline="middle";this.ctx.fillStyle=messageData.color;this.ctx.shadowColor="black";this.ctx.shadowBlur=5;this.ctx.shadowOffsetX=2;this.ctx.shadowOffsetY=2;this.ctx.fillText(messageData.text,this.canvas.width/2,this.canvas.height/2);this.ctx.restore();}
    drawLightningWarnings(warningCircles) { /* ... implementacja bez zmian ... */ const now=Date.now();this.ctx.save();warningCircles.forEach(circle=>{const timeAlive=now-circle.creationTime;const timeRatio=Math.min(1,timeAlive/circle.duration);const alphaPulse=0.1+timeRatio*0.5;const radiusPulse=circle.radius*timeRatio;this.ctx.beginPath();this.ctx.arc(circle.x,circle.y,radiusPulse,0,Math.PI*2);this.ctx.fillStyle=`rgba(255,0,0,${alphaPulse})`;this.ctx.fill();this.ctx.strokeStyle=`rgba(255,50,50,${alphaPulse+0.2})`;this.ctx.lineWidth=2;this.ctx.stroke();});this.ctx.lineWidth=1;this.ctx.restore();}
    setupFieldOfViewClip(player, mousePos) { /* ... implementacja bez zmian ... */ if(!player.isExpertModeActive)return;const centerX=player.x+player.width/2;const centerY=player.y+player.height/2;const flashlightRadius=player.width*8;const innerRadius=flashlightRadius*0.3;const gradient=this.ctx.createRadialGradient(centerX,centerY,innerRadius,centerX,centerY,flashlightRadius);gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(0.6,'rgba(255,255,255,1)');gradient.addColorStop(1,'rgba(255,255,255,0)');this.ctx.save();this.ctx.beginPath();this.ctx.arc(centerX,centerY,flashlightRadius,0,Math.PI*2);this.ctx.closePath();this.ctx.clip();}

    // --- Zarządzanie Modalami ---

    // ZMODYFIKOWANA: Ogólna funkcja, już bez logiki expert mode
    displayUpgradeModal(title, choices, onSelectCallback) {
        this.upgradeOptionsContainer.innerHTML = ''; // Wyczyść poprzednie opcje
        this.upgradeModalTitle.textContent = title;

        choices.forEach(upgrade => {
            if (!upgrade) { console.error("Null upgrade option."); return; }
            const div = document.createElement('div');
            div.classList.add('upgradeChoice');
            let effectText = upgrade.currentEffect || upgrade.effect || "Brak opisu"; // Użyj aktualnego opisu, jeśli jest

            div.innerHTML = `<strong>${upgrade.name}</strong><p>${effectText}</p>`;
            div.onclick = () => {
                this.hideUpgradeModal(); // Zawsze ukrywaj po wyborze
                onSelectCallback(upgrade.id); // Wywołaj callback z ID ulepszenia
            };
            this.upgradeOptionsContainer.appendChild(div);
        });

        // Usunięto logikę przycisków testowych bossa, można ją dodać z powrotem, jeśli potrzebna
        // if (addTestButtons) { ... }

        this.upgradeModal.style.display = 'block';
    }

    // NOWA METODA: Specjalny modal startowy z polem na nick
    displayStartModal(title, abilityChoices, currentName, onStartCallback) {
        this.upgradeOptionsContainer.innerHTML = ''; // Wyczyść
        this.upgradeModalTitle.textContent = title;

        // --- Sekcja wprowadzania nicku ---
        const nicknameDiv = document.createElement('div');
        nicknameDiv.style.marginBottom = '20px';
        nicknameDiv.style.padding = '10px';
        nicknameDiv.style.border = '1px solid #666';
        nicknameDiv.style.borderRadius = '5px';

        const nameLabel = document.createElement('label');
        nameLabel.htmlFor = 'nicknameInput';
        nameLabel.textContent = 'Twój Nick: ';
        nameLabel.style.marginRight = '10px';

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.id = 'nicknameInput'; // ID do odczytania wartości
        nameInput.maxLength = 50;
        nameInput.value = currentName || "Gracz"; // Ustaw aktualny/domyślny nick
        nameInput.style.padding = '8px';
        nameInput.style.border = '1px solid #888';
        nameInput.style.backgroundColor = '#555';
        nameInput.style.color = 'white';
        nameInput.style.borderRadius = '3px';

        nicknameDiv.appendChild(nameLabel);
        nicknameDiv.appendChild(nameInput);
        this.upgradeOptionsContainer.appendChild(nicknameDiv);
        // --------------------------------

        // --- Sekcja wyboru umiejętności ---
        abilityChoices.forEach(ability => {
            if (!ability) { console.error("Null ability option."); return; }
            const div = document.createElement('div');
            div.classList.add('upgradeChoice');
            let effectText = ability.effect || "Brak opisu";

            div.innerHTML = `<strong>${ability.name}</strong><p>${effectText}</p>`;
            div.onclick = () => {
                // ---> ZMIANA: Odczytaj nick i wywołaj callback <---
                const enteredName = document.getElementById('nicknameInput').value;
                this.hideUpgradeModal();
                onStartCallback(ability.id, enteredName); // Przekaż ID umiejętności ORAZ wpisany nick
                // -------------------------------------------------
            };
            this.upgradeOptionsContainer.appendChild(div);
        });
        // ----------------------------------

        this.upgradeModal.style.display = 'block'; // Pokaż modal
        // Automatycznie ustaw focus na polu input
        setTimeout(() => nameInput.focus(), 0);
    }


    displayPearlModal(pearlUpgrade, onResolveCallback) { /* ... implementacja bez zmian ... */ this.upgradeOptionsContainer.innerHTML='';this.upgradeModalTitle.textContent="Perła Mądrości!";if(!pearlUpgrade){console.error("Null pearl upgrade.");this.hideUpgradeModal();return;}const infoDiv=document.createElement('div');infoDiv.style.marginBottom='15px';infoDiv.innerHTML=`Otrzymujesz: <strong>${pearlUpgrade.name}</strong><p>${pearlUpgrade.effect}</p>`;this.upgradeOptionsContainer.appendChild(infoDiv);const takeDiv=document.createElement('div');takeDiv.classList.add('upgradeChoice');takeDiv.innerHTML=`<strong>Weź Ulepszenie</strong><p>Otrzymaj ${pearlUpgrade.name}.</p>`;takeDiv.onclick=()=>{this.hideUpgradeModal();onResolveCallback(false);};this.upgradeOptionsContainer.appendChild(takeDiv);const gambleDiv=document.createElement('div');gambleDiv.classList.add('upgradeChoice');gambleDiv.style.borderColor='orange';gambleDiv.innerHTML=`<strong>Ryzykuj x2 (${(PEARL_GAMBLE_CHANCE*100).toFixed(0)}% Szans)</strong><p>Podwój efekt ${pearlUpgrade.name} LUB Strać wszystko!</p>`;gambleDiv.onclick=()=>{this.hideUpgradeModal();onResolveCallback(true);};this.upgradeOptionsContainer.appendChild(gambleDiv);this.upgradeModal.style.display='block';}
    hideUpgradeModal() { /* ... implementacja bez zmian ... */ if(this.upgradeModal) this.upgradeModal.style.display = 'none'; }

} // Koniec klasy UI