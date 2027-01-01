const UI = {
  hearts: 20,
  hunger: 20,
  xp: 0,
  selectedSlot: 0,
  hotbar: new Array(9).fill(null),
  craftSlots: [null, null, null, null],

  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  },

  openCreateWorld() { this.showScreen('create-world-menu'); },
  openMultiplayer() { this.showScreen('multiplayer-menu'); },
  openSettings() { this.showScreen('settings-menu'); },
  exitGame() { if (confirm('هل تريد الخروج من اللعبة؟')) window.close(); },

  updateChunkSetting(val) {
    document.getElementById('chunk-val').innerText = val;
    GameWorld.renderDistance = parseInt(val);
  },

  initHUD(savedPlayer = null) {
    const statsRow = document.getElementById('survival-bars');
    statsRow.style.display = GameWorld.mode === 'creative' ? 'none' : 'flex';

    if (savedPlayer) {
      this.hearts = savedPlayer.hearts || 20;
      this.hunger = savedPlayer.hunger || 20;
      this.xp = savedPlayer.xp || 0;
      this.hotbar = savedPlayer.hotbar || this.hotbar;
    } else {
      this.hearts = 20;
      this.hunger = 20;
      this.hotbar[0] = { id: 1, count: 64 };
      this.hotbar[1] = { id: 3, count: 64 };
      this.hotbar[2] = { id: 4, count: 64 };
      this.hotbar[3] = { id: 14, count: 1 };
      this.hotbar[4] = { id: 18, count: 10 };
    }

    this.renderStats();
    this.renderHotbar();
    this.renderAllItems();
  },

  renderStats() {
    document.getElementById('hearts-bar').innerText = '❤️'.repeat(Math.ceil(this.hearts / 2));
    document.getElementById('hunger-bar').innerText = '🍗'.repeat(Math.ceil(this.hunger / 2));
    document.getElementById('xp-level').innerText = Math.floor(this.xp / 50);
    document.getElementById('xp-fill').style.width = `${(this.xp % 50) * 2}%`;
  },

  renderHotbar() {
    const container = document.getElementById('hotbar');
    container.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const slotData = this.hotbar[i];
      const div = document.createElement('div');
      div.className = `slot ${this.selectedSlot === i ? 'selected' : ''}`;
      div.onclick = () => { this.selectedSlot = i; this.renderHotbar(); };
      if (slotData && Textures.items[slotData.id]) {
        div.innerHTML = `<span>${Textures.items[slotData.id].icon}</span><span class="slot-count">${slotData.count}</span>`;
      }
      container.appendChild(div);
    }
  },

  getSelectedSlot() { return this.hotbar[this.selectedSlot]; },

  addItemToHotbar(id, count) {
    for (let i = 0; i < 9; i++) {
      if (this.hotbar[i] && this.hotbar[i].id === id) {
        this.hotbar[i].count += count;
        return this.renderHotbar();
      }
    }
    for (let i = 0; i < 9; i++) {
      if (!this.hotbar[i]) {
        this.hotbar[i] = { id, count };
        return this.renderHotbar();
      }
    }
  },

  consumeSelected() {
    const s = this.hotbar[this.selectedSlot];
    if (!s) return;
    s.count--;
    if (s.count <= 0) this.hotbar[this.selectedSlot] = null;
    this.renderHotbar();
  },

  damagePlayer(dmg) {
    this.hearts = Math.max(0, this.hearts - dmg);
    this.renderStats();
    if (this.hearts === 0) {
      alert('لقد سقطت! ستعود لنقطة البداية.');
      this.hearts = 20;
      Player.pos = { x: 0, y: 20, z: 0 };
      this.renderStats();
    }
  },

  eatFood(amount) {
    this.hunger = Math.min(20, this.hunger + amount);
    this.hearts = Math.min(20, this.hearts + 2);
    this.consumeSelected();
    this.renderStats();
  },

  addXP(pts) {
    this.xp += pts;
    this.renderStats();
  },

  toggleInventory() {
    document.getElementById('inventory-modal').classList.toggle('hidden');
  },

  togglePause() {
    if (confirm('العودة إلى شاشة البداية؟ (تأكد من الضغط على حفظ أولاً)')) {
      this.showScreen('main-menu');
    }
  },

  renderAllItems() {
    const grid = document.getElementById('all-items-grid');
    grid.innerHTML = '';
    for (const [id, item] of Object.entries(Textures.items)) {
      const div = document.createElement('div');
      div.className = 'slot';
      div.title = item.name;
      div.innerHTML = `<span>${item.icon}</span>`;
      div.onclick = () => {
        this.addItemToHotbar(parseInt(id), 64);
        this.placeInCraftSlot(parseInt(id));
      };
      grid.appendChild(div);
    }
  },

  placeInCraftSlot(id) {
    const idx = this.craftSlots.indexOf(null);
    if (idx !== -1) {
      this.craftSlots[idx] = id;
      this.updateCrafting();
    }
  },

  clearCraftSlot(idx) {
    this.craftSlots[idx] = null;
    this.updateCrafting();
  },

  updateCrafting() {
    const slots = document.querySelectorAll('.craft-slot');
    this.craftSlots.forEach((id, i) => {
      slots[i].innerText = id ? Textures.items[id].icon : '';
    });
    const resDiv = document.getElementById('craft-result');
    if (this.craftSlots.includes(4) && this.craftSlots.filter(x => x !== null).length === 1) {
      resDiv.innerText = Textures.items[5].icon;
      resDiv.dataset.resultId = 5;
    } else if (this.craftSlots.every(x => x === 5)) {
      resDiv.innerText = Textures.items[14].icon;
      resDiv.dataset.resultId = 14;
    } else {
      resDiv.innerText = '';
      delete resDiv.dataset.resultId;
    }
  },

  takeCraftResult() {
    const resDiv = document.getElementById('craft-result');
    if (resDiv.dataset.resultId) {
      this.addItemToHotbar(parseInt(resDiv.dataset.resultId), 4);
      this.craftSlots = [null, null, null, null];
      this.updateCrafting();
    }
  }
};
