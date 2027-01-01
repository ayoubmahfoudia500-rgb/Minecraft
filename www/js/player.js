const Player = {
  pos: { x: 0, y: 15, z: 0 },
  velY: 0,
  yaw: 0,
  pitch: 0,
  sensitivity: 0.008,
  keys: { forward: false, backward: false, left: false, right: false },
  onGround: false,
  raycaster: new THREE.Raycaster(),

  init(savedData = null) {
    if (savedData && savedData.pos) {
      this.pos = { ...savedData.pos };
    } else {
      const startY = GameWorld.getTerrainHeight(0, 0) + 3;
      this.pos = { x: 0, y: startY, z: 0 };
    }
    this.bindTouchControls();
  },

  bindTouchControls() {
    document.querySelectorAll('.dpad-btn[data-key]').forEach(btn => {
      const key = btn.dataset.key;
      btn.ontouchstart = (e) => { e.preventDefault(); this.keys[key] = true; };
      btn.ontouchend = (e) => { e.preventDefault(); this.keys[key] = false; };
    });

    document.getElementById('btn-jump').ontouchstart = (e) => {
      e.preventDefault();
      if (GameWorld.mode === 'creative') {
        this.pos.y += 1.5;
      } else if (this.onGround) {
        this.velY = 0.22;
        this.onGround = false;
      }
    };

    document.getElementById('btn-break').ontouchstart = (e) => { e.preventDefault(); this.interactBlock(true); };
    document.getElementById('btn-place').ontouchstart = (e) => { e.preventDefault(); this.interactBlock(false); };

    let lastX = 0, lastY = 0;
    const canvas = document.getElementById('game-canvas');
    canvas.ontouchstart = (e) => {
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    };
    canvas.ontouchmove = (e) => {
      const dx = e.touches[0].clientX - lastX;
      const dy = e.touches[0].clientY - lastY;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
      this.yaw -= dx * this.sensitivity;
      this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch - dy * this.sensitivity));
    };
  },

  interactBlock(isBreak) {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), GameWorld.camera);
    const meshes = [];
    GameWorld.chunks.forEach(g => meshes.push(...g.children));
    const hits = this.raycaster.intersectObjects(meshes);

    if (hits.length > 0 && hits[0].distance <= 6) {
      const hit = hits[0];
      const { x, y, z, id } = hit.object.userData;
      if (isBreak) {
        if (id === 20 && GameWorld.mode === 'survival') return;
        GameWorld.setBlockAt(x, y, z, 0);
        UI.addItemToHotbar(id, 1);
        UI.addXP(5);
      } else {
        const selected = UI.getSelectedSlot();
        if (!selected || !selected.id) return;
        const itemData = Textures.items[selected.id];
        if (itemData.food) {
          UI.eatFood(itemData.food);
          return;
        }
        if (itemData.tool) return;
        const n = hit.face.normal;
        GameWorld.setBlockAt(x + n.x, y + n.y, z + n.z, selected.id);
        if (GameWorld.mode === 'survival') UI.consumeSelected();
      }
    }
  },

  update() {
    const speed = 0.14;
    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let nextX = this.pos.x;
    let nextZ = this.pos.z;

    if (this.keys.forward) { nextX += forwardX * speed; nextZ += forwardZ * speed; }
    if (this.keys.backward) { nextX -= forwardX * speed; nextZ -= forwardZ * speed; }
    if (this.keys.left) { nextX -= rightX * speed; nextZ -= rightZ * speed; }
    if (this.keys.right) { nextX += rightX * speed; nextZ += rightZ * speed; }

    if (GameWorld.getBlockAt(Math.round(nextX), Math.round(this.pos.y), Math.round(nextZ)) === 0) {
      this.pos.x = nextX;
      this.pos.z = nextZ;
    }

    if (GameWorld.mode === 'survival') {
      this.velY -= 0.012;
      this.pos.y += this.velY;
      const groundBlock = GameWorld.getBlockAt(Math.round(this.pos.x), Math.floor(this.pos.y - 1.5), Math.round(this.pos.z));
      if (groundBlock > 0) {
        if (this.velY < -0.35) UI.damagePlayer(Math.floor(Math.abs(this.velY) * 10));
        this.pos.y = Math.floor(this.pos.y - 1.5) + 2.5;
        this.velY = 0;
        this.onGround = true;
      }
    }

    GameWorld.camera.position.set(this.pos.x, this.pos.y, this.pos.z);
    GameWorld.camera.rotation.order = 'YXZ';
    GameWorld.camera.rotation.y = this.yaw;
    GameWorld.camera.rotation.x = this.pitch;

    document.getElementById('coords-display').innerText =
      `X: ${Math.round(this.pos.x)} Y: ${Math.round(this.pos.y)} Z: ${Math.round(this.pos.z)}`;

    if (Math.random() < 0.05) GameWorld.updateChunksAroundPlayer();
  }
};
