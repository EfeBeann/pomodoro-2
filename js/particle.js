/**
 * Enhanced Particle & Fragment Shatter Engine
 * Shards scatter outward with high velocity and rotation when asteroids are broken.
 */
class Particle {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.vx = options.vx || (Math.random() - 0.5) * 6;
    this.vy = options.vy || (Math.random() - 0.5) * 6;
    this.radius = options.radius || Math.random() * 3 + 1.5;
    this.color = options.color || '#ff2a85';
    this.alpha = 1;
    this.decay = options.decay || Math.random() * 0.02 + 0.015;
    this.friction = options.friction || 0.96;
    this.isShard = options.isShard || false;
    this.angle = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.35; // Fast rotational spin
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.angle += this.rotSpeed;
    this.alpha -= this.decay;
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.translate(this.x, this.y);

    if (this.isShard) {
      // Rotating jagged pink rock shard chunk
      ctx.rotate(this.angle);
      ctx.fillStyle = this.color;
      ctx.shadowColor = '#ff2a85';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-this.radius * 1.2, -this.radius * 0.8);
      ctx.lineTo(this.radius * 1.8, -this.radius * 0.2);
      ctx.lineTo(this.radius * 0.8, this.radius * 1.2);
      ctx.lineTo(-this.radius * 0.6, this.radius);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

class Shockwave {
  constructor(x, y, maxRadius = 100, color = '#ff2a85', duration = 26) {
    this.x = x;
    this.y = y;
    this.radius = 2;
    this.maxRadius = maxRadius;
    this.color = color;
    this.alpha = 1;
    this.duration = duration;
    this.step = 0;
  }

  update() {
    this.step++;
    const progress = this.step / this.duration;
    this.radius = this.maxRadius * Math.sin((progress * Math.PI) / 2);
    this.alpha = 1 - progress;
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.strokeStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = Math.max(1, 4 * (1 - this.step / this.duration));
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  isDead() {
    return this.step >= this.duration;
  }
}

class FloatingText {
  constructor(x, y, text, color = '#facc15', fontSize = 16) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
    this.alpha = 1;
    this.vy = -1.6;
    this.lifespan = 42;
    this.age = 0;
  }

  update() {
    this.age++;
    this.y += this.vy;
    this.vy *= 0.96;
    if (this.age > 20) {
      this.alpha = Math.max(0, 1 - (this.age - 20) / 22);
    }
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.font = `bold ${this.fontSize}px 'Orbitron', -apple-system, sans-serif`;
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 8;
    ctx.textAlign = 'center';
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }

  isDead() {
    return this.age >= this.lifespan;
  }
}

class ParticleManager {
  constructor() {
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
  }

  createFloatingText(x, y, text, color = '#facc15', fontSize = 16) {
    this.floatingTexts.push(new FloatingText(x, y, text, color, fontSize));
  }

  createRockShatter(x, y, size = 'MEDIUM') {
    // "göktaşları kırıldığında etrafa parçaları savrulsun"
    const count = size === 'LARGE' ? 48 : (size === 'MEDIUM' ? 32 : 20);
    const pinkPalettes = ['#ff2a85', '#ff70a6', '#f472b6', '#ffffff', '#fb7185', '#e879f9'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      // High scattering explosion velocity!
      const speed = Math.random() * (size === 'LARGE' ? 14 : 11) + 3;
      const color = pinkPalettes[Math.floor(Math.random() * pinkPalettes.length)];

      this.particles.push(new Particle(x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 5 + 2.5,
        color: color,
        isShard: Math.random() > 0.25, // Mostly sharp rock shards
        decay: Math.random() * 0.018 + 0.012,
        friction: 0.95
      }));
    }

    const maxR = size === 'LARGE' ? 140 : (size === 'MEDIUM' ? 95 : 65);
    this.shockwaves.push(new Shockwave(x, y, maxR, '#ff2a85', 28));
  }

  createMonsterDeathSlime(x, y) {
    const count = 28;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      this.particles.push(new Particle(x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 4 + 2,
        color: Math.random() > 0.4 ? '#ef4444' : '#a855f7',
        decay: 0.025,
        friction: 0.94
      }));
    }
  }

  createFairyFlightSpark(x, y, angle, isBoots = false) {
    const spread = (Math.random() - 0.5) * 0.8;
    const speed = -(Math.random() * 3 + 1.5);
    const cos = Math.cos(angle + spread);
    const sin = Math.sin(angle + spread);

    this.particles.push(new Particle(x, y, {
      vx: cos * speed,
      vy: sin * speed,
      radius: isBoots ? Math.random() * 3.5 + 2 : Math.random() * 2.5 + 1,
      color: isBoots ? '#facc15' : (Math.random() > 0.5 ? '#f472b6' : '#ffffff'),
      decay: 0.04,
      friction: 0.92
    }));
  }

  createFairyDust(x, y) {
    this.particles.push(new Particle(x, y, {
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      radius: Math.random() * 3 + 1.2,
      color: Math.random() > 0.5 ? '#f472b6' : '#ffffff',
      decay: 0.03,
      friction: 0.98
    }));
  }

  createEmpBlast(cx, cy, width, height) {
    const maxRadius = Math.max(width, height);
    this.shockwaves.push(new Shockwave(cx, cy, maxRadius, '#00f0ff', 40));
    this.shockwaves.push(new Shockwave(cx, cy, maxRadius * 0.8, '#ff2a85', 35));

    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 14 + 3;
      this.particles.push(new Particle(cx, cy, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 3.5 + 2,
        color: Math.random() > 0.5 ? '#00f0ff' : '#ff2a85',
        decay: 0.018
      }));
    }
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (this.particles[i].alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].update();
      if (this.shockwaves[i].isDead()) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].update();
      if (this.floatingTexts[i].isDead()) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.shockwaves.length; i++) {
      this.shockwaves[i].draw(ctx);
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].draw(ctx);
    }
    for (let i = 0; i < this.floatingTexts.length; i++) {
      this.floatingTexts[i].draw(ctx);
    }
  }

  clear() {
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
  }
}
