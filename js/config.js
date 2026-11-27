/**
 * Game Configuration with Infinite Space and Monster Spawns
 */
const CONFIG = {
  DIFFICULTIES: {
    easy: {
      name: 'Kolay',
      spawnInterval: 1800,
      minSpeed: 1.0,
      maxSpeed: 2.0,
      showerInterval: 48000,
      showerDuration: 12000,
      showerSpawnRate: 650,
      damageMultiplier: 0.7,
      scoreMultiplier: 1.0,
      startHealth: 120
    },
    medium: {
      name: 'Orta',
      spawnInterval: 1300,
      minSpeed: 1.4,
      maxSpeed: 2.8,
      showerInterval: 38000,
      showerDuration: 14000,
      showerSpawnRate: 420,
      damageMultiplier: 1.0,
      scoreMultiplier: 1.5,
      startHealth: 100
    },
    hard: {
      name: 'Zor',
      spawnInterval: 900,
      minSpeed: 2.0,
      maxSpeed: 3.8,
      showerInterval: 28000,
      showerDuration: 16000,
      showerSpawnRate: 280,
      damageMultiplier: 1.4,
      scoreMultiplier: 2.2,
      startHealth: 80
    }
  },

  ASTEROID_SIZES: {
    LARGE: {
      radius: 48,
      hp: 3,
      points: 80,
      credits: 40,
      splitCount: 2,
      monsterChance: 0.85, // "içinden canavarlar çıkın"
      monsterType: 'ELITE',
      fragments: 16
    },
    MEDIUM: {
      radius: 30,
      hp: 2,
      points: 120,
      credits: 50,
      splitCount: 2,
      monsterChance: 0.65,
      monsterType: 'NORMAL',
      fragments: 12
    },
    SMALL: {
      radius: 17,
      hp: 1,
      points: 180,
      credits: 60,
      splitCount: 0,
      monsterChance: 0.45,
      monsterType: 'NORMAL',
      fragments: 8
    }
  },

  COMBO: {
    RESET_TIME: 3500,
    KILLS_FOR_BOOTS: 3,
    BOOTS_DURATION: 5500,
    SPEED_MULTIPLIER: 1.6,
    FIRE_RATE_MULTIPLIER: 2.0
  },

  UPGRADES: {
    speed: {
      name: 'Halay Kanatları (Hız)',
      basePrice: 150,
      priceMultiplier: 1.5,
      maxLevel: 5,
      bonusPerLevel: 0.8
    },
    firerate: {
      name: 'Sihir Hızlandırıcı',
      basePrice: 200,
      priceMultiplier: 1.6,
      maxLevel: 5,
      bonusPerLevel: 35
    },
    multishot: {
      name: 'Çoklu Yıldız Sihri',
      basePrice: 350,
      priceMultiplier: 2.2,
      maxLevel: 3
    },
    shield: {
      name: 'Peri Kalkanı Onarımı',
      basePrice: 100,
      priceMultiplier: 1.3,
      healAmount: 50,
      maxCapBonus: 20
    },
    magnet: {
      name: 'Işıltı & Parça Mıknatısı',
      basePrice: 250,
      priceMultiplier: 1.8,
      maxLevel: 3,
      radiusPerLevel: 120
    },
    emp: {
      name: 'Maraş Halayı Şok Dalgası',
      basePrice: 400,
      priceMultiplier: 1.4,
      maxLevel: 99
    }
  }
};
