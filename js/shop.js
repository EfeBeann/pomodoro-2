/**
 * Shop and Upgrade System
 * Allows players to spend earned credits to purchase upgrades and power-ups.
 */
class ShopManager {
  constructor(game) {
    this.game = game;
  }

  getPrice(upgradeKey) {
    const cfg = CONFIG.UPGRADES[upgradeKey];
    if (!cfg) return 0;
    const currentLvl = this.game.player.upgrades[upgradeKey] || 0;
    if (upgradeKey === 'shield') {
      return cfg.basePrice;
    }
    if (upgradeKey === 'emp') {
      return cfg.basePrice;
    }
    return Math.floor(cfg.basePrice * Math.pow(cfg.priceMultiplier, currentLvl - 1));
  }

  canBuy(upgradeKey) {
    const cfg = CONFIG.UPGRADES[upgradeKey];
    if (!cfg) return false;
    const currentLvl = this.game.player.upgrades[upgradeKey] || 0;
    if (cfg.maxLevel && currentLvl >= cfg.maxLevel && upgradeKey !== 'shield' && upgradeKey !== 'emp') {
      return false; // Maxed out
    }
    const price = this.getPrice(upgradeKey);
    return this.game.credits >= price;
  }

  buy(upgradeKey) {
    if (!this.canBuy(upgradeKey)) return false;

    const price = this.getPrice(upgradeKey);
    this.game.credits -= price;
    this.game.updateHUD();

    const p = this.game.player;

    switch (upgradeKey) {
      case 'speed':
        p.upgrades.speed++;
        p.applyUpgrades();
        break;

      case 'firerate':
        p.upgrades.firerate++;
        p.applyUpgrades();
        break;

      case 'multishot':
        p.upgrades.multishot++;
        p.applyUpgrades();
        break;

      case 'shield':
        p.maxHealth += CONFIG.UPGRADES.shield.maxCapBonus;
        p.heal(CONFIG.UPGRADES.shield.healAmount);
        break;

      case 'magnet':
        p.upgrades.magnet++;
        break;

      case 'emp':
        p.upgrades.emp = (p.upgrades.emp || 0) + 1;
        break;
    }

    audio.playUpgradeSound();
    this.game.updateHUD();
    this.renderShopUI();
    if (window.touchController) {
      window.touchController.updateAbilityBadge();
    }
    return true;
  }

  renderShopUI() {
    const p = this.game.player;
    const creditsEl = document.getElementById('shop-credits-display');
    if (creditsEl) creditsEl.textContent = `${this.game.credits} P`;

    // Speed
    const lvlSpeed = document.getElementById('shop-lvl-speed');
    const btnSpeed = document.getElementById('btn-buy-speed');
    if (lvlSpeed && btnSpeed) {
      lvlSpeed.textContent = p.upgrades.speed;
      const price = this.getPrice('speed');
      const maxed = p.upgrades.speed >= CONFIG.UPGRADES.speed.maxLevel;
      btnSpeed.disabled = maxed || this.game.credits < price;
      btnSpeed.innerHTML = maxed ? 'MAKSİMUM' : `<span class="price-val">${price}</span> P Satın Al`;
    }

    // Fire rate
    const lvlFire = document.getElementById('shop-lvl-firerate');
    const btnFire = document.getElementById('btn-buy-firerate');
    if (lvlFire && btnFire) {
      lvlFire.textContent = p.upgrades.firerate;
      const price = this.getPrice('firerate');
      const maxed = p.upgrades.firerate >= CONFIG.UPGRADES.firerate.maxLevel;
      btnFire.disabled = maxed || this.game.credits < price;
      btnFire.innerHTML = maxed ? 'MAKSİMUM' : `<span class="price-val">${price}</span> P Satın Al`;
    }

    // Multishot
    const lvlMulti = document.getElementById('shop-lvl-multishot');
    const btnMulti = document.getElementById('btn-buy-multishot');
    if (lvlMulti && btnMulti) {
      lvlMulti.textContent = p.upgrades.multishot;
      const price = this.getPrice('multishot');
      const maxed = p.upgrades.multishot >= CONFIG.UPGRADES.multishot.maxLevel;
      btnMulti.disabled = maxed || this.game.credits < price;
      btnMulti.innerHTML = maxed ? 'MAKSİMUM' : `<span class="price-val">${price}</span> P Satın Al`;
    }

    // Shield
    const lvlShield = document.getElementById('shop-lvl-shield');
    const btnShield = document.getElementById('btn-buy-shield');
    if (lvlShield && btnShield) {
      lvlShield.textContent = `${Math.round(p.health)} / ${p.maxHealth}`;
      const price = this.getPrice('shield');
      btnShield.disabled = this.game.credits < price;
      btnShield.innerHTML = `<span class="price-val">${price}</span> P Onar (+50 HP)`;
    }

    // Magnet
    const lvlMag = document.getElementById('shop-lvl-magnet');
    const btnMag = document.getElementById('btn-buy-magnet');
    if (lvlMag && btnMag) {
      lvlMag.textContent = p.upgrades.magnet;
      const price = this.getPrice('magnet');
      const maxed = p.upgrades.magnet >= CONFIG.UPGRADES.magnet.maxLevel;
      btnMag.disabled = maxed || this.game.credits < price;
      btnMag.innerHTML = maxed ? 'MAKSİMUM' : `<span class="price-val">${price}</span> P Satın Al`;
    }

    // EMP Bomb
    const lvlEmp = document.getElementById('shop-lvl-emp');
    const btnEmp = document.getElementById('btn-buy-emp');
    if (lvlEmp && btnEmp) {
      lvlEmp.textContent = p.upgrades.emp || 0;
      const price = this.getPrice('emp');
      btnEmp.disabled = this.game.credits < price;
      btnEmp.innerHTML = `<span class="price-val">${price}</span> P Satın Al`;
    }
  }
}
