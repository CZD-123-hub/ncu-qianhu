/**
 * Zero-asset procedural Web Audio campus soundscape:
 * - Soft lakeside breeze & subtle birdsong in daytime clear weather
 * - Gentle rain ambience when weather === 'rain' (muffled softly indoors)
 * - Spatial fountain rush near Zhengqi Plaza
 * - Soft rhythmic footsteps synced with walking phase
 */
export class CampusAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.windGain = null;
    this.rainGain = null;
    this.fountainGain = null;
    this.screechGain = null;
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.birdTimer = 2.5;
    this.chimeTimer = 18.0;
    this.cricketTimer = 1.8;
    this.lastStepSign = 1;
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0;
    this.master.connect(this.ctx.destination);

    // Generate 3s looping pink-ish noise buffer shared by wind, rain & fountain
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 3, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.12) * 0.35;
    }

    const makeLoop = (filterType, freq, q) => {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const flt = this.ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.value = freq;
      flt.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      src.connect(flt).connect(g).connect(this.master);
      src.start();
      return g;
    };

    this.windGain = makeLoop('bandpass', 420, 0.7);
    this.rainGain = makeLoop('highpass', 1100, 0.5);
    this.fountainGain = makeLoop('bandpass', 1450, 0.9);
    this.noiseBuf = buf;
  }

  playBounce(){
    if(!this.ctx||!this.enabled)return;
    const t=this.ctx.currentTime;
    const osc=this.ctx.createOscillator(), gain=this.ctx.createGain();
    osc.frequency.setValueAtTime(162,t);
    osc.frequency.exponentialRampToValueAtTime(63,t+.092);
    gain.gain.setValueAtTime(.14,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.17);
    osc.connect(gain).connect(this.master);
    osc.start();osc.stop(t+.18);
  }

  playDoor() {
    if(!this.enabled || !this.noiseBuf) return;
    const ctx=this.ctx, t=ctx.currentTime;
    const motor=ctx.createBufferSource(), band=ctx.createBiquadFilter(), gain=ctx.createGain();
    motor.buffer=this.noiseBuf;
    band.type='bandpass';
    band.frequency.setValueAtTime(420,t);
    band.frequency.exponentialRampToValueAtTime(960,t+.24);
    band.frequency.exponentialRampToValueAtTime(320,t+.54);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.linearRampToValueAtTime(.075,t+.12);
    gain.gain.exponentialRampToValueAtTime(.001,t+.54);
    motor.connect(band).connect(gain).connect(this.master);
    motor.start(t,0,.55);
  }

  playJumpPush() {
    if (!this.ctx || !this.enabled || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 820;
    flt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    src.connect(flt).connect(g).connect(this.master);
    src.start(now, Math.random() * 1.5, 0.10);
  }

  playLandImpact(surface = 'stone', impactStrength = 1.0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const amp = Math.min(1.4, Math.max(0.45, impactStrength));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const baseF = surface === 'wood' ? 115 : surface === 'grass' ? 78 : 102;
    osc.frequency.setValueAtTime(baseF + Math.random() * 14, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
    g.gain.setValueAtTime(0.085 * amp, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.14);
    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = surface === 'grass' ? 1600 : surface === 'wood' ? 520 : 980;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.065 * amp, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(flt).connect(ng).connect(this.master);
      src.start(now, Math.random() * 1.8, 0.10);
    }
  }

  toggle() {
    if (!this.ctx) this._initContext();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.55 : 0.0, now + 0.25);
    return this.enabled;
  }

  _playBirdChirp() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    const baseFreq = 2600 + Math.random() * 1400;
    for (let i = 0; i < notes; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.14;
      osc.frequency.setValueAtTime(baseFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.18 + Math.random() * 0.14), t0 + 0.06);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t0 + 0.11);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.032, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(g).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    }
  }

  _playCampusChime(attenuation = 0.55) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Soft distant NCU campus tower/PA pentatonic class-bell chime (C5-E5-G5-C6, warm low-pass filtered!)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1450;
    lp.connect(this.master);
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.42;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.022 * attenuation, t0 + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.35);
      osc.connect(g).connect(lp);
      osc.start(t0);
      osc.stop(t0 + 1.4);
    });
  }

  _playCricketTrill() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const baseF = 4150 + Math.random() * 480;
    for (let i = 0; i < 4; i++) {
      const t0 = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseF, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.011, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      osc.connect(g).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    }
  }

  _playFootstep(surface = 'stone', sprinting = false, wet = false) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const vol = sprinting ? 1.32 : 0.92;
    if (wet && (surface === 'stone' || surface === 'asphalt') && this.noiseBuf) {
      // Crisp wet puddle footstep splash (v22 #4!)
      const sSrc = this.ctx.createBufferSource();
      sSrc.buffer = this.noiseBuf;
      const sFlt = this.ctx.createBiquadFilter();
      sFlt.type = 'bandpass';
      sFlt.frequency.setValueAtTime(2900 + Math.random() * 600, now);
      sFlt.frequency.exponentialRampToValueAtTime(1100, now + 0.11);
      sFlt.Q.value = 1.1;
      const sG = this.ctx.createGain();
      sG.gain.setValueAtTime(0.068 * vol, now);
      sG.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      sSrc.connect(sFlt).connect(sG).connect(this.master);
      sSrc.start(now, Math.random() * 1.8, 0.13);
    }
    if (surface === 'grass' && this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1850 + Math.random() * 450;
      flt.Q.value = 0.9;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.055 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      src.connect(flt).connect(g).connect(this.master);
      src.start(now, Math.random() * 2.0, 0.095);
      return;
    }
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = surface === 'wood' ? 'sine' : 'triangle';
    const f = surface === 'wood' ? 148 : surface === 'interior' ? 195 : surface === 'asphalt' ? 114 : 138;
    osc.frequency.setValueAtTime(f + Math.random() * 28, now);
    osc.frequency.exponentialRampToValueAtTime(surface === 'wood' ? 62 : 46, now + 0.058);
    g.gain.setValueAtTime(0.048 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.072);

    // Subtle crisp grit scuff transient on asphalt & granite sneakers (breaks sterile synth thump!)
    if ((surface === 'asphalt' || surface === 'stone') && this.noiseBuf) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuf;
      const nFlt = this.ctx.createBiquadFilter();
      nFlt.type = 'bandpass';
      nFlt.frequency.value = surface === 'asphalt' ? 2400 : 1650;
      nFlt.Q.value = 1.4;
      const nG = this.ctx.createGain();
      nG.gain.setValueAtTime((surface === 'asphalt' ? 0.036 : 0.022) * vol, now + 0.012);
      nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
      nSrc.connect(nFlt).connect(nG).connect(this.master);
      nSrc.start(now + 0.012, Math.random() * 2.0, 0.055);
    }
  }

  _roomSound(id,pos,yaw,reader){
    const library=id?.startsWith('library');
    const dishes=id==='canteen';
    const ctx=this.ctx,t=ctx.currentTime;
    const source=reader?.root.position;
    const typing=reader?.studyKind==='laptop';
    const dx=(source?.x??(Math.random()-.5)*12)-pos.x,dz=(source?.z??(dishes?-3:0))-pos.z;
    const dist=Math.hypot(dx,dz);
    const pan=ctx.createStereoPanner();
    pan.pan.value=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,dist);
    pan.connect(this.master);
    if(id==='gym'){
      // 场地落球的短低音及墙面一次回声。共用空间声像和总音量。
      for(const delay of [0,.089]){
        const tone=ctx.createOscillator(),g=ctx.createGain(),at=t+delay;
        tone.frequency.setValueAtTime(154,at);tone.frequency.exponentialRampToValueAtTime(61,at+.145);
        g.gain.setValueAtTime((delay?.014:.048)/(1+.12*dist),at);
        g.gain.exponentialRampToValueAtTime(.0001,at+.19);
        tone.connect(g).connect(pan);tone.start(at);tone.stop(at+.2);
      }
      return;
    }
    if(typing){
      let start=t;
      for(let i=0;i<4;i++){
        const click=ctx.createBufferSource(),band=ctx.createBiquadFilter(),key=ctx.createGain();
        click.buffer=this.noiseBuf;
        band.type='bandpass';band.frequency.value=1400+Math.random()*800;
        key.gain.setValueAtTime(.026/(1+dist*.22),start);
        key.gain.exponentialRampToValueAtTime(.0001,start+.045);
        click.connect(band).connect(key).connect(pan);
        click.start(start,Math.random(),.05);
        start+=.085+Math.random()*.12;
      }
      return;
    }
    const gain=ctx.createGain();
    const length=library?.33:dishes?.22:.12;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime((library?.041:dishes?.018:.024)/(1+dist*.13),t+(library?.11:.009));
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    gain.connect(pan);
    if(dishes){
      for(const freq of [1360,2220,3480]){
        const tone=ctx.createOscillator();
        tone.frequency.value=freq*(.91+.18*Math.random());
        tone.connect(gain);tone.start(t);tone.stop(t+length);
      }
    } else {
      const noise=ctx.createBufferSource(),band=ctx.createBiquadFilter();
      noise.buffer=this.noiseBuf;
      band.type='bandpass';band.frequency.value=library?2100:1100;
      band.frequency.exponentialRampToValueAtTime(library?580:2400,t+length);
      noise.connect(band).connect(gain);noise.start(t,Math.random(),length);
    }
  }

  update(dt, { roomId,people,door,yaw=0,playerPos, walkPhase, moving, sprinting = false, surface = 'stone', grounded, weather, nightFactor, isInterior, fountainPos }) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    if(isInterior&&roomId==='gym'){
      for(const n of people||[])if(n.bounce){
        n.bounce=false;
        if(n.inst.root.visible&&now-(this.lastBounceAt??-1)>.16){
          this.lastBounceAt=now;this._roomSound('gym',playerPos,yaw,n.inst);
        }
      }
    }
    if(isInterior&&(roomId?.startsWith('library')||['canteen','classroom','dorm'].includes(roomId))){
      this.roomTimer=(this.roomTimer??1.5)-dt;
      if(this.roomTimer<=0){
        if(roomId.startsWith('library')){
          const readers=people.map(n=>n.inst).filter(n=>n.studyKit?.visible&&n.root.visible&&
            (n.studyKind==='book'||n.studyKind==='laptop'));
          if(readers.length)this._roomSound(roomId,playerPos,yaw,readers[Math.floor(Math.random()*readers.length)]);
        }else this._roomSound(roomId,playerPos,yaw);
        this.roomTimer=roomId==='canteen'?1+Math.random()*2:roomId==='dorm'?12+Math.random()*14:4+Math.random()*8;
      }
    }
    // 楼梯间反射的短促鞋跟声与实际脚步相位对齐，沿用全局静音开关。
    if(roomId==='stairs'&&moving&&grounded&&Math.sign(Math.sin(walkPhase))!==this.lastStepSign&&this.stairAt!==now&&now-(this.stairAt??-1)>.22){
      this.stairAt=now;
      const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();
      osc.frequency.setValueAtTime(152,now);osc.frequency.exponentialRampToValueAtTime(76,now+.1);
      gain.gain.setValueAtTime(.025,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.16);
      osc.connect(gain).connect(this.master);osc.start(now);osc.stop(now+.17);
    }
    // Gentle wind ambience (softer indoors)
    const opening=isInterior&&door?.leaves?door.open*Math.max(0,1-Math.hypot(playerPos.x-door.x,playerPos.z-door.z)/5):0;
    const targetWind = isInterior ? 0.03+.075*opening : (weather === 'rain' ? 0.16 : 0.11);
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);

    // Rain patter
    const targetRain = weather === 'rain' ? (isInterior ? 0.045+.13*opening : 0.2) : 0.0;
    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.35);

    // Spatial fountain rush near Zhengqi Plaza
    let targetFountain = 0;
    if (!isInterior && fountainPos) {
      const d = Math.hypot(playerPos.x - fountainPos.x, playerPos.z - fountainPos.z);
      if (d < 85) targetFountain = Math.max(0, 1 - d / 85) * 0.18;
    }
    // 借用滤波水声，桥边与岸边逐渐淡入，室内关闭。
    if(!isInterior){
      const d=Math.hypot(playerPos.x-Math.max(337,Math.min(374,playerPos.x)),playerPos.z+1218);
      const lap=.046+.013*Math.sin(now*1.8)+.007*Math.sin(now*3.1);
      targetFountain+=Math.max(0,1-d/32)*lap;
    }
    this.fountainGain.gain.setTargetAtTime(targetFountain, now, 0.25);

    // Occasional natural birdsong & distant melodic campus chime during daytime clear/overcast weather outdoors
    if (!isInterior && nightFactor < 0.35 && weather !== 'rain') {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this._playBirdChirp();
        this.birdTimer = 4.5 + Math.random() * 6.5;
      }
      this.chimeTimer -= dt;
      if (this.chimeTimer <= 0) {
        const dLib = Math.hypot(playerPos.x + 133, playerPos.z + 264);
        const dTeach = Math.hypot(playerPos.x - 300, playerPos.z + 990);
        const nearDist = Math.min(dLib, dTeach);
        const att = Math.max(0.28, 1.0 - nearDist / 900);
        this._playCampusChime(att);
        this.chimeTimer = 48 + Math.random() * 28;
      }
    } else if (!isInterior && nightFactor >= 0.35 && weather !== 'rain') {
      // Soft Jiangnan summer evening crickets outdoors at dusk/night!
      this.cricketTimer -= dt;
      if (this.cricketTimer <= 0) {
        this._playCricketTrill();
        this.cricketTimer = 2.6 + Math.random() * 4.2;
      }
    }

    // Surface-aware footstep sound synced to walk/run stride zero-crossing
    if (moving && grounded) {
      const s = Math.sin(walkPhase) >= 0 ? 1 : -1;
      if (s !== this.lastStepSign) {
        this.lastStepSign = s;
        const isWet = !isInterior && (weather === 'rain' || weather === 'after_rain');
        this._playFootstep(isInterior ? 'interior' : surface, sprinting, isWet);
      }
    }
  }
}
