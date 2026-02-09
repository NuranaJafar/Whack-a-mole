class UltraWhackAMole {
    constructor() {
        this.score = 0;
        this.timeLeft = 60;
        this.highScore = localStorage.getItem('ultraWhackMoleHighScore') || 0;
        this.combo = 1;
        this.comboMultiplier = 1;
        this.comboTimeout = null;
        this.level = 1;
        this.xp = 0;
        this.maxXp = 2000;
        this.gameActive = false;
        this.gameInterval = null;
        this.moleInterval = null;
        this.difficulty = 'medium';
        this.moleSpeed = 1000;
        this.activeMoles = new Set();
        this.moleTypes = ['normal', 'golden', 'speedy', 'boss'];
        this.specialMoleChance = 0.2;
        
        this.powerups = {
            double: { active: false, duration: 0, multiplier: 2 },
            slow: { active: false, duration: 0, speedMultiplier: 0.5 },
            freeze: { active: false, duration: 0 },
            bomb: { active: false, duration: 0 }
        };
        
        this.soundEnabled = true;
        this.musicEnabled = true;
        this.vibrationEnabled = false;
        
        this.init();
    }
    
    init() {
        this.setupElements();
        this.setupEventListeners();
        this.createGameBoard();
        this.updateHighScore();
        this.createParticles();
        this.updateXPBar();
        
        this.setDifficulty('medium');
        
        document.getElementById('music-toggle').checked = this.musicEnabled;
        document.getElementById('sound-toggle').checked = this.soundEnabled;
        document.getElementById('vibration-toggle').checked = this.vibrationEnabled;
        
        this.updateOnlineCount();
    }
    
    setupElements() {
        this.scoreElement = document.getElementById('score');
        this.timerElement = document.getElementById('timer');
        this.highScoreElement = document.getElementById('high-score');
        this.comboElement = document.getElementById('combo');
        this.comboCountElement = document.getElementById('combo-count');
        this.comboDisplay = document.getElementById('combo-display');
        this.gameBoard = document.getElementById('game-board');
        this.gameMessages = document.getElementById('game-messages');
        this.xpFill = document.getElementById('xp-fill');
        this.xpCurrent = document.getElementById('xp-current');
        this.xpMax = document.getElementById('xp-max');
        this.playerLevel = document.getElementById('player-level');
        
        this.audioElements = {
            background: document.getElementById('background-music'),
            hit: document.getElementById('hit-sound'),
            powerup: document.getElementById('powerup-sound'),
            combo: document.getElementById('combo-sound')
        };
        
        this.setVolume(this.audioElements.background, 0.3);
        this.setVolume(this.audioElements.hit, 0.6);
        this.setVolume(this.audioElements.powerup, 0.6);
        this.setVolume(this.audioElements.combo, 0.7);
    }
    
    setupEventListeners() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('pause-btn').addEventListener('click', () => this.pauseGame());
        document.getElementById('reset-btn').addEventListener('click', () => this.resetGame());
        document.getElementById('settings-btn').addEventListener('click', () => this.showSettings());
        document.querySelector('.help-btn').addEventListener('click', () => this.showHelp());
        
        document.querySelectorAll('.difficulty-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const level = e.currentTarget.dataset.level;
                this.setDifficulty(level);
            });
        });
        
        document.getElementById('sound-toggle').addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
            this.showMessage('Ses efektleri ' + (this.soundEnabled ? 'açıldı' : 'kapatıldı'), 'info');
        });
        
        document.getElementById('music-toggle').addEventListener('change', (e) => {
            this.musicEnabled = e.target.checked;
            if (this.musicEnabled && this.gameActive) {
                this.playSound('background');
            } else {
                this.audioElements.background.pause();
            }
            this.showMessage('Müzik ' + (this.musicEnabled ? 'açıldı' : 'kapatıldı'), 'info');
        });
        
        document.getElementById('vibration-toggle').addEventListener('change', (e) => {
            this.vibrationEnabled = e.target.checked;
            this.showMessage('Titreşim ' + (this.vibrationEnabled ? 'açıldı' : 'kapatıldı'), 'info');
        });
        
        document.querySelectorAll('.powerup-activate').forEach(button => {
            button.addEventListener('click', (e) => {
                const type = e.target.closest('.powerup-card').dataset.type;
                this.activatePowerup(type);
            });
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                if (this.gameActive) {
                    this.pauseGame();
                } else {
                    this.startGame();
                }
            } else if (e.code === 'KeyR') {
                this.resetGame();
            } else if (e.code === 'Digit1') {
                this.activatePowerup('double');
            } else if (e.code === 'Digit2') {
                this.activatePowerup('slow');
            } else if (e.code === 'Digit3') {
                this.activatePowerup('freeze');
            } else if (e.code === 'Digit4') {
                this.activatePowerup('bomb');
            }
        });
        
        window.addEventListener('beforeunload', () => {
            if (this.gameActive) {
                return "Oyun devam ediyor. Çıkmak istediğinize emin misiniz?";
            }
        });
    }
    
    createGameBoard() {
        this.gameBoard.innerHTML = '';
        for (let i = 0; i < 9; i++) {
            const hole = document.createElement('div');
            hole.className = 'hole';
            hole.dataset.index = i;
            
            const mole = document.createElement('div');
            mole.className = 'mole';
            mole.dataset.index = i;
            
            const moleBody = document.createElement('div');
            moleBody.className = 'mole-body';
            
            const moleFace = document.createElement('div');
            moleFace.className = 'mole-face';
            
            const leftEye = document.createElement('div');
            leftEye.className = 'mole-eye';
            
            const rightEye = document.createElement('div');
            rightEye.className = 'mole-eye';
            
            const nose = document.createElement('div');
            nose.className = 'mole-nose';
            
            const mouth = document.createElement('div');
            mouth.className = 'mole-mouth';
            
            const leftEar = document.createElement('div');
            leftEar.className = 'mole-ear left';
            
            const rightEar = document.createElement('div');
            rightEar.className = 'mole-ear right';
            
            moleFace.appendChild(leftEye);
            moleFace.appendChild(rightEye);
            moleFace.appendChild(nose);
            moleFace.appendChild(mouth);
            mole.appendChild(moleBody);
            mole.appendChild(moleFace);
            mole.appendChild(leftEar);
            mole.appendChild(rightEar);
            hole.appendChild(mole);
            
            hole.addEventListener('click', () => this.whackMole(i));
            this.gameBoard.appendChild(hole);
        }
    }
    
    setDifficulty(level) {
        this.difficulty = level;
        
        document.querySelectorAll('.difficulty-option').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.level === level) {
                btn.classList.add('active');
            }
        });
        
        switch(level) {
            case 'easy':
                this.moleSpeed = 1500;
                this.specialMoleChance = 0.1;
                break;
            case 'medium':
                this.moleSpeed = 1000;
                this.specialMoleChance = 0.2;
                break;
            case 'hard':
                this.moleSpeed = 700;
                this.specialMoleChance = 0.3;
                break;
            case 'expert':
                this.moleSpeed = 500;
                this.specialMoleChance = 0.4;
                break;
        }
        
        this.showMessage(`Zorluk seviyesi: ${level.toUpperCase()}`, 'success');
    }
    
    startGame() {
        if (this.gameActive) return;
        
        this.gameActive = true;
        this.score = 0;
        this.timeLeft = 60;
        this.combo = 1;
        this.comboMultiplier = 1;
        this.activeMoles.clear();
        
        this.updateScore();
        this.updateTimer();
        this.updateCombo();
        
        document.getElementById('start-btn').disabled = true;
        document.getElementById('pause-btn').disabled = false;
        
        if (this.musicEnabled) {
            this.playSound('background');
        }
        
        this.showMessage('Oyun başladı! Köstebekleri vurmaya başla!', 'success');
        this.createParticleEffect(100);
        
        this.gameInterval = setInterval(() => {
            this.timeLeft--;
            this.updateTimer();
            
            if (this.timeLeft <= 10) {
                this.timerElement.style.color = '#FF6B6B';
                this.timerElement.style.animation = 'pulse 1s infinite';
            }
            
            if (this.timeLeft <= 0) {
                this.endGame();
            }
        }, 1000);
        
        this.moleInterval = setInterval(() => this.showRandomMole(), this.getActualMoleSpeed());
        this.updatePowerupTimers();
        
        setTimeout(() => this.showRandomMole(), 500);
        
        if (this.vibrationEnabled && navigator.vibrate) {
            navigator.vibrate(100);
        }
    }
    
    pauseGame() {
        if (!this.gameActive) return;
        
        this.gameActive = false;
        clearInterval(this.gameInterval);
        clearInterval(this.moleInterval);
        
        document.getElementById('start-btn').disabled = false;
        document.getElementById('pause-btn').disabled = true;
        
        this.audioElements.background.pause();
        
        this.showMessage('Oyun duraklatıldı', 'warning');
        
        this.activeMoles.forEach(index => {
            const mole = document.querySelector(`.mole[data-index="${index}"]`);
            mole.classList.remove('visible');
        });
        this.activeMoles.clear();
    }
    
    resetGame() {
        this.pauseGame();
        
        this.score = 0;
        this.timeLeft = 60;
        this.combo = 1;
        this.activeMoles.clear();
        
        this.updateScore();
        this.updateTimer();
        this.updateCombo();
        
        document.getElementById('start-btn').disabled = false;
        document.getElementById('pause-btn').disabled = true;
        
        this.resetPowerups();
        
        this.showMessage('Oyun sıfırlandı', 'info');
        this.createParticleEffect(50);
        
        this.activeMoles.forEach(index => {
            const mole = document.querySelector(`.mole[data-index="${index}"]`);
            mole.classList.remove('visible');
        });
        this.activeMoles.clear();
    }
    
    endGame() {
        this.gameActive = false;
        clearInterval(this.gameInterval);
        clearInterval(this.moleInterval);
        
        document.getElementById('start-btn').disabled = false;
        document.getElementById('pause-btn').disabled = true;
        
        this.audioElements.background.pause();
        
        this.gainXP(this.score);
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('ultraWhackMoleHighScore', this.highScore);
            this.updateHighScore();
            this.showMessage(`🎉 YENİ REKOR! ${this.score} puan kazandınız!`, 'success');
            this.createParticleEffect(500);
        } else {
            this.showMessage(`Oyun bitti! ${this.score} puan kazandınız!`, 'info');
        }
        
        this.activeMoles.forEach(index => {
            const mole = document.querySelector(`.mole[data-index="${index}"]`);
            mole.classList.remove('visible');
        });
        this.activeMoles.clear();
        
        this.updateDailyRecord();
        
        if (this.vibrationEnabled && navigator.vibrate) {
            navigator.vibrate([100, 50, 100, 50, 100]);
        }
    }
    
    showRandomMole() {
        if (!this.gameActive || this.activeMoles.size >= 3 || this.powerups.freeze.active) return;
        
        if (Math.random() > 0.7) return;
        
        let randomIndex;
        do {
            randomIndex = Math.floor(Math.random() * 9);
        } while (this.activeMoles.has(randomIndex));
        
        const mole = document.querySelector(`.mole[data-index="${randomIndex}"]`);
        
        const moleType = Math.random() < this.specialMoleChance ? 
            this.moleTypes[Math.floor(Math.random() * (this.moleTypes.length - 1)) + 1] : 
            'normal';
        
        mole.className = `mole ${moleType}`;
        mole.classList.add('visible');
        this.activeMoles.add(randomIndex);
        
        const displayTime = this.getActualMoleSpeed() * (this.powerups.slow.active ? 2 : 1);
        const speedMultiplier = moleType === 'speedy' ? 0.5 : 1;
        
        setTimeout(() => {
            if (mole.classList.contains('visible')) {
                mole.classList.remove('visible');
                this.activeMoles.delete(randomIndex);
            }
        }, displayTime * speedMultiplier);
    }
    
    whackMole(index) {
        if (!this.gameActive) return;
        
        const mole = document.querySelector(`.mole[data-index="${index}"]`);
        
        if (mole.classList.contains('visible')) {
            let points = 1;
            let moleType = 'normal';
            
            if (mole.classList.contains('golden')) {
                points = 5;
                moleType = 'golden';
            } else if (mole.classList.contains('speedy')) {
                points = 3;
                moleType = 'speedy';
            } else if (mole.classList.contains('boss')) {
                points = 10;
                moleType = 'boss';
            }
            
            if (this.powerups.double.active) {
                points *= this.powerups.double.multiplier;
            }
            
            points *= this.comboMultiplier;
            
            this.score += points;
            this.updateScore();
            
            this.increaseCombo();
            
            mole.classList.remove('visible');
            this.activeMoles.delete(index);
            
            if (this.soundEnabled) {
                this.playSound('hit');
            }
            
            this.createHitEffect(index, moleType);
            this.checkAchievements();
            this.updateLevel();
            
            this.showHitMessage(points, moleType);
            
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('ultraWhackMoleHighScore', this.highScore);
                this.updateHighScore();
            }
            
            if (this.vibrationEnabled && navigator.vibrate) {
                navigator.vibrate(50);
            }
        }
    }
    
    increaseCombo() {
        clearTimeout(this.comboTimeout);
        this.combo++;
        
        if (this.combo >= 5) {
            this.comboMultiplier = Math.floor(this.combo / 5) + 1;
        }
        
        this.updateCombo();
        
        if (this.combo >= 3) {
            this.showCombo();
        }
        
        this.comboTimeout = setTimeout(() => {
            this.combo = 1;
            this.comboMultiplier = 1;
            this.updateCombo();
        }, 2000);
    }
    
    updateScore() {
        this.scoreElement.textContent = this.score;
    }
    
    updateTimer() {
        this.timerElement.textContent = this.timeLeft;
    }
    
    updateCombo() {
        this.comboElement.textContent = `x${this.comboMultiplier}`;
        this.comboCountElement.textContent = `x${this.comboMultiplier}`;
    }
    
    updateHighScore() {
        this.highScoreElement.textContent = this.highScore;
    }
    
    updateXPBar() {
        const percentage = (this.xp / this.maxXp) * 100;
        this.xpFill.style.width = `${percentage}%`;
        this.xpCurrent.textContent = this.xp.toLocaleString();
        this.xpMax.textContent = this.maxXp.toLocaleString();
        this.playerLevel.textContent = this.level;
    }
    
    updateLevel() {
        const newLevel = Math.floor(this.score / 100) + 1;
        
        if (newLevel > this.level) {
            this.level = newLevel;
            this.showMessage(`🎮 Seviye ${this.level} oldunuz!`, 'success');
            this.createParticleEffect(200);
        }
    }
    
    gainXP(amount) {
        this.xp += amount;
        if (this.xp >= this.maxXp) {
            this.xp -= this.maxXp;
            this.maxXp *= 1.5;
            this.level++;
            this.showMessage(`🌟 Yeni seviye! Seviye ${this.level}`, 'success');
        }
        this.updateXPBar();
    }
    
    activatePowerup(type) {
        if (!this.gameActive || this.powerups[type].active) return;
        
        const powerup = this.powerups[type];
        powerup.active = true;
        
        switch(type) {
            case 'double':
                powerup.duration = 30;
                break;
            case 'slow':
                powerup.duration = 20;
                break;
            case 'freeze':
                powerup.duration = 5;
                break;
            case 'bomb':
                powerup.duration = 0;
                this.activateBomb();
                break;
        }
        
        const timerElement = document.getElementById(`powerup-${type}`);
        timerElement.textContent = powerup.duration;
        timerElement.parentElement.style.background = 'rgba(78, 205, 196, 0.2)';
        timerElement.parentElement.style.border = '1px solid rgba(78, 205, 196, 0.5)';
        
        if (this.soundEnabled) {
            this.playSound('powerup');
        }
        
        this.showMessage(`${this.getPowerupName(type)} aktif!`, 'success');
        this.createParticleEffect(150);
        
        if (this.vibrationEnabled && navigator.vibrate) {
            navigator.vibrate([100, 50, 100]);
        }
    }
    
    getPowerupName(type) {
        const names = {
            double: '2X PUAN',
            slow: 'YAVAŞLATMA',
            freeze: 'DONDURMA',
            bomb: 'PATLATIC'
        };
        return names[type] || type;
    }
    
    activateBomb() {
        this.activeMoles.forEach(index => {
            const mole = document.querySelector(`.mole[data-index="${index}"]`);
            mole.classList.remove('visible');
            this.createExplosionEffect(index);
        });
        this.activeMoles.clear();
        
        let points = this.activeMoles.size * 2;
        if (this.powerups.double.active) {
            points *= this.powerups.double.multiplier;
        }
        
        this.score += points;
        this.updateScore();
        
        this.showMessage(`💣 ${points} puan kazandınız!`, 'success');
    }
    
    updatePowerupTimers() {
        if (!this.gameActive) return;
        
        Object.keys(this.powerups).forEach(type => {
            const powerup = this.powerups[type];
            
            if (powerup.active && powerup.duration > 0) {
                powerup.duration--;
                const timerElement = document.getElementById(`powerup-${type}`);
                timerElement.textContent = powerup.duration;
                
                if (powerup.duration <= 0) {
                    powerup.active = false;
                    timerElement.parentElement.style.background = '';
                    timerElement.parentElement.style.border = '';
                    this.showMessage(`${this.getPowerupName(type)} bitti!`, 'info');
                }
            }
        });
        
        setTimeout(() => this.updatePowerupTimers(), 1000);
    }
    
    resetPowerups() {
        Object.keys(this.powerups).forEach(type => {
            this.powerups[type].active = false;
            this.powerups[type].duration = 0;
            
            const timerElement = document.getElementById(`powerup-${type}`);
            timerElement.textContent = '0';
            timerElement.parentElement.style.background = '';
            timerElement.parentElement.style.border = '';
        });
    }
    
    getActualMoleSpeed() {
        let speed = this.moleSpeed;
        
        if (this.powerups.slow.active) {
            speed *= this.powerups.slow.speedMultiplier;
        }
        
        const levelSpeedReduction = Math.max(200, 1000 - (this.level * 50));
        speed = Math.max(200, speed - (this.level * 30));
        
        return speed;
    }
    
    showCombo() {
        this.comboDisplay.classList.add('active');
        
        if (this.soundEnabled) {
            this.playSound('combo');
        }
        
        setTimeout(() => {
            this.comboDisplay.classList.remove('active');
        }, 1000);
    }
    
    showHitMessage(points, type) {
        const messages = {
            normal: [`+${points}`, 'İyi vuruş!', 'Harika!'],
            golden: [`+${points} 🎯`, 'ALTIN KÖSTEBEK!', 'MÜKEMMEL!'],
            speedy: [`+${points} ⚡`, 'HIZLI KÖSTEBEK!', 'SÜPER!'],
            boss: [`+${points} 👑`, 'PATRON KÖSTEBEK!', 'EFSANE!'],
        };
        
        const messageList = messages[type] || messages.normal;
        const randomMessage = messageList[Math.floor(Math.random() * messageList.length)];
        
        if (Math.random() > 0.5) {
            this.showMessage(randomMessage, 'success');
        }
    }
    
    checkAchievements() {
        if (this.score >= 10) {
            document.querySelector('#achievement-10').classList.add('unlocked');
        }
        if (this.score >= 50) {
            document.querySelector('#achievement-50').classList.add('unlocked');
        }
        if (this.score >= 100) {
            document.querySelector('#achievement-100').classList.add('unlocked');
        }
        if (this.combo >= 10) {
            document.querySelector('#achievement-speed').classList.add('unlocked');
        }
    }
    
    showMessage(text, type = 'info') {
        const message = document.createElement('div');
        message.className = `message ${type}`;
        
        let icon = 'ℹ️';
        if (type === 'success') icon = '✅';
        if (type === 'error') icon = '❌';
        if (type === 'warning') icon = '⚠️';
        
        message.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i> ${text}`;
        
        this.gameMessages.appendChild(message);
        
        setTimeout(() => {
            if (message.parentNode) {
                message.remove();
            }
        }, 3000);
    }
    
    showSettings() {
        this.showMessage('Ayarlar paneli yakında eklenecek!', 'info');
    }
    
    showHelp() {
        const helpText = `
            <strong>KONTROLLER:</strong><br>
            • Boşluk: Başlat/Duraklat<br>
            • R: Yeniden Başlat<br>
            • 1-4: Güçlendirme Aktif Et<br><br>
            <strong>KÖSTEBEK TÜRLERİ:</strong><br>
            • Normal: +1 puan<br>
            • Altın: +5 puan<br>
            • Hızlı: +3 puan<br>
            • Patron: +10 puan<br><br>
            <strong>GÜÇLENDİRMELER:</strong><br>
            • 2X Puan: 30 saniye boyunca<br>
            • Yavaşlat: Köstebekleri yavaşlat<br>
            • Dondur: 5 saniye dondur<br>
            • Patlatic: Tüm köstebekleri vur
        `;
        
        this.showMessage(helpText, 'info');
    }
    
    playSound(type) {
        if (!this.soundEnabled && type !== 'background') return;
        if (!this.musicEnabled && type === 'background') return;
        
        const audio = this.audioElements[type];
        
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.log("Ses çalınamadı:", e));
        }
    }
    
    setVolume(audio, volume) {
        if (audio) {
            audio.volume = volume;
        }
    }
    
    createHitEffect(index, type) {
        const hole = document.querySelector(`.hole[data-index="${index}"]`);
        const effect = document.createElement('div');
        
        let color = '#4ECDC4';
        if (type === 'golden') color = '#FFD700';
        if (type === 'speedy') color = '#2A9D8F';
        if (type === 'boss') color = '#EF476F';
        
        effect.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            width: 100px;
            height: 100px;
            background: radial-gradient(circle, ${color} 0%, transparent 70%);
            border-radius: 50%;
            transform: translate(-50%, -50%);
            pointer-events: none;
            z-index: 20;
            animation: hitEffect 0.5s ease-out forwards;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes hitEffect {
                0% { transform: translate(-50%, -50%) scale(0.5); opacity: 1; }
                100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
        
        hole.appendChild(effect);
        
        setTimeout(() => {
            if (effect.parentNode) {
                effect.remove();
            }
        }, 500);
    }
    
    createExplosionEffect(index) {
        const hole = document.querySelector(`.hole[data-index="${index}"]`);
        
        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                width: 10px;
                height: 10px;
                background: #FF6B6B;
                border-radius: 50%;
                pointer-events: none;
                z-index: 20;
                animation: explosion${i} 0.8s ease-out forwards;
            `;
            
            const style = document.createElement('style');
            style.textContent = `
                @keyframes explosion${i} {
                    0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(${Math.cos(i * 45) * 100}px, ${Math.sin(i * 45) * 100}px) scale(0); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
            
            hole.appendChild(particle);
            
            setTimeout(() => {
                if (particle.parentNode) {
                    particle.remove();
                }
            }, 800);
        }
    }
    
    createParticleEffect(count) {
        const container = document.getElementById('particles');
        
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            
            const size = Math.random() * 15 + 5;
            const x = Math.random() * window.innerWidth;
            const y = Math.random() * window.innerHeight;
            const hue = Math.random() * 360;
            
            particle.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                background: radial-gradient(circle, hsl(${hue}, 100%, 70%) 0%, transparent 70%);
                border-radius: 50%;
                left: ${x}px;
                top: ${y}px;
                pointer-events: none;
                z-index: 1;
                animation: float ${Math.random() * 2 + 1}s ease-in-out infinite;
                animation-delay: ${Math.random() * 2}s;
            `;
            
            container.appendChild(particle);
            
            setTimeout(() => {
                if (particle.parentNode) {
                    particle.remove();
                }
            }, 3000);
        }
    }
    
    createParticles() {
        setInterval(() => {
            if (this.gameActive && Math.random() > 0.7) {
                this.createParticleEffect(3);
            }
        }, 1000);
    }
    
    updateOnlineCount() {
        setInterval(() => {
            const onlineCount = Math.floor(1000 + Math.random() * 1000);
            document.getElementById('online-count').textContent = onlineCount.toLocaleString();
        }, 5000);
    }
    
    updateDailyRecord() {
        const dailyRecord = localStorage.getItem('ultraWhackMoleDailyRecord') || 2150;
        if (this.score > dailyRecord) {
            localStorage.setItem('ultraWhackMoleDailyRecord', this.score);
        }
        document.getElementById('daily-record').textContent = dailyRecord;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new UltraWhackAMole();
    
    // Add some initial particles
    setTimeout(() => {
        game.createParticleEffect(50);
    }, 1000);
});