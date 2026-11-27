/**
 * Main Initialization & UI Event Listeners
 * Binds DOM elements, manages modals, handles keyboard & mouse inputs.
 */
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  const game = new Game(canvas);
  const touch = new TouchController(game);
  window.touchController = touch;

  // Load Saved Username & Sound
  const usernameInput = document.getElementById('input-username');
  usernameInput.value = StorageManager.getUsername();

  // Load Initial Leaderboard Preview
  game.renderLeaderboard('start-leaderboard-list', StorageManager.getHighScores());

  // Difficulty Selector Buttons
  let selectedDifficulty = 'medium';
  const diffButtons = document.querySelectorAll('.btn-diff');
  diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      diffButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedDifficulty = btn.dataset.diff;
    });
  });

  // Start Game Button
  const btnStart = document.getElementById('btn-start-game');
  btnStart.addEventListener('click', () => {
    const username = usernameInput.value.trim() || 'Kozmik Pilot';
    document.getElementById('screen-start').classList.add('hidden');
    game.start(selectedDifficulty, username);
  });

  // Enter Key on Username Input starts game
  usernameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      btnStart.click();
    }
  });

  // Sound Toggle Button
  const btnSound = document.getElementById('btn-sound-toggle');
  const updateSoundIcon = () => {
    btnSound.textContent = audio.enabled ? '🔊' : '🔇';
  };
  updateSoundIcon();

  btnSound.addEventListener('click', () => {
    const isEnabled = audio.toggleSound();
    updateSoundIcon();
    if (isEnabled && game.state === 'PLAYING') {
      audio.startMusic();
    }
  });

  // Screen Controls Toggle Button (Bilgisayar & Mobil testi için aç/kapat)
  const btnControlsToggle = document.getElementById('btn-controls-toggle');
  if (btnControlsToggle) {
    btnControlsToggle.addEventListener('click', () => {
      if (window.touchController) {
        window.touchController.toggleControls();
      }
    });
  }

  // Shop Toggle & Modal
  const shopModal = document.getElementById('screen-shop');
  const btnShopToggle = document.getElementById('btn-shop-toggle');
  const btnCloseShop = document.getElementById('btn-close-shop');
  const btnPauseShop = document.getElementById('btn-pause-shop');

  const openShop = () => {
    if (game.state === 'PLAYING') {
      game.state = 'PAUSED';
    }
    game.shop.renderShopUI();
    shopModal.classList.remove('hidden');
  };

  const closeShop = () => {
    shopModal.classList.add('hidden');
    if (game.state === 'PAUSED' && document.getElementById('screen-pause').classList.contains('hidden')) {
      game.state = 'PLAYING';
      game.lastTime = performance.now();
    }
  };

  btnShopToggle.addEventListener('click', openShop);
  btnCloseShop.addEventListener('click', closeShop);
  if (btnPauseShop) {
    btnPauseShop.addEventListener('click', () => {
      document.getElementById('screen-pause').classList.add('hidden');
      openShop();
    });
  }

  // Shop Upgrade Buttons
  document.getElementById('btn-buy-speed').addEventListener('click', () => game.shop.buy('speed'));
  document.getElementById('btn-buy-firerate').addEventListener('click', () => game.shop.buy('firerate'));
  document.getElementById('btn-buy-multishot').addEventListener('click', () => game.shop.buy('multishot'));
  document.getElementById('btn-buy-shield').addEventListener('click', () => game.shop.buy('shield'));
  document.getElementById('btn-buy-magnet').addEventListener('click', () => game.shop.buy('magnet'));
  document.getElementById('btn-buy-emp').addEventListener('click', () => game.shop.buy('emp'));

  // Pause Menu Buttons
  const btnPauseToggle = document.getElementById('btn-pause-toggle');
  const btnResume = document.getElementById('btn-resume-game');
  const btnRestartFromPause = document.getElementById('btn-restart-from-pause');

  btnPauseToggle.addEventListener('click', () => {
    if (game.state === 'PLAYING') game.pause();
    else if (game.state === 'PAUSED') game.resume();
  });

  btnResume.addEventListener('click', () => game.resume());
  btnRestartFromPause.addEventListener('click', () => {
    document.getElementById('screen-pause').classList.add('hidden');
    game.start(game.difficultyKey, game.playerName);
  });

  // Game Over Buttons
  document.getElementById('btn-restart-game').addEventListener('click', () => {
    document.getElementById('screen-gameover').classList.add('hidden');
    game.start(game.difficultyKey, game.playerName);
  });

  document.getElementById('btn-main-menu').addEventListener('click', () => {
    document.getElementById('screen-gameover').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    const controls = document.getElementById('mobile-controls');
    if (controls) controls.classList.add('hidden');
    document.getElementById('screen-start').classList.remove('hidden');
    game.state = 'START';
    game.renderLeaderboard('start-leaderboard-list', StorageManager.getHighScores());
  });

  // Keyboard Event Handlers (W, S, A, D, Space, B, P, E)
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();

    // Prevent default scrolling for space and arrow keys
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      e.preventDefault();
    }

    if (key === 'w' || key === 'arrowup') game.player.keys.w = true;
    if (key === 's' || key === 'arrowdown') game.player.keys.s = true;
    if (key === 'a' || key === 'arrowleft') game.player.keys.a = true;
    if (key === 'd' || key === 'arrowright') game.player.keys.d = true;
    if (key === ' ' || key === 'space') game.player.keys.space = true;

    // Hotkey: B for Shop
    if (key === 'b') {
      if (shopModal.classList.contains('hidden')) {
        openShop();
      } else {
        closeShop();
      }
    }

    // Hotkey: P for Pause
    if (key === 'p') {
      if (game.state === 'PLAYING') game.pause();
      else if (game.state === 'PAUSED') game.resume();
    }

    // Hotkey: E for EMP Shockwave Bomb
    if (key === 'e' && game.state === 'PLAYING') {
      game.triggerEMP();
    }
  });

  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'w' || key === 'arrowup') game.player.keys.w = false;
    if (key === 's' || key === 'arrowdown') game.player.keys.s = false;
    if (key === 'a' || key === 'arrowleft') game.player.keys.a = false;
    if (key === 'd' || key === 'arrowright') game.player.keys.d = false;
    if (key === ' ' || key === 'space') game.player.keys.space = false;
  });

  // Mouse Aiming & Shooting Support
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    game.player.mouseTarget = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0 && game.state === 'PLAYING') {
      game.player.keys.space = true;
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      game.player.keys.space = false;
    }
  });

  // Start animation loop
  requestAnimationFrame((t) => game.loop(t));
});
