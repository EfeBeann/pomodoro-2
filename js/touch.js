/**
 * Modular Mobile & PC Touch/Pointer Controller
 * Features:
 * - Sol alt WASD Sanal Joystick (Virtual Analog & WASD Directional Controller).
 * - Sağ alt Büyük Ateş Tuşu (Space bar fire) - basılı tutulduğunda sürekli ateş.
 * - Ateş tuşunun hemen yanında biraz daha küçük Yetenek Tuşu (E key EMP Shockwave) ile sayaç göstergesi.
 * - Hızlı Market butonu.
 * - Hem Dokunmatik (Touch) hem de Bilgisayar Faresi (Mouse/Pointer) ile %100 test edilebilir.
 * - Yatay Ekran (Landscape) kontrolü ve dikey ekranda uyarı ekranı desteği.
 */
class TouchController {
  constructor(game) {
    this.game = game;
    this.enabled = true; // Bilgisayarda da denenebilmesi için varsayılan açık

    // Joystick durumu
    this.joystick = {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      vector: { x: 0, y: 0 },
      maxDistance: 50
    };

    // DOM Elemanları
    this.container = document.getElementById('mobile-controls');
    this.joystickZone = document.getElementById('joystick-zone');
    this.joystickBase = document.getElementById('joystick-base');
    this.joystickKnob = document.getElementById('joystick-knob');
    this.btnFire = document.getElementById('touch-btn-fire');
    this.btnAbility = document.getElementById('touch-btn-ability') || document.getElementById('touch-btn-bomb');
    this.abilityBadge = document.getElementById('touch-ability-badge');
    this.btnShop = document.getElementById('touch-btn-shop');
    this.orientationWarning = document.getElementById('screen-orientation-warning');

    this.init();
  }

  init() {
    this.bindEvents();
    this.checkOrientation();
    this.updateAbilityBadge();

    // Ses ve kontrolleri ilk etkileşimde aç
    const unlockHandler = () => {
      audio.resumeContext();
      this.tryLockLandscape();
      window.removeEventListener('touchstart', unlockHandler);
      window.removeEventListener('pointerdown', unlockHandler);
    };
    window.addEventListener('touchstart', unlockHandler, { passive: true });
    window.addEventListener('pointerdown', unlockHandler, { passive: true });

    // Ekran yönü ve boyut değişimini dinle
    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => this.checkOrientation());
  }

  tryLockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (e) {}
  }

  checkOrientation() {
    if (!this.orientationWarning) return;
    const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 1024);
    const isPortrait = window.innerHeight > window.innerWidth;

    // Mobil cihazda veya küçük ekranda dikey tutuluyorsa uyarı göster
    if (isMobile && isPortrait) {
      this.orientationWarning.classList.remove('hidden');
    } else {
      this.orientationWarning.classList.add('hidden');
    }
  }

  enableMobileControls() {
    this.enabled = true;
    if (this.container) {
      this.container.classList.remove('hidden');
    }
  }

  disableMobileControls() {
    this.enabled = false;
    if (this.container) {
      this.container.classList.add('hidden');
    }
  }

  toggleControls() {
    if (this.container && this.container.classList.contains('hidden')) {
      this.enableMobileControls();
    } else {
      this.disableMobileControls();
    }
    return this.enabled;
  }

  vibrate(ms = 20) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch (e) {}
    }
  }

  updateAbilityBadge() {
    if (!this.abilityBadge || !this.game || !this.game.player) return;
    const count = this.game.player.upgrades ? (this.game.player.upgrades.emp || 0) : 0;
    this.abilityBadge.textContent = count;
    if (this.btnAbility) {
      if (count <= 0) {
        this.btnAbility.classList.add('depleted');
      } else {
        this.btnAbility.classList.remove('depleted');
      }
    }
  }

  bindEvents() {
    // 1. SOL ALT WASD JOYSTICK (Pointer & Touch uyumlu - Fare ve Dokunmatik çalışır)
    if (this.joystickZone) {
      const handlePointerDown = (e) => {
        e.preventDefault();
        audio.resumeContext();
        if (this.joystick.active) return;

        this.joystick.active = true;
        this.joystick.pointerId = e.pointerId !== undefined ? e.pointerId : 'touch';

        const rect = this.joystickZone.getBoundingClientRect();
        this.joystick.startX = rect.left + rect.width / 2;
        this.joystick.startY = rect.top + rect.height / 2;

        if (this.joystickZone.setPointerCapture && e.pointerId !== undefined) {
          try {
            this.joystickZone.setPointerCapture(e.pointerId);
          } catch (err) {}
        }

        this.updateJoystickPosition(e.clientX, e.clientY);
        this.vibrate(10);
      };

      const handlePointerMove = (e) => {
        if (!this.joystick.active) return;
        if (e.pointerId !== undefined && e.pointerId !== this.joystick.pointerId) return;
        e.preventDefault();
        this.updateJoystickPosition(e.clientX, e.clientY);
      };

      const handlePointerUp = (e) => {
        if (!this.joystick.active) return;
        if (e.pointerId !== undefined && e.pointerId !== this.joystick.pointerId) return;
        e.preventDefault();
        this.resetJoystick();
      };

      // Pointer events (modern tarayıcılar, fare ve dokunmatik)
      this.joystickZone.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);

      // Dokunmatik fallback
      this.joystickZone.addEventListener('touchstart', (e) => {
        if (e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          handlePointerDown({
            preventDefault: () => e.preventDefault(),
            clientX: t.clientX,
            clientY: t.clientY,
            pointerId: t.identifier
          });
        }
      }, { passive: false });

      window.addEventListener('touchmove', (e) => {
        if (!this.joystick.active) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joystick.pointerId) {
            this.updateJoystickPosition(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: false });

      const touchEndHandler = (e) => {
        if (!this.joystick.active) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joystick.pointerId) {
            this.resetJoystick();
            break;
          }
        }
      };
      window.addEventListener('touchend', touchEndHandler, { passive: false });
      window.addEventListener('touchcancel', touchEndHandler, { passive: false });
    }

    // 2. SAĞ ALT BÜYÜK ATEŞ TUŞU (Space Tuşu Görevi)
    if (this.btnFire) {
      const startFire = (e) => {
        e.preventDefault();
        audio.resumeContext();
        if (this.game && this.game.player) {
          this.game.player.keys.space = true;
        }
        this.btnFire.classList.add('active');
        this.vibrate(15);
      };

      const stopFire = (e) => {
        e.preventDefault();
        if (this.game && this.game.player) {
          this.game.player.keys.space = false;
        }
        this.btnFire.classList.remove('active');
      };

      // Pointer Events
      this.btnFire.addEventListener('pointerdown', startFire);
      this.btnFire.addEventListener('pointerup', stopFire);
      this.btnFire.addEventListener('pointercancel', stopFire);
      this.btnFire.addEventListener('pointerleave', stopFire);

      // Touch Fallback
      this.btnFire.addEventListener('touchstart', startFire, { passive: false });
      this.btnFire.addEventListener('touchend', stopFire, { passive: false });
      this.btnFire.addEventListener('touchcancel', stopFire, { passive: false });

      // Mouse Fallback
      this.btnFire.addEventListener('mousedown', startFire);
      this.btnFire.addEventListener('mouseup', stopFire);
    }

    // 3. ATEŞ TUŞUNUN YANINDAKİ YETENEK TUŞU (E Tuşu Görevi)
    if (this.btnAbility) {
      const triggerAbility = (e) => {
        e.preventDefault();
        e.stopPropagation();
        audio.resumeContext();
        this.vibrate(40);

        if (this.game && typeof this.game.triggerEMP === 'function') {
          this.game.triggerEMP();
        }
        this.updateAbilityBadge();

        this.btnAbility.classList.add('active');
        setTimeout(() => {
          if (this.btnAbility) this.btnAbility.classList.remove('active');
        }, 150);
      };

      this.btnAbility.addEventListener('pointerdown', triggerAbility);
      this.btnAbility.addEventListener('touchstart', triggerAbility, { passive: false });
      this.btnAbility.addEventListener('click', triggerAbility);
    }

    // 4. MARKET TUŞU (B Tuşu)
    if (this.btnShop) {
      const handleShopToggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        audio.resumeContext();

        const shopModal = document.getElementById('screen-shop');
        if (!shopModal) return;

        if (shopModal.classList.contains('hidden')) {
          if (this.game.state === 'PLAYING') this.game.state = 'PAUSED';
          if (this.game.shop) this.game.shop.renderShopUI();
          shopModal.classList.remove('hidden');
        } else {
          shopModal.classList.add('hidden');
          if (this.game.state === 'PAUSED') {
            this.game.state = 'PLAYING';
            this.game.lastTime = performance.now();
          }
        }
      };

      this.btnShop.addEventListener('pointerdown', handleShopToggle);
      this.btnShop.addEventListener('touchstart', handleShopToggle, { passive: false });
      this.btnShop.addEventListener('click', handleShopToggle);
    }
  }

  updateJoystickPosition(clientX, clientY) {
    let dx = clientX - this.joystick.startX;
    let dy = clientY - this.joystick.startY;
    const distance = Math.hypot(dx, dy);

    if (distance > this.joystick.maxDistance) {
      dx = (dx / distance) * this.joystick.maxDistance;
      dy = (dy / distance) * this.joystick.maxDistance;
    }

    // Normalleştirilmiş vektör (-1 ile 1 arası)
    const normX = dx / this.joystick.maxDistance;
    const normY = dy / this.joystick.maxDistance;

    this.joystick.vector = { x: normX, y: normY };
    if (this.game && this.game.player) {
      this.game.player.joystickVector = this.joystick.vector;
    }

    // Joystick topuzunu ve yön efektini güncelle
    if (this.joystickKnob) {
      this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    // Aktif yöne göre harfleri parlat (W, A, S, D)
    if (this.joystickBase) {
      this.joystickBase.classList.toggle('push-up', normY < -0.3);
      this.joystickBase.classList.toggle('push-down', normY > 0.3);
      this.joystickBase.classList.toggle('push-left', normX < -0.3);
      this.joystickBase.classList.toggle('push-right', normX > 0.3);
    }
  }

  resetJoystick() {
    this.joystick.active = false;
    this.joystick.pointerId = null;
    this.joystick.vector = { x: 0, y: 0 };
    if (this.game && this.game.player) {
      this.game.player.joystickVector = { x: 0, y: 0 };
    }

    if (this.joystickKnob) {
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
    }

    if (this.joystickBase) {
      this.joystickBase.classList.remove('push-up', 'push-down', 'push-left', 'push-right');
    }
  }
}
