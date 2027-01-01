const Multiplayer = {
  peer: null,
  channel: null,
  isConnected: false,

  async createLobby() {
    document.getElementById('mp-status').innerText = 'جاري إنشاء الردهة وتوليد ملف الدعوة...';
    this.peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:https://google.com' }] });
    this.channel = this.peer.createDataChannel('craft-sync');
    this.setupChannelEvents();

    const offer = await this.peer.createOffer();
    await this.peer.setLocalDescription(offer);

    this.peer.onicecandidate = (e) => {
      if (!e.candidate) {
        const inviteData = JSON.stringify({
          type: 'offer',
          seed: GameWorld.seed,
          sdp: this.peer.localDescription
        });
        this.downloadInviteFile(inviteData, 'craft-lobby-invite.json');
        document.getElementById('mp-status').innerText = 'تم تنزيل ملف الدعوة! أرسله لصديقك عبر البلوتوث ثم الصق رده في الأسفل.';
      }
    };
  },

  joinLobbyFromFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const data = JSON.parse(e.target.result);
      if (data.type === 'offer') {
        GameWorld.seed = data.seed;
        this.peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:https://google.com' }] });
        this.peer.ondatachannel = (ev) => {
          this.channel = ev.channel;
          this.setupChannelEvents();
        };

        await this.peer.setRemoteDescription(new RTCSessionDescription(data.sdp));
        const answer = await this.peer.createAnswer();
        await this.peer.setLocalDescription(answer);

        this.peer.onicecandidate = (ev) => {
          if (!ev.candidate) {
            const answerPayload = JSON.stringify({ type: 'answer', sdp: this.peer.localDescription });
            this.downloadInviteFile(answerPayload, 'craft-answer.json');
            document.getElementById('mp-handshake-box').value = answerPayload;
            document.getElementById('mp-status').innerText = 'أرسل ملف الرد (craft-answer.json) لصديقك ثم اضغط تأكيد الاتصال.';
          }
        };
      }
    };
    reader.readAsText(file);
  },

  async confirmConnection() {
    const raw = document.getElementById('mp-handshake-box').value.trim();
    if (raw && this.peer) {
      const data = JSON.parse(raw);
      if (data.type === 'answer') {
        await this.peer.setRemoteDescription(new RTCSessionDescription(data.sdp));
      }
    }
    GameWorld.launchGame();
  },

  setupChannelEvents() {
    this.channel.onopen = () => {
      this.isConnected = true;
      document.getElementById('mp-status').innerText = 'متصل بنجاح مع صديقك!';
    };
    this.channel.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'block') {
        GameWorld.setBlockAt(msg.x, msg.y, msg.z, msg.id, false);
      }
    };
  },

  sendData(obj) {
    if (this.channel && this.channel.readyState === 'open') {
      this.channel.send(JSON.stringify(obj));
    }
  },

  downloadInviteFile(content, filename) {
    const blob = new Blob([content], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }
};
