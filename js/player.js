/**
 * Flying Fairy Player ("Uçan Kozmik Peri")
 * The player controls a majestic, luminous fairy gliding through infinite space!
 * WASD moves and flies, Spacebar shoots radiant starlight fairy spells.
 */
class Player {
  constructor(canvasWidth, canvasHeight) {
    this.x = 0; // World coordinates
    this.y = 0;
    this.radius = 16;
    this.angle = -Math.PI / 2;

    // Flight Physics
    this.vx = 0;
    this.vy = 0;
    this.baseMaxSpeed = 6.0;
    this.maxSpeed = 6.0;
    this.baseAcceleration = 0.32;
    this.acceleration = 0.32;
    this.friction = 0.955;

    // Health & Shields
    this.maxHealth = 100;
    this.health = 100;
    this.isInvulnerable = false;
    this.invulnerableTimer = 0;

    // Upgrades
    this.upgrades = {
      speed: 1,
      firerate: 1,
      multishot: 1,
      magnet: 0,
      emp: 1
    };

    // Shooting
    this.baseShootCooldown = 240;
    this.shootCooldown = 240;
    this.lastShotTime = 0;

    // Boots Boost Mode (Halay Başı Coşkusu)
    this.bootsBoostActive = false;
    this.bootsBoostTimer = 0;

    // Mouse & Touch Joystick Controls
    this.mouseTarget = null; // Screen coords
    this.joystickVector = { x: 0, y: 0 }; // Mobile touch vector

    // Keyboard states
    this.keys = {
      w: false,
      s: false,
      a: false,
      d: false,
      space: false
    };

    // Wing flap & flight animation
    this.wingAnim = 0;
    this.flightTime = 0;
  }

  reset(startX = 0, startY = 0, startHealth = 100) {
    this.x = startX;
    this.y = startY;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.maxHealth = startHealth;
    this.health = startHealth;
    this.isInvulnerable = true;
    this.invulnerableTimer = 120;
    this.bootsBoostActive = false;
    this.bootsBoostTimer = 0;
    this.applyUpgrades();
  }

  applyUpgrades() {
    const speedBonus = (this.upgrades.speed - 1) * CONFIG.UPGRADES.speed.bonusPerLevel;
    this.baseMaxSpeed = 6.0 + speedBonus;
    this.baseAcceleration = 0.32 + speedBonus * 0.05;

    const rateDiscount = (this.upgrades.firerate - 1) * CONFIG.UPGRADES.firerate.bonusPerLevel;
    this.baseShootCooldown = Math.max(75, 240 - rateDiscount);

    this.recalculateStats();
  }

  recalculateStats() {
    if (this.bootsBoostActive) {
      this.maxSpeed = this.baseMaxSpeed * CONFIG.COMBO.SPEED_MULTIPLIER;
      this.acceleration = this.baseAcceleration * 1.5;
      this.shootCooldown = this.baseShootCooldown / CONFIG.COMBO.FIRE_RATE_MULTIPLIER;
    } else {
      this.maxSpeed = this.baseMaxSpeed;
      this.acceleration = this.baseAcceleration;
      this.shootCooldown = this.baseShootCooldown;
    }
  }

  activateBootsBoost(durationMs = CONFIG.COMBO.BOOTS_DURATION) {
    this.bootsBoostActive = true;
    this.bootsBoostTimer = durationMs;
    this.recalculateStats();
  }

  takeDamage(amount) {
    if (this.isInvulnerable) return false;

    this.health -= amount;
    this.isInvulnerable = true;
    this.invulnerableTimer = 60;
    if (this.health <= 0) {
      this.health = 0;
      return true;
    }
    return false;
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  update(camera, particleManager, deltaMs) {
    this.flightTime += 0.05;

    // Boots Boost timer
    if (this.bootsBoostActive) {
      this.bootsBoostTimer -= deltaMs;
      if (this.bootsBoostTimer <= 0) {
        this.bootsBoostActive = false;
        this.recalculateStats();
      }
    }

    // Invulnerability timer
    if (this.isInvulnerable) {
      this.invulnerableTimer--;
      if (this.invulnerableTimer <= 0) {
        this.isInvulnerable = false;
      }
    }

    // WASD & Mobile Touch Joystick Flight Physics
    let isMoving = false;
    let moveX = 0;
    let moveY = 0;

    if (this.keys.w) moveY -= 1;
    if (this.keys.s) moveY += 1;
    if (this.keys.a) moveX -= 1;
    if (this.keys.d) moveX += 1;

    // Mobile Virtual Joystick input
    if (this.joystickVector && (Math.abs(this.joystickVector.x) > 0.08 || Math.abs(this.joystickVector.y) > 0.08)) {
      moveX += this.joystickVector.x;
      moveY += this.joystickVector.y;
    }

    const isUsingJoystick = this.joystickVector && (Math.abs(this.joystickVector.x) > 0.08 || Math.abs(this.joystickVector.y) > 0.08);

    if (moveX !== 0 || moveY !== 0) {
      isMoving = true;
      const len = Math.hypot(moveX, moveY);

      if (!this.mouseTarget || isUsingJoystick) {
        const targetAngle = Math.atan2(moveY, moveX);
        let diff = targetAngle - this.angle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        this.angle += diff * 0.22;
      }

      this.vx += (moveX / len) * this.acceleration;
      this.vy += (moveY / len) * this.acceleration;

      // Emit fairy sparkle dust trail behind flying fairy
      const backX = this.x - Math.cos(this.angle) * this.radius;
      const backY = this.y - Math.sin(this.angle) * this.radius;
      particleManager.createFairyFlightSpark(backX, backY, this.angle, this.bootsBoostActive);
    }

    // Aim towards mouse if mouse is used and not actively steering via joystick
    if (this.mouseTarget && camera && !isUsingJoystick) {
      const screenPos = camera.toScreen(this.x, this.y);
      const targetAngle = Math.atan2(this.mouseTarget.y - screenPos.y, this.mouseTarget.x - screenPos.x);
      let diff = targetAngle - this.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.angle += diff * 0.28;
    }

    // Clamp flight speed
    const currentSpeed = Math.hypot(this.vx, this.vy);
    if (currentSpeed > this.maxSpeed) {
      this.vx = (this.vx / currentSpeed) * this.maxSpeed;
      this.vy = (this.vy / currentSpeed) * this.maxSpeed;
    }

    // Move in infinite space
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= this.friction;
    this.vy *= this.friction;

    // Wing flap animation (flaps faster when flying actively)
    this.wingAnim += isMoving ? 0.35 : 0.16;
  }

  canShoot(now) {
    return now - this.lastShotTime >= this.shootCooldown;
  }

  shoot(now) {
    if (!this.canShoot(now)) return null;
    this.lastShotTime = now;

    const bullets = [];
    const wandTipX = this.x + Math.cos(this.angle) * (this.radius + 8);
    const wandTipY = this.y + Math.sin(this.angle) * (this.radius + 8);
    const spellSpeed = this.bootsBoostActive ? 16 : 13;

    const shotLevel = this.upgrades.multishot;

    if (shotLevel === 1) {
      bullets.push(new Bullet(wandTipX, wandTipY, this.angle, { speed: spellSpeed }));
    } else if (shotLevel === 2) {
      const perpX = Math.cos(this.angle + Math.PI / 2) * 9;
      const perpY = Math.sin(this.angle + Math.PI / 2) * 9;
      bullets.push(new Bullet(wandTipX + perpX, wandTipY + perpY, this.angle, { speed: spellSpeed }));
      bullets.push(new Bullet(wandTipX - perpX, wandTipY - perpY, this.angle, { speed: spellSpeed }));
    } else {
      bullets.push(new Bullet(wandTipX, wandTipY, this.angle, { speed: spellSpeed }));
      bullets.push(new Bullet(wandTipX, wandTipY, this.angle - 0.2, { speed: spellSpeed, color: '#facc15' }));
      bullets.push(new Bullet(wandTipX, wandTipY, this.angle + 0.2, { speed: spellSpeed, color: '#facc15' }));
    }

    return bullets;
  }

  draw(ctx) {
    // If invulnerable, flicker
    if (this.isInvulnerable && Math.floor(this.invulnerableTimer / 4) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const wingFlap = Math.sin(this.wingAnim) * 0.45;

    // 1. Boots Boost Halay Başı Golden Aura
    if (this.bootsBoostActive) {
      ctx.strokeStyle = '#facc15';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 24;
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 15, 0, Math.PI * 2);
      ctx.stroke();

      // Golden Halo above fairy head
      ctx.strokeStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(-this.radius * 0.2, 0, 9, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Translucent Iridescent Fairy Wings (Left & Right)
    ctx.fillStyle = this.bootsBoostActive ? 'rgba(254, 240, 138, 0.85)' : 'rgba(244, 114, 182, 0.8)';
    ctx.strokeStyle = this.bootsBoostActive ? '#facc15' : '#ff2a85';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 12;

    // Left Wings
    ctx.save();
    ctx.rotate(-0.4 + wingFlap);
    ctx.beginPath();
    ctx.ellipse(-12, -14, 16, 8, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Lower left secondary wing
    ctx.beginPath();
    ctx.ellipse(-10, 0, 10, 5, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Right Wings
    ctx.save();
    ctx.rotate(0.4 - wingFlap);
    ctx.beginPath();
    ctx.ellipse(-12, 14, 16, 8, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Lower right secondary wing
    ctx.beginPath();
    ctx.ellipse(-10, 0, 10, 5, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Fairy Flowing Gown & Body
    ctx.fillStyle = this.bootsBoostActive ? '#fef08a' : '#ff70a6';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(8, 0);                 // Chest/hands
    ctx.lineTo(-8, -this.radius * 0.6); // Left hip/dress
    ctx.lineTo(-this.radius * 1.2, 0);  // Flowing dress tail
    ctx.lineTo(-8, this.radius * 0.6);  // Right hip/dress
    ctx.closePath();
    ctx.fill();

    // 4. Fairy Head & Hair
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(3, 0, 5, 0, Math.PI * 2); // Head
    ctx.fill();

    // Golden/Pink Flowing Hair trailing back
    ctx.fillStyle = this.bootsBoostActive ? '#facc15' : '#fb7185';
    ctx.beginPath();
    ctx.moveTo(-1, -4);
    ctx.quadraticCurveTo(-14, -8, -18, -2);
    ctx.lineTo(-4, 0);
    ctx.quadraticCurveTo(-14, 8, -18, 2);
    ctx.lineTo(-1, 4);
    ctx.closePath();
    ctx.fill();

    // 5. Magic Star Wand in Hands (aims forward)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(16, 4);
    ctx.stroke();

    // Wand Star Crystal
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(17, 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // 6. Protective Celestial Shield Aura
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
