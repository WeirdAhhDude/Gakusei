// Gakusei — players and the ball: movement, stamina, adrenaline & the Zone, and every action
// (dribble, gather, shoot, layup, pass, jump, steal, rush, defend/screen). The user and the AI call the
// exact same methods, so everything the player can do, NPCs can do too.
'use strict';
(function (GK) {
  const C = GK.COURT, G = 9.81, BALL_R = 0.12;
  const M = () => GK.match;

  // ================================================================ PLAYER
  class Player {
    constructor(d, team) {
      Object.assign(this, { d, id: d.id, name: d.name, team, r: d.r, brain: d.brain, user: !!d.user });
      this.x = 14; this.y = 7.5; this.vx = 0; this.vy = 0; this.z = 0; this.vz = 0; this.face = 0;
      this.stamina = 100; this.restT = 0; this.adren = 0; this.zoneT = 0; this.lowT = 0; this.cramp = false;
      this.state = 'free'; this.stateT = 0;
      this.in = { mx: 0, my: 0, mag: 0, sprint: false, stance: false };
      this.dribbling = false; this.pickedUp = false; this.steps = 0; this.stepAcc = 0; this.meterT = 0; this.gatherRun = false;
      this.dribHold = false; this.invulnT = 0; this.offT = 0; this.downT = 0; this.rushT = 0; this.rushCd = 0; this.stealCd = 0; this.jumpCd = 0;
      this.setT = 0; this.keyT = 0; this.cone = null; this.bubble = null; this.anim = 0; this.frame = 0; this.pulse = 0;
      this.st = { pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, oreb: 0, dreb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, pm: 0, sec: 0 };
      const T = team.def;
      this.look = { skin: d.skin || '#e8b58e', hair: d.hair || '#1c1a1e', hairStyle: 'short', jersey: T.jersey, trim: T.trim, shorts: T.shorts, num: T.num, n: d.num, h: d.r.height, shoe: T.id === 'home' ? '#26262e' : '#f0f0ea', sock: '#f4f4f0' };
      GK.sprites.lookKey(this.look);
    }
    get hasBall() { return M().ball.holder === this; }
    get height() { return this.r.height / 100; }
    get reach() { return this.height * 1.31 + this.z; } // standing reach ≈ 1.31 × height
    get onOffense() { return M().poss === this.team.i; }
    get speed() { return Math.hypot(this.vx, this.vy); }
    get attackSide() { return this.team.attack; }
    get defendSide() { return 1 - this.team.attack; }
    rating(k) { return (this.r[k] || 50) + (this.zoneT > 0 ? 12 : 0); }
    say(text, dur = 1.6) { this.bubble = { text, t: dur }; GK.emit('say', { p: this, text }); }

    // --- movement limits
    maxSpeed() {
      const r = this.r;
      let walk = 3.3 + (r.speed - 50) * 0.016, sprint = 5.5 + (r.speed - 50) * 0.035;
      if (this.zoneT > 0) { walk *= 1.08; sprint *= 1.12; }
      if (this.hasBall && this.dribbling) sprint *= 0.93;
      if (this.in.stance) return Math.min(walk, 3.1 + (r.perD - 50) * 0.015) * (this.dribHold ? 0.6 : 1);
      if (this.dribHold) return 1.4;
      const tired = this.stamina < 10 ? 0.78 : this.stamina < 30 ? 0.9 : 1;
      const canSprint = this.in.sprint && this.stamina > 4 && !this.cramp;
      let v = canSprint ? sprint : walk * Math.min(1, this.in.mag / 0.85);
      if (this.cramp) v *= 0.55;
      if (this.offT > 0) v *= 0.4;
      if (this.state === 'gather') v = Math.min(v, 3.6);
      return v * tired;
    }
    accel() { return 14 + (this.r.accel - 50) * 0.12; }

    // --- stamina: big pool, drains fast when you push, slow to come back (faster the longer you rest)
    exert(n) { this.stamina = Math.max(0, this.stamina - n * (this.zoneT > 0 ? 0.5 : 1) * (1.25 - this.r.stamina / 200)); this.restT = 0; }
    tickStamina(dt) {
      const sprinting = this.in.sprint && this.speed > 4.6 && this.state !== 'down';
      if (sprinting) this.exert(2.8 * dt);
      else if (this.dribHold) this.exert(0.5 * dt);
      else if (this.speed > 3.4) this.restT += dt * 0.3; // jogging: barely recovers
      else this.restT += dt;
      if (!sprinting) {
        const rate = (0.25 + Math.min(20, this.restT) * 0.12) * (0.6 + this.r.stamina / 120) * (this.speed < 0.4 ? 1.25 : 1);
        this.stamina = Math.min(100, this.stamina + rate * dt);
      }
      if (this.stamina < 8) this.lowT += dt; else this.lowT = Math.max(0, this.lowT - dt * 2);
      // run yourself into the ground for too long and something gives
      if (!this.cramp && this.lowT > 12 && Math.random() < dt * 0.04) { this.cramp = true; GK.emit('cramp', this); }
    }
    addAdren(n) {
      if (this.zoneT > 0) return;
      this.adren = GK.clamp(this.adren + n, 0, 100);
      if (this.adren >= 100 && (this.d.zone || 0) > 0.25) GK.emit('zone', this);
    }

    // ---------------------------------------------------------------- actions
    canAct() { return this.state !== 'down' && this.state !== 'shoot' && this.state !== 'layup' && this.state !== 'pass' && M().phase !== 'dead'; }
    // pick up the dribble (or the ball you just caught) to shoot/pass: you pulse white, can take 2 steps
    gather() {
      if (!this.hasBall || this.state === 'gather' || !this.canAct()) return false;
      this.gatherRun = this.speed > 4.4;
      this.dribbling = false; this.pickedUp = true; this.dribHold = false; this.cone = null;
      this.state = 'gather'; this.stateT = 0; this.steps = 0; this.stepAcc = 0; this.meterT = 0;
      return true;
    }
    // release = shoot. Near the hoop on the move it's a layup (or a dunk for the bouncy ones)
    shoot(quality) {
      if (!this.hasBall) return false;
      if (this.state !== 'gather') { if (!this.gather()) return false; }
      const side = this.attackSide, d = C.distHoop(this.x, this.y, side);
      const toward = Math.cos(GK.angDiff(Math.atan2(C.hoopY - this.y, C.hoopX[side] - this.x), Math.atan2(this.vy, this.vx))) > 0.3;
      const moving = (this.gatherRun || this.steps >= 1) && toward;
      this.shotQ = quality == null ? null : quality;
      if (d < 3.1 && (moving || d < 1.6)) {
        this.state = 'layup'; this.stateT = 0;
        this.dunk = (this.r.dunk >= 60 || this.zoneT > 0) && d < 2.2 && this.gatherRun && this.stamina > 25 && Math.random() < 0.35 + (this.r.dunk - 60) / 80;
        const a = Math.atan2(C.hoopY - this.y, C.hoopX[side] - this.x); this.face = a;
        this.vx = Math.cos(a) * Math.min(3.5, d * 1.6); this.vy = Math.sin(a) * Math.min(3.5, d * 1.6);
        this.vz = Math.sqrt(2 * G * this.jumpH() * (this.dunk ? 1.25 : 1));
        this.exert(2.5);
      } else {
        this.state = 'shoot'; this.stateT = 0; this.vx *= 0.2; this.vy *= 0.2;
        this.face = Math.atan2(C.hoopY - this.y, C.hoopX[side] - this.x);
        this.vz = Math.sqrt(2 * G * this.jumpH() * 0.55);
        this.exert(1.5);
      }
      return true;
    }
    jumpH() { return (0.42 + this.r.jump * 0.0055) * (this.stamina < 15 ? 0.8 : 1) * (this.zoneT > 0 ? 1.15 : 1); }
    passTo(target, lob) {
      if (!this.hasBall || !target || target === this || target.team !== this.team || !this.canAct()) return false;
      if (this.state !== 'gather') { this.dribbling = false; this.pickedUp = true; }
      this.state = 'pass'; this.stateT = 0; this.passTarget = target; this.passLob = !!lob; this.cone = null;
      this.face = Math.atan2(target.y - this.y, target.x - this.x);
      return true;
    }
    // directional jump (block, contest, rebound, tip a lob)
    jump(ang) {
      if (this.hasBall || !this.canAct() || this.z > 0.01 || this.jumpCd > 0 || this.stamina < 3) return false;
      this.state = 'jump'; this.stateT = 0; this.vz = Math.sqrt(2 * G * this.jumpH());
      if (ang != null) { const lean = 1.6; this.vx = this.vx * 0.4 + Math.cos(ang) * lean; this.vy = this.vy * 0.4 + Math.sin(ang) * lean; this.face = ang; }
      this.exert(3.5); this.jumpCd = 0.35; this.cone = null;
      return true;
    }
    steal(ang) {
      if (this.hasBall || !this.canAct() || this.stealCd > 0) return false;
      this.state = 'steal'; this.stateT = 0; this.stealAng = ang == null ? this.face : ang; this.face = this.stealAng; this.stealDone = false;
      this.exert(2); this.stealCd = 0.8; this.cone = null;
      return true;
    }
    rush(ang) {
      if (!this.canAct() || this.rushCd > 0 || this.stamina < 6 || this.state === 'gather') return false;
      if (ang == null) ang = this.in.mag > 0.2 ? Math.atan2(this.in.my, this.in.mx) : this.face;
      const v = 8.6 + (this.r.accel - 50) * 0.05 + (this.zoneT > 0 ? 1 : 0);
      this.vx = Math.cos(ang) * v; this.vy = Math.sin(ang) * v; this.face = ang;
      this.rushT = 0.28; this.rushCd = 0.9; this.exert(6);
      if (this.hasBall && this.dribbling) this.dribT = 0;
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y });
      return true;
    }
    // hold DRIBBLE: keep dribbling in place (exposed); release: a quick move + a moment where nobody can steal it
    dribbleHold(on) {
      if (!this.hasBall || !this.dribbling) { this.dribHold = false; return false; }
      this.dribHold = !!on; return true;
    }
    dribbleMove(ang) {
      if (!this.hasBall || !this.dribbling) { this.dribHold = false; return false; }
      this.dribHold = false;
      if (ang == null) ang = this.in.mag > 0.2 ? Math.atan2(this.in.my, this.in.mx) : this.face;
      const v = 6.6 + (this.r.handle - 50) * 0.04;
      this.vx = Math.cos(ang) * v; this.vy = Math.sin(ang) * v; this.face = ang;
      this.rushT = 0.2; this.invulnT = 0.55 + (this.r.handle - 50) * 0.004; this.exert(3.5);
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y });
      GK.emit('sfx', 'squeak');
      return true;
    }
    knockDown(t = 1.2) {
      if (this.hasBall) { M().ball.drop(this); }
      this.state = 'down'; this.stateT = 0; this.downT = t; this.vx *= 0.3; this.vy *= 0.3; this.dribHold = false; this.cone = null;
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y, n: 8 });
    }

    // ---------------------------------------------------------------- per-frame update
    update(dt) {
      const m = M(), ball = m.ball;
      this.stateT += dt;
      for (const k of ['invulnT', 'offT', 'rushT', 'rushCd', 'stealCd', 'jumpCd']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
      if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
      if (this.zoneT > 0) { this.zoneT -= dt; this.adren = Math.max(0, this.adren - dt * 100 / 16); if (this.zoneT <= 0) { this.zoneT = 0; this.adren = 0; GK.emit('zoneEnd', this); } }
      else this.adren = Math.max(0, this.adren - dt * 0.6);
      this.tickStamina(dt);
      this.pulse = this.state === 'gather' ? (this.pulse + dt * 6) % (Math.PI * 2) : 0;

      // ---- state machine
      if (this.state === 'down') { this.vx *= 0.85; this.vy *= 0.85; if (this.stateT >= this.downT) { this.state = 'free'; this.stateT = 0; } }
      if (this.state === 'gather') {
        this.meterT += dt;
        // steps: moving while holding the ball counts steps — the third one is a travel
        if (this.speed > 0.9) {
          this.stepAcc += dt * GK.clamp(this.speed / 3.6, 0.5, 1.3);
          if (this.stepAcc >= 0.3) { this.stepAcc -= 0.3; this.steps++; if (this.steps > 2) { m.ref.travel(this); return; } }
        }
      }
      if (this.state === 'pass' && this.stateT >= 0.12) {
        const t = this.passTarget; this.state = 'free'; this.stateT = 0;
        if (t && this.hasBall) ball.launchPass(this, t, this.passLob);
      }
      if (this.state === 'steal' && !this.stealDone && this.stateT >= 0.12) { this.stealDone = true; m.ref.resolveSteal(this); }
      if (this.state === 'steal' && this.stateT >= 0.28) { this.state = 'free'; this.stateT = 0; }

      // ---- vertical (jumps, shots, layups)
      if (this.z > 0 || this.vz > 0) {
        this.z += this.vz * dt; this.vz -= G * dt;
        if (this.state === 'shoot' && !this.released && this.vz <= 0.6) { this.released = true; ball.launchShot(this, 'jumper'); }
        if (this.state === 'layup' && !this.released && (this.vz <= 1.2 || C.distHoop(this.x, this.y, this.attackSide) < 0.9)) { this.released = true; ball.launchShot(this, this.dunk ? 'dunk' : 'layup'); }
        if (this.z <= 0) {
          this.z = 0; this.vz = 0;
          if (this.state === 'shoot' || this.state === 'layup') { if (!this.released && this.hasBall) ball.launchShot(this, 'jumper'); this.released = false; this.state = 'free'; this.stateT = 0; this.pickedUp = false; }
          if (this.state === 'jump') { this.state = 'free'; this.stateT = 0; this.offT = 0.12; }
          GK.emit('sfx', 'land');
        }
      }

      // ---- horizontal movement
      const air = this.z > 0.02;
      if (this.rushT > 0 || air || this.state === 'down') {
        if (!air) { const f = Math.pow(0.04, dt); if (this.rushT <= 0) { this.vx *= f; this.vy *= f; } }
      } else if (this.state === 'shoot' || this.state === 'pass') {
        this.vx *= Math.pow(0.001, dt); this.vy *= Math.pow(0.001, dt);
      } else {
        const vmax = this.maxSpeed(), mag = Math.min(1, this.in.mag);
        let tx = 0, ty = 0;
        if (mag > 0.08) { const a = Math.atan2(this.in.my, this.in.mx); tx = Math.cos(a) * vmax; ty = Math.sin(a) * vmax; }
        const ax = tx - this.vx, ay = ty - this.vy, dv = Math.hypot(ax, ay), maxDv = (mag > 0.08 ? this.accel() : 22) * dt;
        if (dv > maxDv) { this.vx += ax / dv * maxDv; this.vy += ay / dv * maxDv; } else { this.vx = tx; this.vy = ty; }
        // sharp cuts squeak
        if (dv > 6 && this.speed > 3 && Math.random() < 0.05) GK.emit('sfx', 'squeak');
      }
      this.x += this.vx * dt; this.y += this.vy * dt;
      // NPCs know the half-court line: once the ball is in the frontcourt they don't carry it (or catch it) back over
      const mm = GK.match;
      if (mm && mm.inFront && mm.phase === 'live' && mm.poss === this.team.i && (!this.user || mm.autoplay)) {
        const f = ball.flight, mine = this.hasBall || (f && f.kind === 'pass' && !f.free && f.to === this);
        if (mine) {
          const half = C.L / 2, side = this.attackSide;
          if (side === 1 && this.x < half + 0.12) { this.x = half + 0.12; if (this.vx < 0) this.vx = 0; }
          if (side === 0 && this.x > half - 0.12) { this.x = half - 0.12; if (this.vx > 0) this.vx = 0; }
        }
      }
      // keep inside the gym (you can step out of bounds — the ref will see it)
      this.x = GK.clamp(this.x, -2.5, C.L + 2.5); this.y = GK.clamp(this.y, -0.8, C.W + 1.2);

      // ---- facing: where you move, or (in a defensive stance) toward your man / the ball
      if (this.in.stance && !this.hasBall) {
        const t = this.faceTarget || ball; this.face = Math.atan2(t.y - this.y, t.x - this.x);
      } else if (this.speed > 0.5 && this.state !== 'shoot' && this.state !== 'layup' && this.state !== 'steal') this.face = Math.atan2(this.vy, this.vx);
      // ---- stance / screen "set" timer (standing still in a stance)
      this.setT = this.in.stance && this.speed < 0.6 && this.z === 0 ? this.setT + dt : 0;
      // ---- dribbling starts as soon as you move with a live ball you haven't picked up
      if (this.hasBall && !this.dribbling && !this.pickedUp && this.state === 'free' && this.speed > 0.6) this.dribbling = true;
      // ---- animation
      const sp = this.speed;
      this.anim += dt * (sp > 0.4 ? 3 + sp * 1.6 : 1.5);
      this.frame = Math.floor(this.anim) % 4;
      if (m.phase === 'live') this.st.sec += dt; else if (!this.st.sec) this.st.sec = 0.001; // minutes = running clock only
    }
    pose() {
      if (this.state === 'down') return 'down';
      if ((this.state === 'shoot' || this.state === 'layup')) return 'shoot';
      if (this.state === 'jump') return 'jump';
      if (this.state === 'steal') return 'reach';
      if (this.state === 'gather' || this.state === 'pass') return 'hold';
      if (this.hasBall) return this.dribbling ? 'dribble' : 'hold';
      if (this.in.stance) return this.onOffense ? 'screen' : 'defend';
      if (this.celebrateT > 0) return 'celebrate';
      return this.speed > 0.4 ? 'run' : 'idle';
    }
    dir() {
      const c = Math.cos(this.face), s = Math.sin(this.face);
      if (Math.abs(c) > 0.62) return c > 0 ? 'right' : 'left';
      return s > 0 ? 'down' : 'up';
    }
  }
  GK.Player = Player;

  // ================================================================ BALL
  class Ball {
    constructor() { this.x = 14; this.y = 7.5; this.z = 0.12; this.vx = 0; this.vy = 0; this.vz = 0; this.holder = null; this.state = 'dead'; this.flight = null; this.lastTouch = null; this.spin = 0; this.dribT = 0; this.trail = []; }
    give(p, how) {
      const m = M();
      this.holder = p; this.state = 'held'; this.flight = null; this.vx = this.vy = this.vz = 0; this.lastTouch = p;
      p.dribbling = false; p.pickedUp = false; p.steps = 0; p.dribT = 0; this.dribT = 0;
      if (p.ai) { p.ai.t = 0; p.ai.plan = null; } // decide right away what to do with it
      if (p.state === 'jump' || p.state === 'steal') { /* caught in the air / mid-reach */ } else if (p.state !== 'down') { p.state = 'free'; p.stateT = 0; }
      m.ref.onPossession(p, how);
    }
    drop(p) { // fumbled (knocked down, stripped)
      this.holder = null; this.state = 'loose'; this.flight = { kind: 'loose' };
      this.z = 1.0; this.vx = GK.rand(-2, 2); this.vy = GK.rand(-2, 2); this.vz = 1.5; this.lastTouch = p;
      p.dribbling = false; p.pickedUp = false; if (p.state === 'gather') p.state = 'free';
    }
    handPos(p) {
      const fx = Math.cos(p.face), fy = Math.sin(p.face), rx = -fy, ry = fx; // right-hand side
      if (p.state === 'shoot' || p.state === 'layup') return { x: p.x + fx * 0.1, y: p.y + fy * 0.1, z: p.z + p.height * 1.15 };
      if (p.state === 'gather' || p.state === 'pass' || !p.dribbling) return { x: p.x + fx * 0.28, y: p.y + fy * 0.28, z: p.height * 0.62 };
      return { x: p.x + fx * 0.22 + rx * 0.3, y: p.y + fy * 0.22 + ry * 0.3, z: null };
    }
    update(dt) {
      const m = M();
      this.spin += dt * (this.holder ? 8 : 14);
      if (this.holder) {
        const p = this.holder, h = this.handPos(p);
        this.x = h.x; this.y = h.y;
        if (h.z == null) { // dribbling: down to the floor and back up
          const T = p.dribHold ? 0.36 : GK.clamp(0.52 - p.speed * 0.03, 0.34, 0.52);
          const prev = this.dribT % T; this.dribT += dt; const ph = this.dribT % T;
          this.z = BALL_R + (p.height * 0.5) * Math.abs(Math.cos(Math.PI * ph / T));
          if (ph >= T / 2 && prev < T / 2) GK.emit('sfx', 'dribble');
        } else this.z = h.z;
        return;
      }
      if (this.state === 'dead') { this.vx *= 0.9; this.vy *= 0.9; }
      const f = this.flight;
      if (f && (f.kind === 'shot' || f.kind === 'pass') && !f.free) {
        f.t += dt;
        const t = Math.min(f.t, f.T);
        this.x = f.x0 + f.vx * t; this.y = f.y0 + f.vy * t; this.z = f.z0 + f.vz * t - 0.5 * G * t * t;
        this.vx = f.vx; this.vy = f.vy; this.vz = f.vz - G * t;
        this.trail.push({ x: this.x, y: this.y, z: this.z }); if (this.trail.length > 8) this.trail.shift();
        if (f.kind === 'shot') m.ref.shotTick(this, f, dt);
        if (f.t >= f.T && !f.done) {
          if (f.kind === 'shot') m.ref.shotArrives(this, f);
          else { f.free = true; this.state = 'loose'; } // nobody caught the pass: it keeps going
        }
        return;
      }
      if (f && f.kind === 'swish') { // dropping through the net
        f.t += dt; this.x = f.x; this.y = f.y; this.z = Math.max(BALL_R, C.rimZ - f.t * 3.4);
        if (f.t > 0.25) { this.flight = { kind: 'loose', dead: true }; this.vz = -2; this.vx = GK.rand(-0.4, 0.4); this.vy = GK.rand(-0.4, 0.4); }
        return;
      }
      // loose / dead ball physics
      this.trail.length = 0;
      this.vz -= G * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
      if (this.z <= BALL_R) {
        this.z = BALL_R;
        if (this.vz < -1) { this.vz = -this.vz * 0.55; this.vx *= 0.8; this.vy *= 0.8; GK.emit('sfx', 'bounce'); } else this.vz = 0;
        const fr = Math.pow(0.12, dt); this.vx *= fr; this.vy *= fr;
      }
    }
    // ---------------------------------------------------------------- passes
    launchPass(from, to, lob) {
      const m = M();
      const h0 = { x: this.x, y: this.y, z: Math.max(1.0, this.z) };
      // lead the receiver: aim where they will be
      let tx = to.x, ty = to.y, T = 0.4;
      const passV = 10.5 + (from.r.pass - 50) * 0.06 + (from.zoneT > 0 ? 2 : 0);
      for (let k = 0; k < 3; k++) { const d = Math.hypot(tx - h0.x, ty - h0.y); T = d / (lob ? passV * 0.62 : passV) + 0.05; tx = to.x + to.vx * T * 0.85; ty = to.y + to.vy * T * 0.85; }
      // a bit of inaccuracy (worse when tired, rushed or far)
      const d = Math.hypot(tx - h0.x, ty - h0.y);
      const err = d * (0.012 + (100 - from.rating('pass')) * 0.0009) * (from.stamina < 20 ? 1.6 : 1) * (from.state === 'gather' && from.meterT < 0.08 ? 1.4 : 1);
      tx += GK.rand(-err, err); ty += GK.rand(-err, err);
      const z1 = lob ? 1.9 : 1.25;
      const vz = (z1 - h0.z + 0.5 * G * T * T) / T;
      this.holder = null; this.state = 'air';
      this.flight = { kind: 'pass', from, to, lob: !!lob, t: 0, T, x0: h0.x, y0: h0.y, z0: h0.z, vx: (tx - h0.x) / T, vy: (ty - h0.y) / T, vz, rolled: new Set() };
      this.x = h0.x; this.y = h0.y; this.z = h0.z; this.lastTouch = from;
      from.dribbling = false; from.pickedUp = false; from.state = 'free';
      m.ref.onPass(from, to);
      GK.emit('sfx', 'pass');
    }
    // ---------------------------------------------------------------- shots
    launchShot(p, kind) {
      const m = M(), side = p.attackSide;
      const hx = C.hoopX[side], hy = C.hoopY;
      const h0 = this.handPos(p);
      const x0 = h0.x, y0 = h0.y, z0 = Math.max(1.8, h0.z);
      const d = Math.hypot(hx - x0, hy - y0);
      const res = m.ref.shotOutcome(p, kind, d);
      let tx = hx, ty = hy, tz = C.rimZ + 0.12, T;
      if (kind === 'dunk') T = 0.18; else if (kind === 'layup') T = 0.42 + d * 0.06; else T = 0.72 + d * 0.05;
      if (!res.made) {
        // miss: front rim / back rim / side — or an airball when it's ugly
        const a = Math.random() * Math.PI * 2, off = res.air ? GK.rand(0.7, 1.3) : GK.rand(0.24, 0.42);
        tx += Math.cos(a) * off; ty += Math.sin(a) * off * 0.8;
        if (res.air) tz = C.rimZ - 0.3;
      }
      const vz = (tz - z0 + 0.5 * G * T * T) / T;
      this.holder = null; this.state = 'air'; this.lastTouch = p;
      this.flight = Object.assign({ kind: 'shot', shooter: p, side, t: 0, T, x0, y0, z0, vx: (tx - x0) / T, vy: (ty - y0) / T, vz, shotKind: kind, rolled: new Set() }, res);
      this.x = x0; this.y = y0; this.z = z0;
      p.dribbling = false; p.pickedUp = false;
      m.ref.onShot(p, this.flight);
    }
  }
  GK.Ball = Ball;
})(window.GK);
