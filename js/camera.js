/**
 * 2D Infinite World Camera
 * Smoothly follows the player through infinite space and transforms
 * world coordinates to screen viewport coordinates.
 */
class Camera {
  constructor(viewportWidth, viewportHeight) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.lerpSpeed = 0.12; // Smooth camera dampening
  }

  resize(w, h) {
    this.viewportWidth = w;
    this.viewportHeight = h;
  }

  follow(target) {
    if (!target) return;
    this.targetX = target.x - this.viewportWidth / 2;
    this.targetY = target.y - this.viewportHeight / 2;

    this.x += (this.targetX - this.x) * this.lerpSpeed;
    this.y += (this.targetY - this.y) * this.lerpSpeed;
  }

  toScreen(worldX, worldY) {
    return {
      x: worldX - this.x,
      y: worldY - this.y
    };
  }

  toWorld(screenX, screenY) {
    return {
      x: screenX + this.x,
      y: screenY + this.y
    };
  }

  isVisible(worldX, worldY, radius = 50) {
    return (
      worldX + radius >= this.x &&
      worldX - radius <= this.x + this.viewportWidth &&
      worldY + radius >= this.y &&
      worldY - radius <= this.y + this.viewportHeight
    );
  }
}
