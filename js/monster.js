/**
 * Cosmic Monster Entity ("Göktaşı Canavarı")
 * Emerges from shattered asteroids!
 * Menacing alien with glowing red/purple eyes, tentacles, undulating form.
 * Actively chases and attacks the flying Fairy player.
 */
class Monster {
  constructor(x, y, tier = 'NORMAL') {
    this.x = x;
    this.y = y;
    this.tier = tier; // 'NORMAL', 'ELITE'
    this.radius = tier === 'ELITE' ? 24 : 17;
    this.maxHp = tier === 'ELITE' ? 4 : 2;
    this.hp = this.maxHp;
    this.speed = tier === 'ELITE' ? 2.6 : 2.1;
    this.damage = tier === 'ELITE' ? 25 : 15;
    this.points = tier === 'ELITE' ? 300 : 150;
    this.credits = tier === 'ELITE' ? 120 : 60;
    this.isDead = false;

    // Movement & physics
    this.vx = (Math.random() - 0.5) * 4;
    this.vy = (Math.random() - 0.5) * 4;
    this.angle = Math.random() * Math.PI * 2;

    // Animation properties
    this.animTime = Math.random() * 100;
    this.tentacleCount = tier === 'ELITE' ? 6 : 4;
    this.color = tier === 'ELITE' ? '#9333ea' : '#dc2626';
    this.eyeColor = '#facc15';
    this.hitFlash = 0;
  }

  takeDamage(amount = 1) {
    this.hp -= amount;
    this.hitFlash = 8;
    if (this.hp <= 0) {
      return true;
    }
    return false;
  }

  update(player) {
    this.animTime += 0.08;

    if (this.hitFlash > 0) this.hitFlash--;

    // Chase the flying fairy player
    if (player) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 1) {
        const targetAngle = Math.atan2(dy, dx);
        this.angle = targetAngle;

        // Acceleration towards player
        const accel = 0.14;
        this.vx += (dx / dist) * accel;
        this.vy += (dy / dist) * accel;
      }
    }

    // Clamp monster speed
    const currentSpeed = Math.hypot(this.vx, this.vy);
    if (currentSpeed > this.speed) {
      this.vx = (this.vx / currentSpeed) * this.speed;
      this.vy = (this.vy / currentSpeed) * this.speed;
    }

    this.x += this.vx;
    this.y += this.vy;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const isHit = this.hitFlash > 0;

    // 1. Undulating Alien Tentacles
    ctx.strokeStyle = isHit ? '#ffffff' : (this.tier === 'ELITE' ? '#a855f7' : '#ef4444');
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    for (let i = 0; i < this.tentacleCount; i++) {
      const tentacleAngle = (i / this.tentacleCount) * Math.PI * 2;
      const wave = Math.sin(this.animTime * 3 + i) * 6;
      const startX = Math.cos(tentacleAngle) * (this.radius * 0.7);
      const startY = Math.sin(tentacleAngle) * (this.radius * 0.7);
      const endX = Math.cos(tentacleAngle) * (this.radius * 1.5) + wave;
      const endY = Math.sin(tentacleAngle) * (this.radius * 1.5) + wave;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(startX * 1.3, startY * 1.3 + wave, endX, endY);
      ctx.stroke();
    }

    // 2. Monster Body (Spiky / Blob Core)
    ctx.fillStyle = isHit ? '#ffffff' : this.color;
    ctx.shadowColor = this.tier === 'ELITE' ? '#c084fc' : '#f87171';
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // 3. Glowing Menacing Eyes
    ctx.fillStyle = this.eyeColor;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 8;

    // Left Eye
    ctx.beginPath();
    ctx.ellipse(this.radius * 0.4, -this.radius * 0.35, 3.5, 2.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Right Eye
    ctx.beginPath();
    ctx.ellipse(this.radius * 0.4, this.radius * 0.35, 3.5, 2.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Pupils
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(this.radius * 0.45, -this.radius * 0.35, 1.2, 0, Math.PI * 2);
    ctx.arc(this.radius * 0.45, this.radius * 0.35, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // 4. Sharp Teeth / Maw
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.6, -4);
    ctx.lineTo(this.radius * 0.75, 0);
    ctx.lineTo(this.radius * 0.6, 4);
    ctx.closePath();
    ctx.fill();

    // HP Bar above monster if damaged
    if (this.hp < this.maxHp) {
      ctx.restore();
      ctx.save();
      ctx.translate(this.x, this.y - this.radius - 12);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(-15, 0, 30, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-15, 0, 30 * (this.hp / this.maxHp), 4);
    }

    ctx.restore();
  }
}
