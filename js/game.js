/**
 * Cosmic Halay Game Engine - Infinite Space with Camera, Monsters & Flying Fairy
 */
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    // Radar canvas
    this.radarCanvas = document.getElementById('radarCanvas');
    this.radarCtx = this.radarCanvas ? this.radarCanvas.getContext('2d') : null;

    // Display sizing
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera = new Camera(this.width, this.height);
    this.resizeCanvas();

    // Game States: 'START', 'PLAYING', 'PAUSED', 'GAMEOVER'
    this.state = 'START';
    this.difficultyKey = 'medium';
    this.diffConfig = CONFIG.DIFFICULTIES.medium;

    // Pilot details & Scores
    this.playerName = StorageManager.getUsername();
    this.score = 0;
    this.credits = 0;
    this.asteroidsDestroyed = 0;
    this.monstersDefeated = 0;
    this.fairiesRescued = 0;
    this.maxComboAchieved = 0;

    // Entities in Infinite World
    this.player = new Player(this.width, this.height);
    this.bullets = [];
    this.asteroids = [];
    this.monsters = [];
    this.fairies = [];
    this.particleManager = new ParticleManager();
    this.shop = new ShopManager(this);

    // Cosmic Grid & Parallax Starfield
    this.stars = [];
    this.initStarfield();

    // Spawning & Timers
    this.lastTime = 0;
    this.lastAsteroidSpawn = 0;
    this.maxWorldAsteroids = 24;

    // Meteor Shower Event System
    this.isMeteorShower = false;
    this.meteorShowerTimer = 0;
    this.nextShowerTime = 0;

    // Combo & Halay Series
    this.comboCount = 0;
    this.lastKillTime = 0;

    // Screen Shake
    this.shakeAmount = 0;

    window.addEventListener('resize', () => this.resizeCanvas());
  }

  resizeCanvas() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (this.camera) this.camera.resize(this.width, this.height);
  }

  initStarfield() {
    this.stars = [];
    const count = 300;
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 4000,
        y: (Math.random() - 0.5) * 4000,
        size: Math.random() * 2.2 + 0.6,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.03 + 0.01
      });
    }
  }

  start(difficultyKey = 'medium', username = 'Maraş Perisi') {
    this.difficultyKey = difficultyKey;
    this.diffConfig = CONFIG.DIFFICULTIES[difficultyKey] || CONFIG.DIFFICULTIES.medium;
    this.playerName = username;
    StorageManager.setUsername(username);

    // Reset statistics
    this.score = 0;
    this.credits = 0;
    this.asteroidsDestroyed = 0;
    this.monstersDefeated = 0;
    this.fairiesRescued = 0;
    this.comboCount = 0;
    this.maxComboAchieved = 0;
    this.lastKillTime = 0;

    // Reset entities
    this.bullets = [];
    this.asteroids = [];
    this.monsters = [];
    this.fairies = [];
    this.particleManager.clear();
    this.player.reset(0, 0, this.diffConfig.startHealth);

    // Initial asteroids around spawn point
    for (let i = 0; i < 9; i++) {
      this.spawnAsteroidAroundPlayer();
    }

    // Schedule first meteor shower
    this.isMeteorShower = false;
    this.meteorShowerTimer = 0;
    this.nextShowerTime = performance.now() + this.diffConfig.showerInterval;

    this.state = 'PLAYING';
    this.lastTime = performance.now();

    // Start Kahramanmaraş Halay Music (Davul & Zurna)
    audio.setIntensity(1);
    audio.startMusic();

    this.updateHUD();
    document.getElementById('hud').classList.remove('hidden');
    if (window.touchController) {
      if (window.touchController.enabled) {
        document.getElementById('mobile-controls').classList.remove('hidden');
      }
      window.touchController.updateAbilityBadge();
    }
    document.getElementById('hud-pilot-name').textContent = this.playerName;
    const diffBadge = document.getElementById('hud-diff-badge');
    diffBadge.textContent = this.diffConfig.name.toUpperCase();
    diffBadge.className = `badge-diff diff-${this.difficultyKey}`;

    document.getElementById('meteor-shower-alert').classList.add('hidden');
  }

  pause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      document.getElementById('screen-pause').classList.remove('hidden');
      document.getElementById('mobile-controls').classList.add('hidden');
    }
  }

  resume() {
    if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTime = performance.now();
      document.getElementById('screen-pause').classList.add('hidden');
      document.getElementById('screen-shop').classList.add('hidden');
      if (window.touchController && window.touchController.enabled) {
        document.getElementById('mobile-controls').classList.remove('hidden');
      }
    }
  }

  gameOver() {
    this.state = 'GAMEOVER';
    audio.stopMusic();
    this.shakeAmount = 25;
    document.getElementById('mobile-controls').classList.add('hidden');

    const topScores = StorageManager.saveHighScore({
      name: this.playerName,
      score: this.score,
      difficulty: this.diffConfig.name,
      asteroids: this.asteroidsDestroyed,
      monsters: this.monstersDefeated,
      fairies: this.fairiesRescued
    });

    document.getElementById('final-score').textContent = this.score.toLocaleString();
    document.getElementById('final-asteroids').textContent = this.asteroidsDestroyed;
    document.getElementById('final-monsters').textContent = this.monstersDefeated;
    document.getElementById('final-fairies').textContent = this.fairiesRescued;

    this.renderLeaderboard('gameover-leaderboard-list', topScores);
    document.getElementById('screen-gameover').classList.remove('hidden');
  }

  renderLeaderboard(containerId, list) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    if (!list || list.length === 0) {
      container.innerHTML = '<li class="empty-notice">Henüz kayıtlı skor bulunmuyor.</li>';
      return;
    }

    list.slice(0, 5).forEach((entry, idx) => {
      const li = document.createElement('li');
      li.className = 'leaderboard-item';
      li.innerHTML = `
        <span class="leaderboard-rank">#${idx + 1}</span>
        <span class="leaderboard-name">${entry.name} <small>(${entry.difficulty})</small></span>
        <span class="leaderboard-score">${entry.score.toLocaleString()} P</span>
      `;
      container.appendChild(li);
    });
  }

  // --- Infinite Space Spawning ---
  spawnAsteroidAroundPlayer(sizeKey = 'LARGE') {
    // Spawn in a ring around the player (between 800 and 1500 distance)
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 700 + 850;
    const x = this.player.x + Math.cos(angle) * distance;
    const y = this.player.y + Math.sin(angle) * distance;

    // Vague drift towards player area
    const driftAngle = Math.atan2(this.player.y - y, this.player.x - x) + (Math.random() - 0.5) * 0.7;
    const speed = Math.random() * (this.diffConfig.maxSpeed - this.diffConfig.minSpeed) + this.diffConfig.minSpeed;
    const vel = { vx: Math.cos(driftAngle) * speed, vy: Math.sin(driftAngle) * speed };

    this.asteroids.push(new Asteroid(x, y, sizeKey, vel));
  }

  triggerEMP() {
    if ((this.player.upgrades.emp || 0) <= 0) return;
    this.player.upgrades.emp--;
    audio.playShockwaveSound();
    this.shakeAmount = 24;

    this.particleManager.createEmpBlast(this.player.x, this.player.y, this.width, this.height);

    // Destroy visible asteroids and monsters
    const toDestroy = this.asteroids.filter(a => Math.hypot(a.x - this.player.x, a.y - this.player.y) < 1400);
    for (const ast of toDestroy) {
      this.destroyAsteroid(ast, true);
    }

    const toKillMonsters = this.monsters.filter(m => Math.hypot(m.x - this.player.x, m.y - this.player.y) < 1400);
    for (const m of toKillMonsters) {
      this.destroyMonster(m);
    }

    this.updateHUD();
    this.shop.renderShopUI();
    if (window.touchController) {
      window.touchController.updateAbilityBadge();
    }
  }

  destroyAsteroid(ast, fromEmp = false) {
    if (ast.isDestroyed) return;
    ast.isDestroyed = true;
    ast.isDead = true;
    ast.isBroken = true;

    this.asteroidsDestroyed++;
    audio.onAsteroidDestroyed();

    // 1. Violent Rock Scattering ("göktaşları kırıldığında etrafa parçaları savrulsun")
    this.particleManager.createRockShatter(ast.x, ast.y, ast.sizeKey);
    audio.playRockExplosion(ast.sizeKey);

    // 2. Halay Combo & Boots Boost Tracker
    const now = performance.now();
    if (now - this.lastKillTime < CONFIG.COMBO.RESET_TIME) {
      this.comboCount++;
    } else {
      this.comboCount = 1;
    }
    this.lastKillTime = now;

    if (this.comboCount > this.maxComboAchieved) {
      this.maxComboAchieved = this.comboCount;
    }

    if (this.comboCount >= CONFIG.COMBO.KILLS_FOR_BOOTS) {
      this.player.activateBootsBoost(CONFIG.COMBO.BOOTS_DURATION);
      audio.playBootsBoostSound();
      audio.setIntensity(2); // Kıvrak halay
    }

    // 3. Score & Credits (Kombo çarpanı bonusu ile birlikte)
    const comboMultiplier = this.comboCount > 1 ? (1 + (this.comboCount - 1) * 0.1) : 1.0;
    const pointsAwarded = Math.round(ast.points * this.diffConfig.scoreMultiplier * comboMultiplier);
    this.score += pointsAwarded;
    this.credits += ast.credits;

    // Uçuşan Skor ve Puan Göstergesi (+Puan)
    this.particleManager.createFloatingText(ast.x, ast.y - 12, `+${ast.credits} P`, '#38bdf8', 15);
    if (this.comboCount > 1) {
      this.particleManager.createFloatingText(ast.x, ast.y - 30, `${this.comboCount}x KOMBO!`, '#ff2a85', 13);
    }

    // 4. Split Asteroids if Large/Medium
    if (ast.sizeKey === 'LARGE') {
      for (let i = 0; i < 2; i++) {
        const splitAngle = Math.random() * Math.PI * 2;
        const splitSpeed = Math.random() * 2.5 + 1.5;
        const vel = { vx: Math.cos(splitAngle) * splitSpeed, vy: Math.sin(splitAngle) * splitSpeed };
        this.asteroids.push(new Asteroid(ast.x, ast.y, 'MEDIUM', vel));
      }
    } else if (ast.sizeKey === 'MEDIUM') {
      for (let i = 0; i < 2; i++) {
        const splitAngle = Math.random() * Math.PI * 2;
        const splitSpeed = Math.random() * 3 + 2;
        const vel = { vx: Math.cos(splitAngle) * splitSpeed, vy: Math.sin(splitAngle) * splitSpeed };
        this.asteroids.push(new Asteroid(ast.x, ast.y, 'SMALL', vel));
      }
    }

    // 5. "ve içinden canavarlar çıkın" -> Spawn Monsters from Broken Asteroids!
    const monsterChance = CONFIG.ASTEROID_SIZES[ast.sizeKey].monsterChance;
    if (Math.random() <= monsterChance) {
      const tier = CONFIG.ASTEROID_SIZES[ast.sizeKey].monsterType;
      this.monsters.push(new Monster(ast.x, ast.y, tier));
      audio.playMonsterSpawn();
    }

    // 6. Cute Pink Fairy Bonus
    if (Math.random() <= 0.4) {
      this.fairies.push(new Fairy(ast.x, ast.y));
    }

    this.updateHUD();
  }

  destroyMonster(monster) {
    if (monster.isDestroyed) return;
    monster.isDestroyed = true;
    monster.isDead = true;
    this.monstersDefeated++;

    // Halay Combo & Boots Boost Tracker
    const now = performance.now();
    if (now - this.lastKillTime < CONFIG.COMBO.RESET_TIME) {
      this.comboCount++;
    } else {
      this.comboCount = 1;
    }
    this.lastKillTime = now;

    if (this.comboCount > this.maxComboAchieved) {
      this.maxComboAchieved = this.comboCount;
    }

    if (this.comboCount >= CONFIG.COMBO.KILLS_FOR_BOOTS) {
      this.player.activateBootsBoost(CONFIG.COMBO.BOOTS_DURATION);
      audio.playBootsBoostSound();
      audio.setIntensity(2);
    }

    const comboMultiplier = this.comboCount > 1 ? (1 + (this.comboCount - 1) * 0.1) : 1.0;
    const pointsAwarded = Math.round(monster.points * this.diffConfig.scoreMultiplier * comboMultiplier);
    this.score += pointsAwarded;
    this.credits += monster.credits;

    this.particleManager.createMonsterDeathSlime(monster.x, monster.y);
    this.particleManager.createFloatingText(monster.x, monster.y - 12, `+${monster.credits} P`, '#facc15', 16);
    if (this.comboCount > 1) {
      this.particleManager.createFloatingText(monster.x, monster.y - 30, `${this.comboCount}x KOMBO!`, '#ff2a85', 13);
    }
    audio.playMonsterDeath();

    // Chance to drop fairy dust healing orb
    if (Math.random() > 0.4) {
      this.fairies.push(new Fairy(monster.x, monster.y));
    }

    this.updateHUD();
  }

  // --- Update Loop ---
  update(deltaMs) {
    if (this.state !== 'PLAYING') return;

    const now = performance.now();

    // 1. Camera follows the flying fairy player
    this.camera.follow(this.player);

    // 2. Combo countdown bar
    const timeSinceKill = now - this.lastKillTime;
    const comboFill = Math.max(0, 1 - (timeSinceKill / CONFIG.COMBO.RESET_TIME));
    const comboBar = document.getElementById('combo-bar-fill');
    if (comboBar) comboBar.style.width = `${comboFill * 100}%`;

    if (timeSinceKill > CONFIG.COMBO.RESET_TIME && this.comboCount > 0) {
      this.comboCount = 0;
      document.getElementById('combo-count').textContent = '0';
      if (!this.isMeteorShower) {
        audio.setIntensity(1); // Normal Maraş Ağırlaması
      }
    }

    // 3. Boots Boost Indicator
    const bootsIndicator = document.getElementById('boots-boost-indicator');
    if (bootsIndicator) {
      if (this.player.bootsBoostActive) bootsIndicator.classList.remove('hidden');
      else bootsIndicator.classList.add('hidden');
    }

    // 4. Meteor Shower Cycle
    const alertEl = document.getElementById('meteor-shower-alert');
    if (!this.isMeteorShower) {
      if (now >= this.nextShowerTime) {
        this.isMeteorShower = true;
        this.meteorShowerTimer = now + this.diffConfig.showerDuration;
        audio.playMeteorShowerAlert();
        audio.setIntensity(3); // Hızlı Maraş Halayı
        if (alertEl) alertEl.classList.remove('hidden');
      }
    } else {
      if (now >= this.meteorShowerTimer) {
        this.isMeteorShower = false;
        this.nextShowerTime = now + this.diffConfig.showerInterval;
        audio.setIntensity(this.player.bootsBoostActive ? 2 : 1);
        if (alertEl) alertEl.classList.add('hidden');
      } else {
        if (now - this.lastAsteroidSpawn >= this.diffConfig.showerSpawnRate) {
          this.lastAsteroidSpawn = now;
          this.spawnAsteroidAroundPlayer(Math.random() > 0.4 ? 'LARGE' : 'MEDIUM');
        }
      }
    }

    // Normal asteroid spawning around player in infinite space
    if (!this.isMeteorShower && now - this.lastAsteroidSpawn >= this.diffConfig.spawnInterval) {
      this.lastAsteroidSpawn = now;
      if (this.asteroids.length < this.maxWorldAsteroids) {
        this.spawnAsteroidAroundPlayer();
      }
    }

    // 5. Update Fairy Player
    this.player.update(this.camera, this.particleManager, deltaMs);

    // Continuous Star Spell shooting with Space / Mouse
    if (this.player.keys.space) {
      const shots = this.player.shoot(now);
      if (shots && shots.length > 0) {
        this.bullets.push(...shots);
        audio.playFairySpell(shots.length > 1);
      }
    }

    // 6. Update Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.update();
      if (b.isDead) {
        this.bullets.splice(i, 1);
      }
    }

    // 7. Update Asteroids & Cull far ones in infinite space
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const ast = this.asteroids[i];
      ast.update();

      const distFromPlayer = Math.hypot(ast.x - this.player.x, ast.y - this.player.y);
      if (ast.isDead || distFromPlayer > 2600) {
        this.asteroids.splice(i, 1);
      }
    }

    // 8. Update Monsters (Chase Fairy)
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      m.update(this.player);

      const dist = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (dist < m.radius + this.player.radius) {
        // Monster touches fairy!
        const fatal = this.player.takeDamage(m.damage * this.diffConfig.damageMultiplier);
        audio.playHitPlayer();
        this.shakeAmount = 14;
        this.updateHUD();

        if (fatal) {
          this.gameOver();
          return;
        }
      }

      if (m.isDead || dist > 2600) {
        this.monsters.splice(i, 1);
      }
    }

    // 9. Update Fairies
    const magnetRadius = (this.player.upgrades.magnet || 0) * CONFIG.UPGRADES.magnet.radiusPerLevel;
    for (let i = this.fairies.length - 1; i >= 0; i--) {
      const f = this.fairies[i];
      f.update(this.player, magnetRadius);

      const dist = Math.hypot(f.x - this.player.x, f.y - this.player.y);
      if (!f.collected && dist < f.radius + this.player.radius) {
        f.collected = true;
        this.fairiesRescued++;
        this.score += f.points;
        this.credits += f.credits;
        this.player.heal(f.healAmount);
        audio.playFairySound();

        this.particleManager.createFloatingText(f.x, f.y - 12, `+${f.credits} P`, '#ff70a6', 16);
        for (let k = 0; k < 12; k++) {
          this.particleManager.createFairyDust(f.x, f.y);
        }
        this.updateHUD();
      }

      if (f.isDead()) {
        this.fairies.splice(i, 1);
      }
    }

    // 10. Bullets vs Asteroids
    for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
      const b = this.bullets[bi];
      let bulletHit = false;

      // Check vs Asteroids
      for (let ai = this.asteroids.length - 1; ai >= 0; ai--) {
        const ast = this.asteroids[ai];
        if (ast.isDestroyed || ast.isDead) continue;
        const dist = Math.hypot(b.x - ast.x, b.y - ast.y);
        if (dist < b.radius + ast.radius) {
          b.isDead = true;
          bulletHit = true;
          const killed = ast.takeDamage(b.damage);
          if (killed) {
            this.destroyAsteroid(ast);
          }
          break;
        }
      }

      if (bulletHit) {
        this.bullets.splice(bi, 1);
        continue;
      }

      // Check vs Monsters
      for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
        const m = this.monsters[mi];
        if (m.isDestroyed || m.isDead) continue;
        const dist = Math.hypot(b.x - m.x, b.y - m.y);
        if (dist < b.radius + m.radius) {
          b.isDead = true;
          this.bullets.splice(bi, 1);
          const killed = m.takeDamage(b.damage);
          if (killed) {
            this.destroyMonster(m);
          }
          break;
        }
      }
    }

    // 11. Asteroids vs Fairy Player
    for (let i = 0; i < this.asteroids.length; i++) {
      const ast = this.asteroids[i];
      if (ast.isDestroyed || ast.isDead) continue;
      const dist = Math.hypot(ast.x - this.player.x, ast.y - this.player.y);
      if (dist < ast.radius + this.player.radius) {
        const damage = Math.round(ast.radius * 0.7 * this.diffConfig.damageMultiplier);
        const fatal = this.player.takeDamage(damage);
        audio.playHitPlayer();
        this.shakeAmount = 14;
        this.updateHUD();

        if (fatal) {
          this.gameOver();
          return;
        }
      }
    }

    // 12. Update Particles
    this.particleManager.update();

    if (this.shakeAmount > 0) {
      this.shakeAmount *= 0.9;
      if (this.shakeAmount < 0.2) this.shakeAmount = 0;
    }

    // Update Coordinates HUD
    const coordsEl = document.getElementById('hud-coords');
    if (coordsEl) {
      coordsEl.textContent = `X: ${Math.round(this.player.x)}, Y: ${Math.round(this.player.y)}`;
    }

    const monstersEl = document.getElementById('hud-monsters');
    if (monstersEl) {
      monstersEl.textContent = this.monsters.length.toString();
    }
  }

  updateHUD() {
    const scoreEl = document.getElementById('hud-score');
    if (scoreEl) scoreEl.textContent = this.score.toLocaleString();

    const creditsEl = document.getElementById('hud-credits');
    if (creditsEl) creditsEl.textContent = `${this.credits.toLocaleString()} P`;

    const shopCredits = document.getElementById('shop-credits-display');
    if (shopCredits) shopCredits.textContent = `${this.credits.toLocaleString()} P`;

    const comboEl = document.getElementById('combo-count');
    if (comboEl) comboEl.textContent = this.comboCount.toString();

    const healthPct = Math.max(0, Math.min(100, (this.player.health / this.player.maxHealth) * 100));
    const healthFill = document.getElementById('health-bar-fill');
    const healthText = document.getElementById('hud-health-text');
    if (healthFill) {
      healthFill.style.width = `${healthPct}%`;
      if (healthPct > 50) healthFill.style.background = 'linear-gradient(90deg, #10b981, #22c55e)';
      else if (healthPct > 25) healthFill.style.background = 'linear-gradient(90deg, #f59e0b, #eab308)';
      else healthFill.style.background = 'linear-gradient(90deg, #ef4444, #dc2626)';
    }
    if (healthText) {
      healthText.textContent = `${Math.round(this.player.health)} HP`;
    }
  }

  // --- Draw Loop ---
  draw() {
    this.ctx.save();

    // Clear Screen
    this.ctx.fillStyle = '#030712';
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Apply Screen Shake
    if (this.shakeAmount > 0) {
      const ox = (Math.random() - 0.5) * this.shakeAmount;
      const oy = (Math.random() - 0.5) * this.shakeAmount;
      this.ctx.translate(ox, oy);
    }

    // 1. Draw Infinite Cosmic Coordinate Grid
    this.drawCosmicGrid();

    // 2. Camera Transform to World Coordinates
    this.ctx.save();
    this.ctx.translate(-this.camera.x, -this.camera.y);

    // Parallax Starfield
    for (const s of this.stars) {
      // Repeat stars infinitely around camera
      const sx = ((s.x - this.camera.x * 0.3) % 3000 + 3000) % 3000 + this.camera.x - 1500;
      const sy = ((s.y - this.camera.y * 0.3) % 3000 + 3000) % 3000 + this.camera.y - 1500;
      this.ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
      this.ctx.beginPath();
      this.ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Atmospheric Meteor Shower Tint
    if (this.isMeteorShower) {
      const pulse = (Math.sin(performance.now() * 0.005) + 1) * 0.5;
      this.ctx.fillStyle = `rgba(239, 68, 68, ${0.05 + pulse * 0.05})`;
      this.ctx.fillRect(this.camera.x, this.camera.y, this.width, this.height);
    }

    // Draw Particles & Shockwaves
    this.particleManager.draw(this.ctx);

    // Draw Fairies
    for (const f of this.fairies) {
      if (this.camera.isVisible(f.x, f.y, 40)) {
        f.draw(this.ctx);
      }
    }

    // Draw Asteroids
    for (const ast of this.asteroids) {
      if (this.camera.isVisible(ast.x, ast.y, ast.radius + 20)) {
        ast.draw(this.ctx);
      }
    }

    // Draw Monsters
    for (const m of this.monsters) {
      if (this.camera.isVisible(m.x, m.y, m.radius + 30)) {
        m.draw(this.ctx);
      }
    }

    // Draw Fairy Starlight Bullets
    for (const b of this.bullets) {
      if (this.camera.isVisible(b.x, b.y, 30)) {
        b.draw(this.ctx);
      }
    }

    // Draw Flying Fairy Player
    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      this.player.draw(this.ctx);
    }

    this.ctx.restore(); // Restore camera transform

    // 3. Draw HUD Radar / Minimap
    this.drawRadar();

    this.ctx.restore();
  }

  drawCosmicGrid() {
    const gridSize = 160;
    const startX = -((this.camera.x) % gridSize);
    const startY = -((this.camera.y) % gridSize);

    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.035)';
    this.ctx.lineWidth = 1;

    this.ctx.beginPath();
    for (let x = startX; x < this.width; x += gridSize) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
    }
    for (let y = startY; y < this.height; y += gridSize) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
    }
    this.ctx.stroke();
  }

  drawRadar() {
    if (!this.radarCtx || !this.radarCanvas) return;
    const rctx = this.radarCtx;
    const rw = this.radarCanvas.width;
    const rh = this.radarCanvas.height;
    const cx = rw / 2;
    const cy = rh / 2;
    const radarRange = 1600; // World distance mapped to radar radius

    rctx.clearRect(0, 0, rw, rh);

    // Radar Circles & Cross
    rctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    rctx.lineWidth = 1;

    rctx.beginPath();
    rctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    rctx.arc(cx, cy, (cx - 2) * 0.5, 0, Math.PI * 2);
    rctx.stroke();

    rctx.beginPath();
    rctx.moveTo(cx, 2); rctx.lineTo(cx, rh - 2);
    rctx.moveTo(2, cy); rctx.lineTo(rw - 2, cy);
    rctx.stroke();

    // Radar Sweep Line
    const sweepAngle = (performance.now() * 0.003) % (Math.PI * 2);
    rctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
    rctx.beginPath();
    rctx.moveTo(cx, cy);
    rctx.lineTo(cx + Math.cos(sweepAngle) * cx, cy + Math.sin(sweepAngle) * cy);
    rctx.stroke();

    // Asteroids Blips (Cyan)
    rctx.fillStyle = '#38bdf8';
    for (const ast of this.asteroids) {
      const dx = ast.x - this.player.x;
      const dy = ast.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < radarRange) {
        const rx = cx + (dx / radarRange) * (cx - 4);
        const ry = cy + (dy / radarRange) * (cy - 4);
        rctx.beginPath();
        rctx.arc(rx, ry, 2, 0, Math.PI * 2);
        rctx.fill();
      }
    }

    // Monsters Blips (Pulsing Red)
    rctx.fillStyle = '#ef4444';
    for (const m of this.monsters) {
      const dx = m.x - this.player.x;
      const dy = m.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < radarRange) {
        const rx = cx + (dx / radarRange) * (cx - 4);
        const ry = cy + (dy / radarRange) * (cy - 4);
        rctx.beginPath();
        rctx.arc(rx, ry, 3, 0, Math.PI * 2);
        rctx.fill();
      }
    }

    // Fairy Player (Glowing Pink Center)
    rctx.fillStyle = '#ff2a85';
    rctx.shadowColor = '#ff2a85';
    rctx.shadowBlur = 6;
    rctx.beginPath();
    rctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    rctx.fill();
    rctx.shadowBlur = 0;
  }

  // --- Main Animation Frame ---
  loop(timestamp) {
    if (!this.lastTime) this.lastTime = timestamp;
    const deltaMs = Math.min(100, timestamp - this.lastTime);
    this.lastTime = timestamp;

    if (this.state === 'PLAYING') {
      this.update(deltaMs);
    }

    this.draw();

    requestAnimationFrame((t) => this.loop(t));
  }
}
