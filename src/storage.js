(function (GG) {
  'use strict';

  var KEY = 'gravity_goat_save_v1';

  function defaultSave() {
    return {
      version: 1,
      corn: 0,
      bestDist: 0,
      totalCorn: 0,
      totalGolden: 0,
      totalShieldsUsed: 0,
      totalRuns: 0,
      tutorialDone: false,
      muted: false,
      selectedSkin: 'barnaby',
      unlockedSkins: ['barnaby'],
      selectedWorld: 'farm',
      unlockedWorlds: ['farm'],
      completedMissions: [],
      activeMissions: ['corn_15', 'flip_12', 'dist_150']
    };
  }

  function safeRead() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function safeWrite(obj) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(obj));
    } catch (e) {
      // Ignore storage quota or sandboxed iframe blocks gracefully
    }
  }

  GG.Storage = {
    data: defaultSave(),

    load: function () {
      var parsed = safeRead();
      var base = defaultSave();
      if (parsed && typeof parsed === 'object') {
        for (var k in base) {
          if (Object.prototype.hasOwnProperty.call(parsed, k)) {
            base[k] = parsed[k];
          }
        }
        // Sanity checks
        if (!Array.isArray(base.unlockedSkins) || base.unlockedSkins.indexOf('barnaby') === -1) {
          base.unlockedSkins = ['barnaby'];
        }
        if (!Array.isArray(base.unlockedWorlds) || base.unlockedWorlds.indexOf('farm') === -1) {
          base.unlockedWorlds = ['farm'];
        }
        if (!Array.isArray(base.completedMissions)) base.completedMissions = [];
        if (!Array.isArray(base.activeMissions)) base.activeMissions = [];
        if (typeof base.corn !== 'number' || !isFinite(base.corn) || base.corn < 0) base.corn = 0;
        if (typeof base.bestDist !== 'number' || !isFinite(base.bestDist) || base.bestDist < 0) base.bestDist = 0;
      }
      this.data = base;
      this.refillMissions();
      return this.data;
    },

    save: function () {
      safeWrite(this.data);
    },

    refillMissions: function () {
      var d = this.data;
      // Clean out already-completed missions from active list
      d.activeMissions = d.activeMissions.filter(function (id) {
        return d.completedMissions.indexOf(id) === -1 && GG.MISSIONS.some(function (m) { return m.id === id; });
      });
      // Add new missions up to 3 active slots
      for (var i = 0; i < GG.MISSIONS.length && d.activeMissions.length < 3; i++) {
        var m = GG.MISSIONS[i];
        if (d.completedMissions.indexOf(m.id) === -1 && d.activeMissions.indexOf(m.id) === -1) {
          d.activeMissions.push(m.id);
        }
      }
    },

    unlockWorldIfReached: function (meters) {
      var d = this.data;
      var unlockedNew = [];
      for (var i = 0; i < GG.WORLDS.length; i++) {
        var w = GG.WORLDS[i];
        if (meters >= w.unlockMeters && d.unlockedWorlds.indexOf(w.id) === -1) {
          d.unlockedWorlds.push(w.id);
          unlockedNew.push(w);
        }
      }
      if (unlockedNew.length) this.save();
      return unlockedNew;
    },

    reset: function () {
      this.data = defaultSave();
      this.save();
      return this.data;
    }
  };
})(window.GG = window.GG || {});
