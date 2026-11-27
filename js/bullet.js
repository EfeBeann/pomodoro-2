/**
 * Fairy Starlight Spell Entity ("Peri Yıldız Sihri")
 * Fired by the Fairy player. Radiant glowing magical stars with spinning sparkles.
 */
class Bullet {
  constructor(x, y, angle, options = {}) {
    this.x = x;
    this.y = y;
    this.speed = options.speed || 13;
    this.angle = angle;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.radius = options.radius || 4.5;
    this.color = options.color || '#ff2a85';
    this.glowColor = options.glowColor || '#ff70a6';
    this.damage = options.damage || 1;
    this.life = 0;
    this.maxLife = 95;
    this.isDead = false;
    this.rotation = Math.random() * Math.PI * 2;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.rotation += 0.25;
    this.life++;

    if (this.life >= this.maxLife) {
      this.isDead = true;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    // Glowing Star Shape
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = this.glowColor;
    ctx.shadowBlur = 16;

    // Draw 4-point magical starlight
    ctx.beginPath();
    const spikes = 4;
    const outerR = this.radius * 2.2;
    const innerR = this.radius * 0.7;

    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();

    // Radiant Color Core
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
