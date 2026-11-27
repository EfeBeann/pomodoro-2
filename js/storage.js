/**
 * LocalStorage Manager for Persistent Scores and User Settings
 */
const StorageManager = {
  KEYS: {
    USERNAME: 'goktasi_pilot_username',
    HIGHSCORES: 'goktasi_leaderboard',
    SOUND: 'goktasi_sound_pref'
  },

  getUsername() {
    return localStorage.getItem(this.KEYS.USERNAME) || 'Kozmik Pilot';
  },

  setUsername(name) {
    if (!name || name.trim() === '') return;
    localStorage.setItem(this.KEYS.USERNAME, name.trim());
  },

  getHighScores() {
    try {
      const data = localStorage.getItem(this.KEYS.HIGHSCORES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('Leaderboard load error:', e);
      return [];
    }
  },

  saveHighScore(entry) {
    // entry: { name, score, difficulty, asteroids, monsters, fairies, date }
    const list = this.getHighScores();
    list.push({
      name: entry.name || 'Bilinmeyen',
      score: entry.score || 0,
      difficulty: entry.difficulty || 'Orta',
      asteroids: entry.asteroids || 0,
      monsters: entry.monsters || 0,
      fairies: entry.fairies || 0,
      date: new Date().toLocaleDateString('tr-TR')
    });

    // Sort descending by score and keep top 10
    list.sort((a, b) => b.score - a.score);
    const topScores = list.slice(0, 10);

    try {
      localStorage.setItem(this.KEYS.HIGHSCORES, JSON.stringify(topScores));
    } catch (e) {
      console.warn('Leaderboard save error:', e);
    }

    return topScores;
  },

  getSoundEnabled() {
    const val = localStorage.getItem(this.KEYS.SOUND);
    return val !== null ? val === 'true' : true;
  },

  setSoundEnabled(enabled) {
    localStorage.setItem(this.KEYS.SOUND, enabled.toString());
  }
};
