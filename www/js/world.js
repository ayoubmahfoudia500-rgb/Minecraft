const GameWorld = {
  scene: null,
  camera: null,
  renderer: null,
  chunks: new Map(),
  modifiedBlocks: {},
  CHUNK_SIZE: 16,
  WORLD_LIMIT: 2500,
  renderDistance: 3,
  seed: 12345,
  mode: 'survival',
  boxGeo: new THREE.BoxGeometry(1, 1, 1),

  initEngine() {
    Textures.init();
    const canvas = document.getElementById('game-canvas');
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 20, this.renderDistance * 16);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    const sun = new THREE.DirectionalLight(0xffffff, 0.6);
    sun.position.set(50, 100, 50);
    this.scene.add(ambient, sun);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  },

  startNewWorld() {
    const seedInput = document.getElementById('world-seed').value.trim();
    this.seed = seedInput ? this.hashSeed(seedInput) : Math.floor(Math.random() * 999999);
    this.mode = document.getElementById('game-mode').value;
    this.modifiedBlocks = {};
    this.launchGame();
  },

  loadSavedWorld() {
    const saved = localStorage.getItem('craft_pocket_save');
    if (!saved) {
      alert('لا يوجد عالم محفوظ مسبقاً! سيتم إنشاء عالم جديد.');
      return this.startNewWorld();
    }
    const data = JSON.parse(saved);
    this.seed = data.seed;
    this.mode = data.mode;
    this.modifiedBlocks = data.modifiedBlocks || {};
    this.launchGame(data.player);
  },

  saveWorld() {
    const saveData = {
      seed: this.seed,
      mode: this.mode,
      modifiedBlocks: this.modifiedBlocks,
      player: {
        pos: Player.pos,
        hearts: UI.hearts,
        hunger: UI.hunger,
        xp: UI.xp,
        hotbar: UI.hotbar
      }
    };
    localStorage.setItem('craft_pocket_save', JSON.stringify(saveData));
    alert('تم حفظ العالم (5000×5000) بنجاح!');
  },

  launchGame(savedPlayer = null) {
    UI.showScreen('game-hud');
    if (!this.scene) this.initEngine();
    this.clearAllChunks();
    Player.init(savedPlayer);
    UI.initHUD(savedPlayer);
    this.updateChunksAroundPlayer();
    this.animate();
  },

  hashSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = Math.imul(31, h) + str.charCodeAt(i) | 0;
    return Math.abs(h);
  },

  getTerrainHeight(x, z) {
    const s = this.seed * 0.001;
    const h = Math.sin(x * 0.08 + s) * 4 + Math.cos(z * 0.08 + s) * 4 + Math.sin((x + z) * 0.03) * 3;
    return Math.floor(h + 8);
  },

  getBlockAt(x, y, z) {
    if (Math.abs(x) > this.WORLD_LIMIT || Math.abs(z) > this.WORLD_LIMIT) return 20;
    const key = `${x},${y},${z}`;
    if (this.modifiedBlocks.hasOwnProperty(key)) return this.modifiedBlocks[key];

    const h = this.getTerrainHeight(x, z);
    if (y === 0) return 20;
    if (y < h - 2) return 3;
    if (y < h) return 2;
    if (y === h) return 1;
    return 0;
  },

  setBlockAt(x, y, z, id, broadcast = true) {
    if (Math.abs(x) > this.WORLD_LIMIT || Math.abs(z) > this.WORLD_LIMIT) return;
    const key = `${x},${y},${z}`;
    this.modifiedBlocks[key] = id;

    const cx = Math.floor(x / this.CHUNK_SIZE);
    const cz = Math.floor(z / this.CHUNK_SIZE);
    this.rebuildChunk(cx, cz);

    if (broadcast && Multiplayer.isConnected) {
      Multiplayer.sendData({ type: 'block', x, y, z, id });
    }
  },

  updateChunksAroundPlayer() {
    const pcx = Math.floor(Player.pos.x / this.CHUNK_SIZE);
    const pcz = Math.floor(Player.pos.z / this.CHUNK_SIZE);
    const activeKeys = new Set();

    for (let dx = -this.renderDistance; dx <= this.renderDistance; dx++) {
      for (let dz = -this.renderDistance; dz <= this.renderDistance; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        activeKeys.add(key);
        if (!this.chunks.has(key)) this.buildChunk(cx, cz);
      }
    }

    for (const [key, group] of this.chunks.entries()) {
      if (!activeKeys.has(key)) {
        this.scene.remove(group);
        this.chunks.delete(key);
      }
    }
  },

  buildChunk(cx, cz) {
    const group = new THREE.Group();
    const startX = cx * this.CHUNK_SIZE;
    const startZ = cz * this.CHUNK_SIZE;

    for (let x = startX; x < startX + this.CHUNK_SIZE; x++) {
      for (let z = startZ; z < startZ + this.CHUNK_SIZE; z++) {
        const topY = this.getTerrainHeight(x, z);
        for (let y = Math.max(0, topY - 2); y <= topY + 6; y++) {
          const id = this.getBlockAt(x, y, z);
          if (id > 0 && Textures.materials[id]) {
            const mesh = new THREE.Mesh(this.boxGeo, Textures.materials[id]);
            mesh.position.set(x, y, z);
            mesh.userData = { x, y, z, id };
            group.add(mesh);
          }
        }
      }
    }
    this.scene.add(group);
    this.chunks.set(`${cx},${cz}`, group);
  },

  rebuildChunk(cx, cz) {
    const key = `${cx},${cz}`;
    if (this.chunks.has(key)) {
      this.scene.remove(this.chunks.get(key));
      this.chunks.delete(key);
    }
    this.buildChunk(cx, cz);
  },

  clearAllChunks() {
    for (const group of this.chunks.values()) this.scene.remove(group);
    this.chunks.clear();
  },

  animate() {
    requestAnimationFrame(() => this.animate());
    Player.update();
    this.renderer.render(this.scene, this.camera);
  }
};
