/**
 * Little Pink Fairy Entity ("Küçük Pembe Peri")
 * Released from inside broken asteroids!
 * Flutters with flapping translucent wings, emits sparkling dust,
 * awards bonus points & shields when collected by the pilot.
 */
class Fairy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 1.5;
    this.vy = (Math.random() - 0.5) * 1.5 - 0.5; // Slight upward buoyancy
    this.radius = 12;
    this.time = Math.random() * 100;
    this.wingSpeed = 0.28;
    this.collected = false;
    this.lifespan = 900; // ~15 seconds on screen before fading softly
    this.age = 0;
    this.alpha = 1;
    this.points = 120;
    this.credits = 80;
    this.healAmount = 15;
  }

  update(player, magnetRadius = 0) {
    this.age++;
    this.time += this.wingSpeed;

    // Gentle floating wave motion
    this.x += this.vx + Math.cos(this.time * 0.4) * 0.4;
    this.y += this.vy + Math.sin(this.time * 0.6) * 0.5;

    // Magnet Attraction towards Player
    if (player && magnetRadius > 0) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRadius) {
        const pull = 1 - (dist / magnetRadius);
        const speed = 4.5 * pull;
        this.vx += (dx / dist) * speed * 0.2;
        this.vy += (dy / dist) * speed * 0.2;
      }
    }

    // Dampen velocity
    this.vx *= 0.96;
    this.vy *= 0.96;

    // Fade out near end of life
    if (this.age > this.lifespan - 120) {
      this.alpha = Math.max(0, (this.lifespan - this.age) / 120);
    }
  }

  draw(ctx) {
    if (this.alpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);

    const wingAngle = Math.sin(this.time * 2) * 0.45; // Wing flap animation

    // 1. Magical Outer Glow
    const gradient = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    gradient.addColorStop(0, 'rgba(255, 112, 166, 0.9)');
    gradient.addColorStop(0.5, 'rgba(255, 42, 133, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 42, 133, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // 2. Translucent Fairy Wings (Left & Right)
    ctx.fillStyle = 'rgba(255, 230, 245, 0.75)';
    ctx.strokeStyle = '#ff70a6';
    ctx.lineWidth = 1;

    // Left Wing
    ctx.save();
    ctx.rotate(-0.3 + wingAngle);
    ctx.beginPath();
    ctx.ellipse(-10, -8, 11, 6, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Smaller lower left wing
    ctx.beginPath();
    ctx.ellipse(-7, 2, 7, 4, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right Wing
    ctx.save();
    ctx.rotate(0.3 - wingAngle);
    ctx.beginPath();
    ctx.ellipse(10, -8, 11, 6, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Smaller lower right wing
    ctx.beginPath();
    ctx.ellipse(7, 2, 7, 4, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Cute Fairy Body & Head
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, -3, 3.5, 0, Math.PI * 2); // Head
    ctx.fill();

    // Dress / Luminous Body
    ctx.fillStyle = '#ff70a6';
    ctx.beginPath();
    ctx.moveTo(-2.5, -1);
    ctx.lineTo(2.5, -1);
    ctx.lineTo(4, 7);
    ctx.lineTo(0, 9);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();

    // Fairy Sparkle Core
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 1, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  isDead() {
    return this.age >= this.lifespan || this.collected;
  }
}
