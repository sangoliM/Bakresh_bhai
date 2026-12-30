(function (GG) {
  'use strict';

  GG.CONFIG = {
    VIRTUAL_W: 1280,
    VIRTUAL_H: 720,
    CEIL_Y: 92,
    FLOOR_Y: 628,
    CORRIDOR_H: 536, // FLOOR_Y - CEIL_Y
    GOAT_X: 280,
    GOAT_W: 78,
    GOAT_H: 68,
    GRAVITY: 2950,
    MAX_FALL_SPEED: 1020,
    BASE_SPEED: 345,
    MAX_SPEED: 675,
    SPEED_RAMP_DIST: 2400, // distance in meters where speed approaches max
    PX_PER_METER: 26,
    FLIP_COOLDOWN: 0.085,
    CORN_MAGNET_R: 60,
    INVULN_TIME: 1.25,
    INTRO_DURATION: 3.6,
    RETRY_GUARD_TIME: 0.35
  };

  // World progression thresholds (in meters)
  GG.WORLDS = [
    {
      id: 'farm',
      name: 'Sunny Farm',
      subtitle: 'Golden Meadow',
      unlockMeters: 0,
      startMeters: 0,
      accent: '#ffbe3d',
      badgeBg: 'linear-gradient(135deg,#ff9a3c,#ffd166)',
      skyTop: [78, 178, 240],
      skyMid: [195, 228, 246],
      skyBot: [255, 234, 184],
      railTop: '#6ec44a',
      railBody: '#8d5529',
      railTrim: '#b97b42',
      particleColor: '#fff6c2',
      chord: [261.63, 329.63, 392.00, 493.88] // Cmaj7
    },
    {
      id: 'candy',
      name: 'Candy Canyon',
      subtitle: 'Sugar Peaks',
      unlockMeters: 350,
      startMeters: 350,
      accent: '#ff6ba9',
      badgeBg: 'linear-gradient(135deg,#ff5c9f,#ffb3d1)',
      skyTop: [148, 118, 224],
      skyMid: [255, 168, 206],
      skyBot: [255, 232, 198],
      railTop: '#ff7fb6',
      railBody: '#7b4338',
      railTrim: '#ffd9e8',
      particleColor: '#ffe3f1',
      chord: [293.66, 369.99, 440.00, 554.37] // Dmaj7
    },
    {
      id: 'starry',
      name: 'Starry Sky',
      subtitle: 'Cloudlight Realm',
      unlockMeters: 800,
      startMeters: 800,
      accent: '#68f0e8',
      badgeBg: 'linear-gradient(135deg,#3563d8,#6bf2e7)',
      skyTop: [18, 30, 82],
      skyMid: [42, 74, 148],
      skyBot: [72, 150, 176],
      railTop: '#6cf0e6',
      railBody: '#2b3d7a',
      railTrim: '#ffe38e',
      particleColor: '#b7fff9',
      chord: [220.00, 261.63, 329.63, 392.00] // Am7
    }
  ];

  // 6 Original Unlockable Goat Skins
  GG.SKINS = [
    {
      id: 'barnaby',
      name: 'Barnaby',
      desc: 'Sunny meadow classic',
      cost: 0,
      furLight: '#fff8ea',
      furMid: '#f3e3c3',
      furDark: '#d8be93',
      belly: '#fffdf7',
      earInner: '#f4a99d',
      muzzle: '#fce9d7',
      hoof: '#5a3d2e',
      hornColor: '#c99b63',
      hornStyle: 'classic',
      scarfA: '#e85042',
      scarfB: '#ffd166',
      iris: '#5a371e',
      trail: '#fff1b8',
      spots: null
    },
    {
      id: 'clover',
      name: 'Clover',
      desc: 'Lucky mint meadow coat',
      cost: 50,
      furLight: '#eefdf2',
      furMid: '#c6f0d0',
      furDark: '#86c999',
      belly: '#f8fff9',
      earInner: '#f3b4c0',
      muzzle: '#f3fff6',
      hoof: '#3b5c43',
      hornColor: '#6fbf59',
      hornStyle: 'sprout',
      scarfA: '#2ea859',
      scarfB: '#b4f58f',
      iris: '#235935',
      trail: '#b5f7c2',
      spots: '#6bc485'
    },
    {
      id: 'caramel',
      name: 'Caramel',
      desc: 'Warm toffee swirl',
      cost: 120,
      furLight: '#ffd99e',
      furMid: '#e8a45c',
      furDark: '#b86e30',
      belly: '#fff1d6',
      earInner: '#ffab9e',
      muzzle: '#ffe6c2',
      hoof: '#4e2b17',
      hornColor: '#f5cb7f',
      hornStyle: 'swirl',
      scarfA: '#25a5b0',
      scarfB: '#fff0a8',
      iris: '#4a2610',
      trail: '#ffd991',
      spots: '#c47431'
    },
    {
      id: 'berry',
      name: 'Berry',
      desc: 'Candy cloud fluff',
      cost: 220,
      furLight: '#fff0f7',
      furMid: '#ffc1de',
      furDark: '#eb83b4',
      belly: '#fff9fc',
      earInner: '#ff96b9',
      muzzle: '#ffe3f0',
      hoof: '#7a3f68',
      hornColor: '#ff70a6',
      hornStyle: 'candy',
      scarfA: '#8b5cf6',
      scarfB: '#ffe07a',
      iris: '#6b275c',
      trail: '#ffc4e6',
      spots: '#ff8ec2'
    },
    {
      id: 'astral',
      name: 'Astral',
      desc: 'Starlight sky wanderer',
      cost: 360,
      furLight: '#c8d6ff',
      furMid: '#7289e8',
      furDark: '#3f4fa8',
      belly: '#e9efff',
      earInner: '#9e9eff',
      muzzle: '#dbe4ff',
      hoof: '#222b61',
      hornColor: '#7af7f0',
      hornStyle: 'star',
      scarfA: '#43e0d6',
      scarfB: '#ffe47a',
      iris: '#18245e',
      trail: '#8ffcf5',
      spots: '#ffe885'
    },
    {
      id: 'sunbeam',
      name: 'Sunbeam',
      desc: 'Golden champion goat',
      cost: 550,
      furLight: '#fff9c4',
      furMid: '#ffd54f',
      furDark: '#f59e0b',
      belly: '#fffde7',
      earInner: '#ffab91',
      muzzle: '#fff3c2',
      hoof: '#78440c',
      hornColor: '#fff08a',
      hornStyle: 'crown',
      scarfA: '#ff5d6c',
      scarfB: '#fff6b0',
      iris: '#613305',
      trail: '#ffe875',
      spots: '#fff59d'
    }
  ];

  // Mission templates: 3 active slots stay populated as player completes them
  GG.MISSIONS = [
    { id: 'corn_15', title: 'Snack Time', desc: 'Collect 15 corn in one run', type: 'run_corn', target: 15, reward: 20 },
    { id: 'flip_12', title: 'Gravity Dancer', desc: 'Flip gravity 12 times in one run', type: 'run_flips', target: 12, reward: 20 },
    { id: 'dist_150', title: 'Pasture Sprinter', desc: 'Run 150m in a single run', type: 'run_dist', target: 150, reward: 25 },
    { id: 'total_corn_60', title: 'Corn Collector', desc: 'Collect 60 corn total', type: 'total_corn', target: 60, reward: 30 },
    { id: 'shield_use_1', title: 'Bubble Bounce', desc: 'Block a hit with a shield', type: 'total_shields_used', target: 1, reward: 30 },
    { id: 'world_candy', title: 'Sweet Tooth', desc: 'Reach Candy Canyon (350m)', type: 'run_dist', target: 350, reward: 45 },
    { id: 'close_3', title: 'Daredevil Goat', desc: 'Score 3 close calls in one run', type: 'run_close', target: 3, reward: 35 },
    { id: 'gold_2', title: 'Golden Bite', desc: 'Grab 2 giant golden cobs total', type: 'total_golden', target: 2, reward: 40 },
    { id: 'corn_45', title: 'Harvest Hero', desc: 'Collect 45 corn in one run', type: 'run_corn', target: 45, reward: 45 },
    { id: 'moving_8', title: 'Quick Hooves', desc: 'Pass 8 moving obstacles in one run', type: 'run_moving', target: 8, reward: 50 },
    { id: 'world_starry', title: 'Stargazer', desc: 'Reach Starry Sky (800m)', type: 'run_dist', target: 800, reward: 75 },
    { id: 'total_corn_250', title: 'Corn Baron', desc: 'Collect 250 corn total', type: 'total_corn', target: 250, reward: 65 },
    { id: 'flip_40', title: 'Anti-Gravity Pro', desc: 'Flip gravity 40 times in one run', type: 'run_flips', target: 40, reward: 55 },
    { id: 'shield_use_4', title: 'Tough Cookie', desc: 'Block 4 hits with shields total', type: 'total_shields_used', target: 4, reward: 60 },
    { id: 'dist_1100', title: 'Legend of the Sky', desc: 'Run 1100m in a single run', type: 'run_dist', target: 1100, reward: 100 },
    { id: 'total_corn_600', title: 'Golden Hoard', desc: 'Collect 600 corn total', type: 'total_corn', target: 600, reward: 120 }
  ];

  GG.getSkin = function (id) {
    for (var i = 0; i < GG.SKINS.length; i++) {
      if (GG.SKINS[i].id === id) return GG.SKINS[i];
    }
    return GG.SKINS[0];
  };

  GG.getWorldById = function (id) {
    for (var i = 0; i < GG.WORLDS.length; i++) {
      if (GG.WORLDS[i].id === id) return GG.WORLDS[i];
    }
    return GG.WORLDS[0];
  };

  GG.getWorldIndexAtDistance = function (meters) {
    var idx = 0;
    for (var i = 0; i < GG.WORLDS.length; i++) {
      if (meters >= GG.WORLDS[i].startMeters) idx = i;
    }
    return idx;
  };
})(window.GG = window.GG || {});
