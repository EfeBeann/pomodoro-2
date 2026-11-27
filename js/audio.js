/**
 * Procedural Audio Engine - Kahramanmaraş Yöresi Halay Müziği (Davul & Zurna)
 * Otantik Davul-Zurna sentezi ile Maraş Halayı ezgileri, ritmik davul vuruşları
 * ve oyun ses efektleri (Peri sihirleri, canavar kükremeleri, taş patlamaları).
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.enabled = StorageManager.getSoundEnabled();

    // Halay Müzik Durumu
    this.isPlayingMusic = false;
    this.musicTimeout = null;
    this.step = 0;
    this.tempo = 118; // Kahramanmaraş Halayı başlangıç temposu (BPM)
    this.maxTempo = 160;
    this.halayIntensity = 1; // 1 = Ağırlama, 2 = Kıvrak, 3 = Hızlı Maraş Çiftetellisi / Fırtına

    // Maraş Halayı Melodisi Notasyonları (Hz cinsinden Hüseyni / Rast / Halay Makamı)
    // A4 = 440Hz, B4b = 466, C5 = 523, D5 = 587, E5 = 659, F5 = 698, G5 = 784, A5 = 880
    this.melodySequence = [
      // Bölüm 1: Maraş Halayı Giriş & Ana Ezgi
      587.33, 659.25, 698.46, 783.99,  783.99, 783.99, 698.46, 659.25,
      698.46, 783.99, 698.46, 659.25,  587.33, 587.33, 659.25, 587.33,

      // Bölüm 2: Kıvrak Halay Çıkışı
      783.99, 880.00, 783.99, 698.46,  783.99, 698.46, 659.25, 587.33,
      659.25, 698.46, 659.25, 587.33,  523.25, 587.33, 587.33, 587.33,

      // Bölüm 3: Zurna Coşku ve Halay Ayağı
      880.00, 880.00, 783.99, 880.00,  783.99, 698.46, 659.25, 783.99,
      698.46, 659.25, 587.33, 659.25,  587.33, 523.25, 587.33, 587.33
    ];

    // Davul Ritim Deseni (16'lık adım döngüsü): 1 = Tok DÜM, 2 = Çıtır TEK, 0 = Boş/Hafif
    // Maraş Halayının ünlü "Düm -- Tek - Düm -- Tek Tek" ritmi
    this.davulPattern = [
      1, 0, 2, 0,   1, 0, 2, 2,   1, 0, 2, 0,   1, 2, 2, 0
    ];

    this.rocksBrokenCount = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.enabled ? 0.85 : 0, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);
  }

  toggleSound() {
    this.enabled = !this.enabled;
    StorageManager.setSoundEnabled(this.enabled);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.enabled ? 0.85 : 0, this.ctx.currentTime);
    }
    return this.enabled;
  }

  resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  startMusic() {
    this.init();
    this.resumeContext();
    if (this.isPlayingMusic) return;

    this.isPlayingMusic = true;
    this.step = 0;
    this.scheduleHalayBeat();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimeout) {
      clearTimeout(this.musicTimeout);
      this.musicTimeout = null;
    }
  }

  setIntensity(level) {
    this.halayIntensity = level;
    if (level === 3) {
      this.tempo = 148; // Hızlı fırtına halayı
    } else if (level === 2) {
      this.tempo = 132; // Kıvrak halay
    } else {
      this.tempo = 118; // Normal Maraş ağırlaması
    }
  }

  onAsteroidDestroyed() {
    this.rocksBrokenCount++;
    // Taşlar kırıldıkça halay coşar ve tempo hafifçe hızlanır!
    if (this.tempo < this.maxTempo) {
      this.tempo = Math.min(this.maxTempo, this.tempo + 0.5);
    }
  }

  scheduleHalayBeat() {
    if (!this.isPlayingMusic || !this.ctx) return;

    const secondsPerBeat = 60.0 / this.tempo;
    const stepDuration = secondsPerBeat / 4; // 16'lık notalar

    const time = this.ctx.currentTime;
    this.playHalayStep(time, this.step);

    this.step = (this.step + 1) % this.melodySequence.length;

    this.musicTimeout = setTimeout(() => {
      this.scheduleHalayBeat();
    }, stepDuration * 1000);
  }

  playHalayStep(time, currentStep) {
    if (!this.enabled || !this.ctx) return;

    const davulStep = currentStep % 16;
    const hitType = this.davulPattern[davulStep];

    // 1. Maraş Davulu (Tok DÜM ve Çıtır TEK Vuruşları)
    if (hitType === 1) {
      this.playDavulDum(time);
    } else if (hitType === 2) {
      this.playDavulTek(time);
    }

    // 2. Maraş Zurnası Sentezi
    const noteFreq = this.melodySequence[currentStep];
    if (noteFreq) {
      this.playZurnaNote(time, noteFreq, currentStep);
    }
  }

  // --- Davul Sesleri Sentezi ---
  playDavulDum(time) {
    // Derin Tok Düm (Gür bas vuruşu)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.16);

    gain.gain.setValueAtTime(0.38, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + 0.23);
  }

  playDavulTek(time) {
    // Çıtır Çubuk Tokmağı (Yüksek frekanslı keskin şaplak)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, time);
    osc.frequency.exponentialRampToValueAtTime(90, time + 0.08);

    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.1);

    // Çubuk cızırtısı / deriye çarpma sesi
    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, time);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.12, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.038);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.musicGain);
    noise.start(time);
  }

  // --- Zurna Sentezi ---
  playZurnaNote(time, freq, stepIdx) {
    // Zurna: Keskin, genizden gelen kamış tınısı (Sawtooth + peaking bandpass + vibrato)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';

    // Otantik zurna kaydırması (portamento / vibrato)
    const vibrato = Math.sin(stepIdx * 1.5) * 4;
    osc1.frequency.setValueAtTime(freq + vibrato, time);
    osc2.frequency.setValueAtTime(freq * 1.004 + vibrato, time); // Hafif koro (detune) etkisi

    // Karakteristik Zurna Rezonans Filtresi (1400-1800Hz geniz tınısı)
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, time);
    filter.Q.setValueAtTime(3.5, time);

    const noteDuration = (60.0 / this.tempo / 4) * 0.92;

    gain.gain.setValueAtTime(0.16, time);
    gain.gain.linearRampToValueAtTime(0.19, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, time + noteDuration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + noteDuration);
    osc2.stop(time + noteDuration);
  }

  // --- Oyun Ses Efektleri (SFX) ---

  playFairySpell(isTriple = false) {
    // Peri Uçan Yıldız / Sihir Atışı
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const startFreq = isTriple ? 1100 : 880;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(350, time + 0.14);

    gain.gain.setValueAtTime(0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(time);
    osc.stop(time + 0.15);
  }

  playRockExplosion(size = 'MEDIUM') {
    // Göktaşı parçalanırken şiddetli kırılma
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = size === 'LARGE' ? 100 : 160;
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(25, time + 0.35);

    oscGain.gain.setValueAtTime(0.35, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.36);

    // Taş kırılma gürültüsü
    const bufferSize = this.ctx.sampleRate * 0.28;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, time);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noise.start(time);
  }

  playMonsterSpawn() {
    // Taşın içinden canavar çıkış sesi (Karanlık kükreme)
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(70, time);
    osc.frequency.linearRampToValueAtTime(140, time + 0.15);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.4);

    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.42);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.43);
  }

  playMonsterDeath() {
    // Canavar öldüğünde
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, time);
    osc.frequency.exponentialRampToValueAtTime(60, time + 0.25);

    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.26);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.27);
  }

  playFairySound() {
    // Sihirli peri çanı
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const now = this.ctx.currentTime;
    const notes = [659.25, 880, 1046.50, 1318.51];

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);

      gain.gain.setValueAtTime(0, now + idx * 0.05);
      gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.05 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.3);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.32);
    });
  }

  playBootsBoostSound() {
    // Peri turbo uçuş / Halay başı coşkusu
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, time);
    osc.frequency.exponentialRampToValueAtTime(1040, time + 0.4);

    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.46);
  }

  playMeteorShowerAlert() {
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;

    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const offset = i * 0.28;
      osc.frequency.setValueAtTime(440, time + offset);
      osc.frequency.setValueAtTime(880, time + offset + 0.14);

      gain.gain.setValueAtTime(0.18, time + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, time + offset + 0.26);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(time + offset);
      osc.stop(time + offset + 0.27);
    }
  }

  playUpgradeSound() {
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;
    const chords = [523.25, 659.25, 783.99, 1046.50];
    chords.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time + idx * 0.06);

      gain.gain.setValueAtTime(0.15, time + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.06 + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(time + idx * 0.06);
      osc.stop(time + idx * 0.06 + 0.26);
    });
  }

  playHitPlayer() {
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.25);

    gain.gain.setValueAtTime(0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  playShockwaveSound() {
    if (!this.enabled || !this.ctx) return;
    this.resumeContext();
    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(45, time);
    osc.frequency.linearRampToValueAtTime(220, time + 0.2);
    osc.frequency.exponentialRampToValueAtTime(20, time + 0.8);

    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.85);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.86);
  }
}

// Global Sound Instance
const audio = new SoundEngine();
