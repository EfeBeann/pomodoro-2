/**
 * Asteroid Entity
 * Organic rocky polygon. When broken, turns vibrant pink,
 * shatters violently with flying fragments, and releases monsters!
 */
class Asteroid {
  constructor(x, y, sizeKey = 'LARGE', velocity = null) {
    this.sizeKey = sizeKey;
    this.config = CONFIG.ASTEROID_SIZES[sizeKey];
    this.x = x;
    this.y = y;
    this.radius = this.config.radius;
    this.hp = this.config.hp;
    this.maxHp = this.config.hp;
    this.points = this.config.points;
    this.credits = this.config.credits;
    this.isDead = false;

    if (velocity) {
      this.vx = velocity.vx;
      this.vy = velocity.vy;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.8 + 0.8;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
    }

    this.angle = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.035;

    // Pink flash on damage and break
    this.pinkFlashTimer = 0;
    this.isBroken = false;

    // Procedural Jagged Shape
    this.vertices = [];
    const numPoints = Math.floor(Math.random() * 4) + (sizeKey === 'LARGE' ? 10 : 8);
    for (let i = 0; i < numPoints; i++) {
      const a = (i / numPoints) * Math.PI * 2;
      const variation = 0.75 + Math.random() * 0.5;
      this.vertices.push({
        x: Math.cos(a) * this.radius * variation,
        y: Math.sin(a) * this.radius * variation
      });
    }

    // Rocky crater details
    this.craters = [];
    const craterCount = sizeKey === 'LARGE' ? 3 : (sizeKey === 'MEDIUM' ? 2 : 1);
    for (let i = 0; i < craterCount; i++) {
      this.craters.push({
        x: (Math.random() - 0.5) * this.radius * 0.9,
        y: (Math.random() - 0.5) * this.radius * 0.9,
        r: Math.random() * (this.radius * 0.22) + 3
      });
    }
  }

  takeDamage(amount = 1) {
    this.hp -= amount;
    this.pinkFlashTimer = 10;

    if (this.hp <= 0) {
      this.isBroken = true;
      return true;
    }
    return false;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.angle += this.rotationSpeed;

    if (this.pinkFlashTimer > 0) {
      this.pinkFlashTimer--;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const isFlashingPink = this.pinkFlashTimer > 0 || this.isBroken;

    let fillColor = '#334155';
    let strokeColor = '#64748b';
    let craterColor = '#1e293b';
    let glowColor = 'rgba(56, 189, 248, 0.2)';
    let glowBlur = 6;

    if (isFlashingPink) {
      fillColor = '#ff2a85';
      strokeColor = '#ffffff';
      craterColor = '#be185d';
      glowColor = '#ff2a85';
      glowBlur = 20;
    }

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = isFlashingPink ? 2.5 : 1.8;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glowBlur;

    ctx.beginPath();
    ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
    for (let i = 1; i < this.vertices.length; i++) {
      ctx.lineTo(this.vertices[i].x, this.vertices[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = craterColor;
    ctx.shadowBlur = 0;
    for (const c of this.craters) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isFlashingPink ? '#ff70a6' : '#475569';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (this.hp < this.maxHp && this.maxHp > 1) {
      ctx.strokeStyle = isFlashingPink ? '#ffffff' : '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const pct = this.hp / this.maxHp;
      ctx.arc(0, 0, this.radius + 5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct));
      ctx.stroke();
    }

    ctx.restore();
  }
}
