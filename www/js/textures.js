const Textures = {
  items: {
    1: { name: 'عشب', color: '#4caf50', top: '#5dbb63', side: '#6d4c41', icon: '🟩', stackable: true },
    2: { name: 'تراب', color: '#795548', icon: '🟫', stackable: true },
    3: { name: 'حجر', color: '#9e9e9e', icon: '🪨', stackable: true },
    4: { name: 'خشب', color: '#6d4c41', icon: '🪵', stackable: true },
    5: { name: 'ألواح خشب', color: '#bcaaa4', icon: '📦', stackable: true },
    6: { name: 'أوراق شجر', color: '#2e7d32', icon: '🌿', stackable: true },
    7: { name: 'رمل', color: '#fff59d', icon: '🟨', stackable: true },
    8: { name: 'زجاج', color: '#b3e5fc', icon: '🪟', stackable: true },
    9: { name: 'طوب', color: '#b71c1c', icon: '🧱', stackable: true },
    10: { name: 'فحم', color: '#212121', icon: '⚫', stackable: true },
    11: { name: 'حديد', color: '#cfd8dc', icon: '⚪', stackable: true },
    12: { name: 'ذهب', color: '#ffd600', icon: '🟡', stackable: true },
    13: { name: 'ألماس', color: '#00e5ff', icon: '💎', stackable: true },
    14: { name: 'طاولة صنع', color: '#8d6e63', icon: '🛠️', stackable: true },
    15: { name: 'فرن', color: '#616161', icon: '🔥', stackable: true },
    16: { name: 'سيف خشبي', color: '#a1887f', icon: '🗡️', tool: true },
    17: { name: 'معول حجري', color: '#90a4ae', icon: '⛏️', tool: true },
    18: { name: 'تفاحة', color: '#e53935', icon: '🍎', food: 4 },
    19: { name: 'خبز', color: '#d4a373', icon: '🍞', food: 6 },
    20: { name: 'بدروك', color: '#111111', icon: '⬛', unbreakable: true }
  },

  materials: {},

  init() {
    for (const [id, data] of Object.entries(this.items)) {
      if (data.tool || data.food) continue;
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = data.color;
      ctx.fillRect(0, 0, 16, 16);

      for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
          if (Math.random() > 0.65) {
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.15)';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      this.materials[id] = new THREE.MeshLambertMaterial({
        map: tex,
        transparent: id == 8,
        opacity: id == 8 ? 0.6 : 1.0
      });
    }
  }
};
