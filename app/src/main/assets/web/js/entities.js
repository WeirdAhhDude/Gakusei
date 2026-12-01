// Gakusei — players and the ball: movement, stamina, adrenaline & the Zone, and every action
// (dribble, gather, shoot, layup, pass, jump, steal, rush, defend/screen). The user and the AI call the
// exact same methods, so everything the player can do, NPCs can do too.
'use strict';
(function (GK) {
  const C = GK.COURT, G = 9.81, BALL_R = 0.12;
  const M = () => GK.match;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));

  // ================================================================ PLAYER
  class Player {
    constructor(d, team) {
      Object.assign(this, { d, id: d.id, name: d.name, team, r: d.r, brain: d.brain, user: !!d.user });
      this.x = 14; this.y = 7.5; this.vx = 0; this.vy = 0; this.z = 0; this.vz = 0; this.face = 0;
      this.b1 = 100; this.b2 = 100; this.restT = 0; this.adren = 0; this.zoneT = 0; this.lowT = 0; this.cramp = false;
      this.trig = { defender: 0, playmaker: 0, emperor: null }; this.boostT = 0; this.noPickT = 0; this.dribL = false;
      this.state = 'free'; this.stateT = 0;
      this.in = { mx: 0, my: 0, mag: 0, sprint: false, stance: false };
      this.dribbling = false; this.pickedUp = false; this.steps = 0; this.stepAcc = 0; this.meterT = 0; this.gatherRun = false;
      this.dribHold = false; this.invulnT = 0; this.offT = 0; this.downT = 0; this.rushT = 0; this.rushCd = 0; this.stealCd = 0; this.jumpCd = 0;
      this.setT = 0; this.keyT = 0; this.cone = null; this.bubble = null; this.anim = 0; this.frame = 0; this.pulse = 0;
      this.staggerT = 0; this.bumpT = 0; this.blockT = 0; this.injT = 0; this.autoStanceT = 0; this.held = false; this.feintT = 0; this.meterTf = 0.78; this.greenT = 0; this.rushT0 = 0.3; this.rushV = 7;
      this.st = { pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, oreb: 0, dreb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, pm: 0, sec: 0 };
      const T = team.def;
      this.look = { skin: d.skin || '#e8b48a', hair: d.hair || '#1c1a1e', hairStyle: d.hairStyle || 'short', eye: d.eye || '#2a1c14', band: d.band, glasses: d.glasses, fem: d.fem, jersey: T.jersey, trim: T.trim, shorts: T.shorts, num: T.num, n: d.num, h: d.r.height, bulk: GK.bulkOf(d.r.strength, d.r.height), shoe: T.id === 'home' ? '#26262e' : '#f0f0ea', sock: '#f4f4f0' };
      GK.sprites.lookKey(this.look);
      this.radar = GK.radarOf(this.r);
      this.invAt = -99; this.gasp = false; this.fainted = false;
    }
    get hasBall() { return M().ball.holder === this; }
    get height() { return this.r.height / 100; }
    get reach() { return this.height * 1.31 + this.z; } // standing reach ≈ 1.31 × height
    get tall() { return 1 + (this.r.height - 182) / 250; } // taller arms reach further (steals, deflections)
    get str() { return GK.sk(this.rating('strength')); }   // PHYSICAL: screens, contact, boards
    get onOffense() { return M().poss === this.team.i; }
    get speed() { return Math.hypot(this.vx, this.vy); }
    get attackSide() { return this.team.attack; }
    get defendSide() { const m = M(); return m ? m.teams[1 - this.team.i].attack : 1 - this.team.attack; } // in half court both teams use one basket
    // stamina for the old checks: you're as fresh as the lower of your quick breath (with a cushion) and your second breath
    get stamina() { return Math.min(this.b1 + 25, this.b2); }
    get zoneK() { return this.zoneT > 0 ? (this.b2 < 30 ? 0.5 : 1) : 0; } // under 30% second breath the Zone weakens
    rating(k) { return (this.r[k] || 50) + 12 * this.zoneK + (this.boostT > 0 ? 6 : 0); }
    say(text, dur = 1.6) { this.bubble = { text, t: dur }; GK.emit('say', { p: this, text }); }

    // --- movement limits
    maxSpeed() {
      const r = this.r;
      const spk = GK.sk(r.speed);
      let walk = 2.9 * (0.84 + 0.16 * spk), sprint = 4.9 * (0.78 + 0.22 * spk);
      const zk = this.zoneK; if (zk) { walk *= 1 + 0.08 * zk; sprint *= 1 + 0.12 * zk; }
      if (this.boostT > 0) { walk *= 1.25; sprint *= 1.25; }
      if (this.webT > 0) { walk *= 0.72; sprint *= 0.72; } // caught in a Spider Web
      if (this.effort != null) { const e = 0.9 + 0.1 * this.effort; walk *= e; sprint *= e; } // effort: the lazy jog, the hungry fly
      if (this.hasBall && this.dribbling) sprint *= 0.93;
      // out of breath: a low SECOND breath slows everyone down, whatever their stats (the lower, the heavier the legs);
      // an empty first breath slows a sprint; gasping for air (first breath ran out) you can barely jog
      let tired = 0.58 + 0.42 * GK.clamp(this.b2 / 60, 0, 1);
      if (this.b1 < 12) tired *= 0.9;
      if (this.gasp) tired *= 0.55;
      let v;
      if (this.in.stance) v = this.hasBall ? walk * 0.45 : Math.min(walk * 1.05, 2.7 * (0.8 + 0.2 * GK.sk(r.perD))) * (this.dribHold ? 0.6 : 1); // shielding the ball = very slow
      else if (this.dribHold) v = 1.2;
      else { const canSprint = this.in.sprint && this.b1 > 4 && !this.cramp && !this.gasp; v = canSprint ? sprint : walk * Math.min(1, this.in.mag / 0.85); }
      if (this.cramp) v *= 0.55;
      if (this.offT > 0) v *= 0.4;
      if (this.staggerT > 0) v *= 0.35;
      if (this.blockT > 0) v *= this.blockK || 0.5;   // walled up by a defender in front of you (PHYSICAL decides how much)
      if (this.injT > 0) v *= 0.8;
      if (this.state === 'gather') v = Math.min(v, 2.6);
      return v * tired;
    }
    // HANDLE makes you agile: you plant and change direction instead of sliding (max handle: almost no slide at all)
    accel() { return (11 + (this.r.accel - 50) * 0.1) * (0.8 + 0.25 * GK.sk(this.rating('handle'))); }
    turnRate() { return 2 + 11 * GK.sk01(this.rating('handle')); }

    // --- two breaths. FIRST BREATH: quick actions — drains fast (sprints, rushes, jumps, steals) and comes back fast when
    // you walk or stand. SECOND BREATH: the whole match — it drains as you work, faster when your first breath is low,
    // and only creeps back. Both low = you slow down; a low second breath raises the risk of getting hurt.
    radarCost(kind) {
      const R = this.radar, v = kind === 'def' ? R.defence : kind === 'handle' ? R.handle : kind === 'jump' ? (R.speed + R.defence) / 2 : R.speed;
      return 1.3 - v / 160;
    }
    exert(n, kind = 'move') {
      const z = this.zoneT > 0;
      const k = n * this.radarCost(kind) * (1.2 - this.r.stamina / 250);
      this.b1 = Math.max(0, this.b1 - k * (z ? 0.15 : 1));         // in the Zone the first breath barely moves
      this.b2 = Math.max(0, this.b2 - k * (0.14 + (1 - this.b1 / 100) * 0.44)); // (0.6: a touch slower than before)
      this.restT = 0;
    }
    breath2(n) { this.b2 = GK.clamp(this.b2 + n, 0, this.zoneT > 0 ? 150 : 100); } // successes lift it, failures cost it
    tickStamina(dt) {
      const sprinting = this.in.sprint && this.speed > 4.1 && this.state !== 'down';
      const jogging = !sprinting && this.speed > 2.5;
      if (sprinting) this.exert(5.6 * dt);            // flat out eats the first breath
      else if (this.dribHold) this.exert(0.5 * dt, 'handle');
      else if (jogging) this.exert(0.6 * dt);
      else this.restT += dt;
      if (!sprinting && !jogging) {
        const walking = this.speed > 0.4;
        // the first breath comes back slower and slower as the second one runs out
        this.b1 = Math.min(100, this.b1 + (walking ? 5.4 : 8.6) * (0.6 + Math.min(6, this.restT) * 0.12) * (0.7 + this.r.stamina / 200) * (0.3 + 0.7 * GK.clamp(this.b2 / 100, 0, 1)) * (this.gasp ? 1.25 : 1) * dt);
        if (this.b1 > 70 && this.zoneT <= 0) this.b2 = Math.min(100, this.b2 + 0.1 * dt); // the second breath only creeps back
      }
      // the first breath hits zero: you stop and catch your breath (hands on knees) until it's back above 30%
      if (!this.gasp && this.b1 <= 0.5 && this.state !== 'down') { this.gasp = true; GK.emit('gasp', this); }
      if (this.gasp && this.b1 >= 30) this.gasp = false;
      // the second breath hits zero: you faint
      if (this.b2 <= 0.05 && !this.fainted && this.zoneT <= 0) this.faint();
      if (this.zoneT > 0) {
        this.b2 = Math.max(0, this.b2 - 1.2 * dt);   // the Zone burns the second breath even standing still (0.7: a bit less)
        if (this.b2 < 10) { this.zoneT = 0; GK.emit('zoneEnd', this); }
      }
      if (this.b2 < 8) this.lowT += dt; else this.lowT = Math.max(0, this.lowT - dt * 2);
      // run yourself into the ground for too long and something gives
      if (!this.cramp && this.lowT > 12 && Math.random() < dt * 0.04) { this.cramp = true; GK.emit('cramp', this); }
      if (sprinting && this.b2 < 12 && Math.random() < dt * 0.004) this.injure();
    }
    // adrenaline: the higher it gets the slower it fades, and once it maxes out it stays maxed for the rest of the game.
    // Max adrenaline + your style's trigger (see GK.zoneEvent) = the Zone.
    addAdren(n) {
      if (this.adrenLock) return;
      if (n > 0 && this.effort != null) n *= (0.75 + 0.25 * this.effort) * (this.zoneHunt ? 1.45 : 1); // hunting for the Zone
      this.adren = GK.clamp(this.adren + n, 0, 100);
      if (this.adren >= 100) { this.adrenLock = true; this.adren = 100; const m = M(), T = this.trig; if (T && m) { T.defender = 0; T.playmaker = 0; T.emperor = null; T.emperorDone = false; T.ptsAt = this.st.pts; T.teamAt = this.team.score; T.maxAt = m.time; } GK.emit('adrenMax', this); } // the trigger only counts from here on
      GK.zoneCheck && GK.zoneCheck(this);
    }

    faint() {
      this.fainted = true; this.knockDown(5); this.dizzy = true; this.b1 = 10; this.b2 = 8; this.gasp = true;
      this.say(this.user ? '…' : GK.pick(['…', 'ugh…', '*collapses*']), 2);
      GK.emit('faint', this);
    }
    // explosive moves need air in your lungs
    winded() { if (this.gasp) { if (this.user && !GK.simulating) GK.emit('toast', 'Catch your breath first!', 1.2); return true; } return false; }
    // the defensive MAGNET: the better your DEFENCE, the more your movement, rushes and dashes get pulled to the spot in
    // front of the ball handler. It's a helper, not autopilot — it only bends what you're already doing.
    magnetAng(ang) {
      const m = M(), h = m.ball.holder;
      if (!h || h.team === this.team || this.hasBall || h.benched || this.onOffense) return ang;
      const d = GK.dist(this, h); if (d > 4.6 || d < 0.25) return ang;
      const hp = C.hoop(this.defendSide), a = Math.atan2(hp.y - h.y, hp.x - h.x), fx = h.x + Math.cos(a) * 0.85 + h.vx * 0.15, fy = h.y + Math.sin(a) * 0.85 + h.vy * 0.15;
      const ta = Math.atan2(fy - this.y, fx - this.x), diff = GK.angDiff(ang, ta);
      if (Math.abs(diff) > 1.9) return ang;
      const k = 0.95 * GK.sk01(this.rating('perD')) * (d < 1.2 ? 0.7 : 1);
      return ang + diff * GK.clamp(k, 0, 0.96);
    }
    // the defensive TRACK: guarding the ball handler, your feet follow his — how much depends on your DEFENCE
    // (a poor defender gets a nudge, an elite one is basically glued on). Returns {vx, vy, k} or null.
    trackVel() {
      const m = M(), h = m.ball.holder;
      if (!h || h.team === this.team || this.hasBall || h.benched || this.onOffense || m.phase !== 'live' || this.rushT > 0) return null;
      const d = GK.dist(this, h); if (d > 3.8) return null;
      const k = GK.sp && GK.sp.has(this, 'press') ? 1 : Math.pow(GK.clamp(GK.sk01(this.rating('perD')), 0, 1), 1.15) * (d > 2.6 ? (3.8 - d) / 1.2 : 1);
      if (k < 0.03) return null;
      const hp = C.hoop(this.defendSide), a = Math.atan2(hp.y - h.y, hp.x - h.x), gap = 0.9 + Math.min(0.4, h.speed * 0.05);
      const fx = h.x + Math.cos(a) * gap + h.vx * 0.22, fy = h.y + Math.sin(a) * gap + h.vy * 0.22;
      let vx = h.vx + (fx - this.x) * 4.2, vy = h.vy + (fy - this.y) * 4.2;
      const sp = Math.hypot(vx, vy), cap = this.maxSpeed() * 1.08; if (sp > cap) { vx *= cap / sp; vy *= cap / sp; }
      return { vx, vy, k };
    }
    // high DEFENCE keeps you on your feet: ankle breaks and wrong-foots are rarer and shorter
    ankleRes() { return 1 - 0.75 * GK.clamp(GK.sk01(this.rating('perD')), 0, 1); }
    // frozen solid (a lost duel): no moves, no bursts, barely any steps
    freeze(t) { this.frzT = Math.max(this.frzT || 0, t); this.rushT = 0; this.dashT = 0; this.vx *= 0.1; this.vy *= 0.1; this.dribHold = false; if (this.state === 'steal') { this.state = 'free'; this.stateT = 0; } }
    // ---------------------------------------------------------------- actions
    canAct() { return !(this.frzT > 0) && this.state !== 'down' && this.state !== 'shoot' && this.state !== 'layup' && this.state !== 'pass' && M().phase !== 'dead'; }
    // pick up the dribble (or the ball you just caught) to shoot/pass: you pulse white, can take 2 steps
    gather() {
      if (!this.hasBall || this.state === 'gather' || !this.canAct()) return false;
      this.gatherRun = this.speed > 4.4;
      this.dribbling = false; this.pickedUp = true; this.dribHold = false; this.cone = null;
      this.state = 'gather'; this.stateT = 0; this.steps = 0; this.stepAcc = 0; this.meterT = 0; this.held = false;
      // the release window comes faster on a layup than on a jumper
      const d = C.distHoop(this.x, this.y, this.attackSide);
      this.meterTf = d < 3.1 && (this.gatherRun || this.speed > 2) ? 0.34 : 0.45; // the green comes quick
      if (GK.isPS(this, 'deep') && d > 6) this.meterTf = 0.64; // the deep shooter's slow, high windup
      return true;
    }
    // release = shoot. Near the hoop on the move it's a layup (or a dunk for the bouncy ones)
    shoot(quality) {
      if (!this.hasBall) return false;
      if (this.state !== 'gather') { if (!this.gather()) return false; }
      const side = this.attackSide, d = C.distHoop(this.x, this.y, side);
      const toward = Math.cos(GK.angDiff(Math.atan2(C.hoopY - this.y, C.hoopX[side] - this.x), Math.atan2(this.vy, this.vx))) > 0.3;
      const moving = (this.gatherRun || this.steps >= 1) && toward;
      this.shotQ = quality == null ? null : quality; this.held = false; this.feintT = 0;
      if (d < 3.1 && (moving || d < 1.6)) {
        this.state = 'layup'; this.stateT = 0;
        this.dunk = (this.r.dunk >= 60 || this.zoneT > 0) && d < 2.2 && this.gatherRun && this.stamina > 25 && Math.random() < 0.35 + (this.r.dunk - 60) / 80;
        const a = Math.atan2(C.hoopY - this.y, C.hoopX[side] - this.x); this.face = a;
        this.vx = Math.cos(a) * Math.min(3.5, d * 1.6); this.vy = Math.sin(a) * Math.min(3.5, d * 1.6);
        this.startJump(this.jumpH() * (this.dunk ? 1.25 : 1));
        this.exert(2.5, 'jump');
      } else {
        this.state = 'shoot'; this.stateT = 0; this.vx *= 0.2; this.vy *= 0.2;
        this.face = Math.atan2(C.hoopY - this.y, C.hoopX[side] - this.x);
        // a DASH while holding SHOOT: a fadeaway / side-step jumper, flying the way you flicked
        const m = M(), fade = this.fadeAng != null && m.time - (this.fadeAt || -9) < 0.6;
        this.fade = fade;
        if (fade) {
          const D = 2.5 * (0.85 + 0.15 * GK.sk(this.r.speed));
          this.fadeLean = this.fadeAng;
          this.startJump(this.jumpH() * 0.8); this.exert(3, 'jump');
          this.fadeMove = { t: 0, T: (this.jmp.up + this.jmp.down) * 0.92, x0: this.x, y0: this.y, dx: Math.cos(this.fadeAng) * D, dy: Math.sin(this.fadeAng) * D };
          this.vx = 0; this.vy = 0;
          GK.emit('fx', { kind: 'dust', x: this.x, y: this.y, n: 4 }); GK.emit('sfx', 'squeak');
        } else { this.startJump(this.jumpH() * 0.55); this.exert(1.5, 'jump'); }
        this.fadeAng = null;
      }
      return true;
    }
    // the flick, while you're up with the ball: remembered for the release
    fadeaway(ang) { if (!this.hasBall || this.state !== 'gather') return false; this.fadeAng = ang; this.fadeAt = M().time; return true; }
    jumpH() { return 0.75 * (0.78 + 0.22 * GK.sk(this.r.jump)) * (this.stamina < 15 ? 0.8 : 1) * (1 + 0.15 * this.zoneK) * (GK.isPS(this, 'anchor') || GK.isPS(this, 'runner') ? 1.12 : 1); }
    // quick up (ease-out), a hang at the top, then down. A running jump off a RUSH is faster and a touch higher.
    startJump(H, fast) {
      const T = 2 * Math.sqrt(2 * H / G) * 0.92 * (fast ? 0.82 : 1);
      this.jmp = { t: 0, H: H * (fast ? 1.14 : 1), up: T * 0.42, down: T * 0.58 };
      this.z = 0.001; this.vz = 3 * this.jmp.H / this.jmp.up;
    }
    passTo(target, lob, power) {
      if (!this.hasBall || !target || target === this || target.team !== this.team || !this.canAct() || target.benched) return false;
      if (this.state !== 'gather') { this.dribbling = false; this.pickedUp = true; }
      this.state = 'pass'; this.stateT = 0; this.passTarget = target; this.passLob = !!lob; this.passPower = power == null ? null : power; this.cone = null; this.held = false;
      this.face = Math.atan2(target.y - this.y, target.x - this.x);
      return true;
    }
    // directional jump (block, contest, rebound, tip a lob)
    jump(ang) {
      if (this.hasBall || !this.canAct() || this.z > 0.01 || this.jumpCd > 0 || this.b1 < 3 || this.winded()) return false;
      const fast = this.rushT > 0;
      this.state = 'jump'; this.stateT = 0; this.startJump(this.jumpH(), fast);
      const h = M().ball.holder; this.bitOn = h && h.team !== this.team && h.state === 'gather' && Math.hypot(h.x - this.x, h.y - this.y) < 2.3 ? h : null;
      // the lunge: you fly where the stick points (straight up if it's centred); off a rush you keep your momentum
      const keep = fast ? 0.55 : 0.4;
      if (fast) { this.catchT = 0.9; if (Math.random() < 0.006 + (this.b2 < 30 ? 0.01 : 0)) this.landHurt = true; }
      if (ang != null) { const lean = 2.4; this.vx = this.vx * keep + Math.cos(ang) * lean; this.vy = this.vy * keep + Math.sin(ang) * lean; this.face = ang; }
      else { this.vx *= keep; this.vy *= keep; }
      this.rushT = 0; this.exert(4, 'jump'); this.jumpCd = GK.isPS(this, 'hustler') ? 0.12 : 0.35; this.cone = null;
      return true;
    }
    // STEAL. A quick tap auto-aims at the ball handler; holding it slowly stretches your reach and your lunge
    // (power 0..1). Off a RUSH it reaches much further — but a miss leaves you stuck (endlag) and costs more breath.
    // Cooldown: 5 s for a poor defender, down to 1 s for an elite one.
    stealCdFor() { return GK.clamp(5 - 4 * GK.sk01(this.radar.defence), 1, 5) * (GK.sp && GK.sp.has(this, 'spider') ? 0.35 : 1); }
    steal(ang, power = 0) {
      if (this.hasBall || !this.canAct() || this.stealCd > 0 || this.winded()) return false;
      const m = M(), rushing = this.rushT > 0 || m.time - (this.rushAt || -9) < 0.25;
      // a quick tap: it goes for the attacker with the ball by itself (or the ball, if it's loose nearby)
      if (ang == null) {
        const h = m.ball.holder, tgt = h && h.team !== this.team && GK.dist(h, this) < 4.8 ? m.ball : !h && GK.dist(m.ball, this) < 3 ? m.ball : null;
        ang = tgt ? Math.atan2(tgt.y - this.y, tgt.x - this.x) : this.face; this.autoSteal = !!tgt;
      } else this.autoSteal = false;
      this.state = 'steal'; this.stateT = 0; this.stealAng = ang; this.face = ang; this.stealDone = false;
      this.stealReach = (1 + power * 0.8) * (rushing ? 1.55 : 1) * this.tall * (GK.sp && GK.sp.has(this, 'spider') ? 1.6 : 1); this.stealRush = rushing;
      this.exert(2.5 + power * 2.5 + (rushing ? 3 : 0), 'def'); this.stealCd = this.stealCdFor(); this.cone = null;
      // holding it longer = a longer lunge (and a longer reach)
      const lv = (3.4 + power * 4.6 + (rushing ? 2 : 0) + (this.autoSteal ? 1.4 : 0)) * (0.82 + 0.18 * GK.sk(this.r.accel));
      this.vx = Math.cos(ang) * lv; this.vy = Math.sin(ang) * lv; this.rushV = lv; this.rushT0 = this.rushT = 0.15 + power * 0.17 + (this.autoSteal ? 0.06 : 0);
      return true;
    }
    stealMissed() { if (this.stealRush) { this.offT = Math.max(this.offT, 0.7); this.exert(5, 'def'); } }
    // a burst. You can bend it with the stick. On defense, if your man just burst, you burst WITH him:
    // you track his line a step further back (between him and the rim), then snap into your stance for 0.5 s.
    rush(ang) {
      if (!this.canAct() || this.rushCd > 0 || this.b1 < 6 || this.state === 'gather' || this.winded()) return false;
      const m = M();
      if (ang == null) ang = this.in.mag > 0.2 ? Math.atan2(this.in.my, this.in.mx) : this.face;
      ang = this.magnetAng(ang);
      const man = this.man; this.rushFollow = null;
      if (!this.hasBall && m.poss >= 0 && !this.onOffense && man && !man.benched && (man.rushT > 0 || m.time - (man.rushAt || -9) < 0.6) && Math.hypot(man.x - this.x, man.y - this.y) < 4.5) {
        this.rushFollow = man; const t = this.followPoint(); ang = Math.atan2(t.y - this.y, t.x - this.x);
      }
      // out of breath = a shorter, slower burst and a longer cooldown. The SECOND breath cuts it hardest, whatever your stats.
      const br = 0.6 + 0.4 * this.b1 / 100, b2k = 0.4 + 0.6 * GK.clamp(this.b2 / 70, 0, 1);
      const v = 7.4 * (0.72 + 0.28 * GK.sk(this.r.accel)) * (1 + 0.15 * this.zoneK) * (this.hasBall ? 0.78 + 0.22 * GK.sk(this.r.handle) : 1) * br * (0.6 + 0.4 * b2k);
      this.rushV = v; this.rushT0 = this.rushT = 0.42 * (1 + 0.1 * this.zoneK) * (0.7 + 0.3 * br) * b2k; this.rushCd = 3 * (1 + (1 - this.b1 / 100) * 0.6) * (1 + (1 - b2k) * 0.9); this.rushAt = m.time;
      this.vx = Math.cos(ang) * v; this.vy = Math.sin(ang) * v; this.face = ang;
      this.exert(12, this.hasBall ? 'handle' : 'move');
      if (this.user) GK.emit('kick', 0.6);
      if (this.hasBall && this.dribbling) this.dribT = 0;
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y });
      return true;
    }
    // DASH: two quick flicks of the stick. A short burst (shorter than a rush), almost no cooldown — but chained dashes
    // cost more and more breath, and while dashing the ball is easier to strip.
    dash(ang) {
      if (this.state === 'gather' && this.hasBall) return this.fadeaway(ang); // up with the ball: it's a fadeaway
      if (!this.canAct() || this.b1 < 4 || (this.dashCd || 0) > 0 || this.state === 'gather' || this.winded()) return false;
      ang = this.magnetAng(ang);
      const m = M(); this.dashN = Math.max(0, (this.dashN || 0) - (m.time - (this.dashAt || -9)) / 1.2) + 1; this.dashAt = m.time;
      const b2k = 0.4 + 0.6 * GK.clamp(this.b2 / 70, 0, 1);
      const v = 6.4 * (0.78 + 0.22 * GK.sk(this.r.speed)) * (0.7 + 0.3 * this.b1 / 100) * (1 + 0.1 * this.zoneK) * (0.6 + 0.4 * b2k);
      this.vx = Math.cos(ang) * v; this.vy = Math.sin(ang) * v; this.face = ang; this.rushV = v; this.rushT0 = this.rushT = 0.18 * b2k; this.dashT = 0.3; this.dashCd = 0.2;
      this.exert(1.4 * (1 + (this.dashN - 1) * 0.6), this.hasBall ? 'handle' : 'move');
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y, n: 3 }); GK.emit('sfx', 'squeak'); if (this.user) GK.emit('kick', 0.4);
      return true;
    }
    followPoint() { const f = this.rushFollow, h = C.hoop(this.defendSide); const px = f.x + f.vx * 0.25, py = f.y + f.vy * 0.25, a = Math.atan2(h.y - py, h.x - px); return { x: px + Math.cos(a) * 1.0, y: py + Math.sin(a) * 1.0 }; }
    // hold DRIBBLE: keep dribbling in place (exposed); release: a quick move + a moment where nobody can steal it
    dribbleHold(on) {
      if (!this.hasBall || !this.dribbling) { this.dribHold = false; return false; }
      this.dribHold = !!on; return true;
    }
    dribbleMove(ang) {
      if (!this.hasBall || !this.dribbling) { this.dribHold = false; return false; }
      this.dribHold = false;
      if (this.winded() || this.frzT > 0 || this.moveCd > 0) return false;
      this.moveCd = 0.3; // a beat between moves — the same for everyone
      if (ang == null) ang = this.in.mag > 0.2 ? Math.atan2(this.in.my, this.in.mx) : this.face;
      const m0 = M(), br = 0.65 + 0.35 * this.b1 / 100, b2k = 0.4 + 0.6 * GK.clamp(this.b2 / 70, 0, 1);
      const v = 6.2 * (0.72 + 0.28 * GK.sk(this.r.handle)) * (1 + 0.15 * this.zoneK) * br * (0.6 + 0.4 * b2k);
      this.vx = Math.cos(ang) * v; this.vy = Math.sin(ang) * v; this.face = ang;
      this.rushV = v; this.rushT0 = this.rushT = 0.24 * (1 + 0.1 * this.zoneK) * b2k;
      // the untouchable window only comes back after a cooldown: 5 s with a poor handle, 1 s with an elite one
      if (m0.time - this.invAt >= this.invCdFor()) { this.invulnT = 0.45 * GK.sk(this.r.handle) * (1 + 0.3 * this.zoneK); this.invAt = m0.time; } else this.invulnT = 0;
      this.exert(5, 'handle');
      if (this.user) GK.emit('kick', 0.8);
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y });
      GK.emit('sfx', 'squeak');
      // a sharp move can wrong-foot the man in front of you (and sometimes put him on the floor)
      const m = M(), d = m.players.filter((o) => o.team !== this.team && !o.benched && o.state !== 'down').sort((a, b) => GK.dist(a, this) - GK.dist(b, this))[0];
      if (d && GK.dist(d, this) < 1.5 && !(d.staggerT > 0)) {
        const lateral = Math.abs(Math.sin(GK.angDiff(ang, Math.atan2(d.y - this.y, d.x - this.x))));
        const ch = (0.08 + (GK.sk(this.rating('handle')) - GK.sk(d.rating('perD'))) * 0.18 + (d.in.stance ? 0 : 0.08) + (d.speed > 2.5 ? 0.06 : 0)) * lateral * (1 + 0.5 * this.zoneK) * (GK.isPS(this, 'general') || GK.isPS(this, 'wild') ? 1.5 : 1) * (GK.isPS(d, 'stay') || GK.isPS(d, 'lock') ? 0.6 : 1) * d.ankleRes();
        if (Math.random() < ch) { d.stagger(0.6, 0.2 + (this.rating('handle') - 70) / 150, this); GK.zoneEvent(this, 'drop', d); }
      }
      return true;
    }
    invCdFor() { return GK.clamp(5 - 4 * GK.sk01(this.rating('handle')), 1, 5); }
    // wrong-footed: you wobble (stars over your head), you're slow for a moment — and you might hit the floor
    stagger(t, tripP = 0, by = null) {
      if (this.state === 'down') return;
      if (by) { const r = this.ankleRes(); tripP *= r; t *= 0.5 + 0.5 * r; }
      this.staggerT = Math.max(this.staggerT, t); this.offT = Math.max(this.offT, t * 0.5); this.dribHold = false;
      if (Math.random() < tripP && !this.hasBall) {
        this.knockDown(1.1); this.dizzy = true;
        const m = M();
        if (by) { GK.emit('banner', { text: 'ANKLES!', sub: `${nm(by)} broke ${nm(this)}`, kind: 'big' }); GK.cine('ankles', by); GK.emit('crowd', 'ooh'); m.ref.log(`${nm(by)} breaks ${nm(this)}'s ankles`); by.addAdren(16); by.breath2(2); GK.memo('ANK', by, this); }
        if (Math.random() < (this.b2 < 25 ? 0.16 : 0.05)) this.injure(); // a low second breath: you go down harder
      }
    }
    injure() {
      if (this.injT > 0) return;
      const m = M(); this.injT = 35;
      this.say(this.user ? 'Ow— my ankle…' : GK.pick(['Ugh, my ankle…', 'Agh—!', 'I\'m fine… I\'m fine.']), 2);
      m.events.push({ kind: 'injury', who: this, t: m.clock }); m.ref.log(`${nm(this)} tweaks an ankle`);
      if (this.user) GK.emit('banner', { text: 'OUCH', sub: 'You tweaked your ankle — slower for a while', kind: 'ref' });
    }
    knockDown(t = 1.2) {
      if (this.hasBall) { M().ball.drop(this); }
      this.state = 'down'; this.stateT = 0; this.downT = t; this.vx *= 0.3; this.vy *= 0.3; this.dribHold = false; this.cone = null; this.held = false; this.staggerT = 0;
      GK.emit('fx', { kind: 'dust', x: this.x, y: this.y, n: 8 });
    }

    // ---------------------------------------------------------------- per-frame update
    update(dt) {
      const m = M(), ball = m.ball;
      this.stateT += dt;
      const wasRush = this.rushT > 0;
      for (const k of ['invulnT', 'offT', 'rushT', 'rushCd', 'stealCd', 'jumpCd', 'staggerT', 'bumpT', 'blockT', 'autoStanceT', 'feintT', 'boostT', 'noPickT', 'dashT', 'dashCd', 'catchT', 'frzT', 'moveCd']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
      if (this.injT > 0) this.injT = Math.max(0, this.injT - dt);
      GK.sp && GK.sp.tick(this, dt); // SP moves (cooldowns, active modes, the NPCs' decisions)
      if (wasRush && this.rushT <= 0 && this.rushFollow) { this.rushFollow = null; this.autoStanceT = 0.5; } // back in your stance
      if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
      if (!this.adrenLock) this.adren = Math.max(0, this.adren - dt * 0.9 * Math.pow(1 - this.adren / 100, 1.6)); // the higher, the stickier
      this.tickStamina(dt);
      this.pulse = this.state === 'gather' ? (this.pulse + dt * 6) % (Math.PI * 2) : 0;

      // ---- state machine
      if (this.state === 'down') { this.vx *= 0.85; this.vy *= 0.85; if (this.stateT >= this.downT) { this.state = 'free'; this.stateT = 0; this.dizzy = false; this.fainted = false; } }
      if (this.state === 'gather') {
        this.meterT += dt;
        // hold SHOOT past a second and it's a pump fake: you keep the ball up (release does nothing now)
        if (this.user && !m.autoplay && GK.input && GK.input.mode === 'shot' && GK.input.holdMain && !this.held && this.meterT >= 0.5) { this.held = true; this.feintT = 0.3; GK.emit('pumpfake', this); }
        // steps: moving while holding the ball counts steps — the third one is a travel
        if (this.speed > 0.9) {
          this.stepAcc += dt * GK.clamp(this.speed / 3.6, 0.5, 1.3);
          if (this.stepAcc >= 0.3) { this.stepAcc -= 0.3; this.steps++; if (this.steps > 2) { m.ref.travel(this); return; } }
        }
      }
      if (this.state === 'pass' && this.stateT >= 0.12) {
        const t = this.passTarget; this.state = 'free'; this.stateT = 0;
        if (t && this.hasBall) ball.launchPass(this, t, this.passLob, this.passPower);
      }
      // the steal FIELD rides along with your lunge: the first frame it covers the ball (or the handler), it resolves
      if (this.state === 'steal' && !this.stealDone && this.stateT >= 0.03) { if (m.ref.resolveSteal(this, this.stateT >= 0.26)) this.stealDone = true; }
      if (this.state === 'steal' && this.stateT >= 0.3) { if (!this.stealDone) { this.stealDone = true; m.ref.resolveSteal(this, true); } if (this.state === 'steal') { this.state = 'free'; this.stateT = 0; } }

      // ---- vertical (jumps, shots, layups)
      let landing = false;
      if (this.jmp) {
        const j = this.jmp; j.t += dt;
        if (j.t < j.up) { const u = j.t / j.up; this.z = j.H * (1 - Math.pow(1 - u, 3)); this.vz = 3 * j.H * Math.pow(1 - u, 2) / j.up; }
        else { const d = Math.min(1, (j.t - j.up) / j.down); this.z = j.H * (1 - d * d); this.vz = -2 * j.H * d / j.down; if (d >= 1) { this.z = 0; this.jmp = null; landing = true; } }
      } else if (this.z > 0) { this.z = Math.max(0, this.z - 4 * dt); this.vz = 0; if (this.z <= 0) landing = true; }
      // a fadeaway glides out on a cubic ease-out: a big push off the floor, settling at the top
      if (this.fadeMove) {
        const f = this.fadeMove; f.t += dt; const u = Math.min(1, f.t / f.T), e = 1 - Math.pow(1 - u, 3);
        const tx = f.x0 + f.dx * e, ty = f.y0 + f.dy * e; this.vx = (tx - this.x) / Math.max(dt, 1e-3); this.vy = (ty - this.y) / Math.max(dt, 1e-3);
        if (u >= 1 || !this.jmp) { this.fadeMove = null; this.vx *= 0.2; this.vy *= 0.2; }
      }
      if (this.z > 0 || this.jmp || landing) {
        if (this.state === 'shoot' && !this.released && this.vz <= 0.6) { this.released = true; ball.launchShot(this, 'jumper'); }
        if (this.state === 'layup' && !this.released && (this.vz <= 1.2 || C.distHoop(this.x, this.y, this.attackSide) < 0.9)) { this.released = true; ball.launchShot(this, this.dunk ? 'dunk' : 'layup'); }
        if (landing) {
          this.z = 0; this.vz = 0;
          if (this.state === 'shoot' || this.state === 'layup') { if (!this.released && this.hasBall) ball.launchShot(this, 'jumper'); this.released = false; this.state = 'free'; this.stateT = 0; this.pickedUp = false; }
          if (this.landHurt) { this.landHurt = false; this.stagger(0.4, 1); this.injure(); }
          if (this.state === 'jump') {
            this.state = 'free'; this.stateT = 0; this.offT = 0.12;
            // bit on a pump fake: you land wrong-footed while he's still holding it
            const h = this.bitOn; this.bitOn = null;
            if (h && m.ball.holder === h && h.state === 'gather') { this.stagger(0.5, 0.05); if (h.user && Math.random() < 0.6) GK.emit('toast', `${nm(this)} bit on the fake!`); }
          }
          GK.emit('sfx', 'land');
        }
      }

      // ---- horizontal movement
      const air = this.z > 0.02;
      if (this.state === 'down' || this.frzT > 0) { const f = Math.pow(this.frzT > 0 ? 0.01 : 0.04, dt); this.vx *= f; this.vy *= f; }
      else if (air) { /* momentum */ }
      else if (this.rushT > 0) {
        // a burst you can bend: steer toward the stick (or toward your man's line if you're following his rush)
        let a = Math.atan2(this.vy, this.vx), sp = Math.hypot(this.vx, this.vy), ta = null;
        if (this.rushFollow) { const t = this.followPoint(); ta = Math.atan2(t.y - this.y, t.x - this.x); }
        else if (this.state === 'steal' && this.autoSteal && !this.stealDone) ta = Math.atan2(ball.y - this.y, ball.x - this.x); // a tap homes in on the ball
        else if (this.in.mag > 0.3) ta = Math.atan2(this.in.my, this.in.mx);
        if (ta != null) a += GK.clamp(GK.angDiff(a, ta), -(this.state === 'steal' ? 12 : 6) * dt, (this.state === 'steal' ? 12 : 6) * dt);
        if (this.state === 'steal' && !this.stealDone) this.stealAng = a; // the field turns with you
        const k = this.rushT / (this.rushT0 || 0.3), target = this.rushV * (0.55 + 0.45 * k);
        sp += (target - sp) * Math.min(1, dt * 10);
        this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp; this.face = a;
      } else if (this.state === 'shoot' || this.state === 'pass') {
        this.vx *= Math.pow(0.001, dt); this.vy *= Math.pow(0.001, dt);
      } else {
        const vmax = this.maxSpeed(), mag = Math.min(1, this.in.mag);
        let tx = 0, ty = 0;
        const trk = this.user && !m.autoplay ? this.trackVel() : null;
        if (mag > 0.08) {
          let a = Math.atan2(this.in.my, this.in.mx);
          if (this.user) a = this.magnetAng(a);
          tx = Math.cos(a) * vmax; ty = Math.sin(a) * vmax;
          if (trk) { const away = Math.cos(GK.angDiff(a, Math.atan2(trk.vy, trk.vx))) < -0.2, w = trk.k * (away ? 0.35 : 0.72); tx += (trk.vx - tx) * w; ty += (trk.vy - ty) * w; }
          // agility: plant and cut (HANDLE) — the velocity swings toward the new direction instead of sliding
          const sp0 = Math.hypot(this.vx, this.vy);
          if (sp0 > 1.2 && this.z < 0.02) { const va = Math.atan2(this.vy, this.vx), dA = GK.angDiff(va, a), step = GK.clamp(dA, -this.turnRate() * dt, this.turnRate() * dt), na = va + step, keep = 1 - Math.min(0.5, Math.abs(step) * 0.25); this.vx = Math.cos(na) * sp0 * keep; this.vy = Math.sin(na) * sp0 * keep; }
        }
        if (trk && mag <= 0.08) { tx = trk.vx * trk.k; ty = trk.vy * trk.k; }
        const ax = tx - this.vx, ay = ty - this.vy, dv = Math.hypot(ax, ay), maxDv = (mag > 0.08 || trk ? this.accel() * (trk ? 1 + trk.k * 0.6 : 1) : 22) * dt;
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
      // nobody wanders out of bounds with the ball by accident (you can still get knocked out, or throw it away)
      if (m.phase === 'live' && this.hasBall && this.state !== 'down') { this.x = GK.clamp(this.x, (C.xMin || 0) + 0.06, C.L - 0.06); this.y = GK.clamp(this.y, 0.06, C.W - 0.06); }
      if (C.half) this.x = Math.max(this.x, C.L / 2 + 0.05); // half court: the other half isn't in play
      // keep inside the gym
      this.x = GK.clamp(this.x, -2.5, C.L + 2.5); this.y = GK.clamp(this.y, -3.2, C.W + 3.2); // (you can walk over to your bench)

      // ---- facing: where you move, or (in a defensive stance) toward your man / the ball
      if (this.in.stance && this.hasBall) { // shielding: back turned to the closest defender
        const d = m.players.filter((o) => o.team !== this.team && !o.benched).sort((a, b) => GK.dist(a, this) - GK.dist(b, this))[0];
        if (d && GK.dist(d, this) < 3) { const ta = Math.atan2(this.y - d.y, this.x - d.x); this.face += GK.clamp(GK.angDiff(this.face, ta), -dt * 8, dt * 8); }
      } else if (this.in.stance && !this.hasBall) {
        const t = this.faceTarget || ball; this.face = Math.atan2(t.y - this.y, t.x - this.x);
      } else if (this.speed > 0.5 && this.state !== 'shoot' && this.state !== 'layup' && this.state !== 'steal') this.face = Math.atan2(this.vy, this.vx);
      // ---- the Perimeter Lock: glued to the handler's hip, hand-checking — it drains him and can force him to pick it up
      if (GK.isPS(this, 'lock') && !this.onOffense && ball.holder && ball.holder.team !== this.team && ball.holder.dribbling && GK.dist(this, ball.holder) < 1.05 && m.phase === 'live') {
        ball.holder.exert(1.6 * dt, 'handle');
        if (Math.random() < dt * 0.05 * GK.sk(this.rating('perD')) && !ball.holder.user) { ball.holder.dribbling = false; ball.holder.pickedUp = true; ball.holder.dribHold = false; }
      }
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
      if (this.staggerT > 0 && this.state !== 'shoot' && this.state !== 'layup') return 'stagger';
      if ((this.state === 'shoot' || this.state === 'layup')) return 'shoot';
      if (this.state === 'jump') return 'jump';
      if (this.state === 'steal') return 'reach';
      if (this.state === 'pass') return 'pass';
      if (this.feintT > 0) return 'feint';
      if (this.state === 'gather') return 'hold';
      if (this.hasBall) return this.dribbling ? 'dribble' : 'hold';
      if (this.in.stance) return this.onOffense ? 'screen' : 'defend';
      if (this.celebrateT > 0) return 'celebrate';
      if (this.gasp && this.speed < 0.8) return 'tired';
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
      p.dribbling = false; p.pickedUp = false; p.steps = 0; p.dribT = 0; this.dribT = 0; p.held = false; p.feintT = 0;
      if (p.ai) { p.ai.t = 0; p.ai.plan = null; } // decide right away what to do with it
      if (p.ai && how === 'rebound' && (GK.isPS(p, 'hustler') || GK.isPS(p, 'wall'))) p.ai.outlet = m.time; // tap it out / the quick outlet
      if (how === 'rebound' && m.lastShot && m.lastShot.shooter && m.lastShot.shooter.team === p.team && GK.sp && GK.sp.has(p, 'tipout')) p._tipOut = true;
      if (p.state === 'jump' || p.state === 'steal') { /* caught in the air / mid-reach */ } else if (p.state !== 'down') { p.state = 'free'; p.stateT = 0; }
      m.ref.onPossession(p, how);
    }
    drop(p) { // fumbled (knocked down, stripped)
      this.holder = null; this.state = 'loose'; this.flight = { kind: 'loose' };
      this.z = 1.0; this.vx = GK.rand(-2, 2); this.vy = GK.rand(-2, 2); this.vz = 1.5; this.lastTouch = p;
      p.dribbling = false; p.pickedUp = false; p.held = false; if (p.state === 'gather') p.state = 'free';
    }
    handPos(p) {
      const fx = Math.cos(p.face), fy = Math.sin(p.face), rx = -fy, ry = fx; // right-hand side
      if (p.state === 'shoot' || p.state === 'layup') return { x: p.x + fx * 0.1, y: p.y + fy * 0.1, z: p.z + p.height * 1.15 };
      if (p.state === 'gather' || p.state === 'pass' || !p.dribbling) return { x: p.x + fx * 0.28, y: p.y + fy * 0.28, z: p.height * 0.62 };
      const sd = p.dribS == null ? 1 : p.dribS; // the ball crosses hand to hand
      return { x: p.x + fx * 0.22 + rx * 0.3 * sd, y: p.y + fy * 0.22 + ry * 0.3 * sd, z: null };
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
          if (ph >= T / 2 && prev < T / 2) { GK.emit('sfx', 'dribble'); p.dribL = !p.dribL; } // off the floor into the other hand
          const tgt = p.dribL ? -1 : 1; p.dribS = p.dribS == null ? tgt : p.dribS + GK.clamp(tgt - p.dribS, -dt * 5 / T, dt * 5 / T);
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
    // power 0..1 (how long you held SHOOT): soft passes float and can die short (and get picked off),
    // hard ones get there fast — but a bullet from close range can bounce off weak hands
    launchPass(from, to, lob, power) {
      const m = M();
      const h0 = { x: this.x, y: this.y, z: Math.max(1.0, this.z) };
      const ideal = Ball.idealPower(Math.hypot(to.x - h0.x, to.y - h0.y));
      if (power == null) power = GK.clamp(ideal + GK.rand(-1, 1) * (0.02 + (100 - from.rating('pass')) / 900), 0.05, 1);
      const ph = GK.isPS(from, 'phantom'); // the invisible passer's passes come out of nowhere, fast and on the money
      const passV = (6.5 + power * 12) * (0.85 + 0.15 * GK.sk(from.rating('handle'))) + (from.rating('pass') - 60) * 0.03 + (from.zoneT > 0 ? 1.5 : 0) + (ph ? 3 : 0);
      lob = !!lob || (power < ideal - 0.16 && Math.hypot(to.x - h0.x, to.y - h0.y) > 5);
      // lead the receiver: aim where they will be
      let tx = to.x, ty = to.y, T = 0.4;
      const fast = !!from._spPass; from._spPass = false; // Direct Pass / Tip-Out: a bullet nobody can read
      for (let k = 0; k < 3; k++) { const d = Math.hypot(tx - h0.x, ty - h0.y); T = d / (lob ? passV * 0.62 : passV) / (fast ? 1.7 : 1) + 0.05; tx = to.x + to.vx * T * 0.85; ty = to.y + to.vy * T * 0.85; }
      // too soft for the distance: it dies short of him
      const reach = GK.clamp((power + 0.2) / (ideal + 0.2), 0.35, 1), short = reach < 0.97;
      if (short) { tx = h0.x + (tx - h0.x) * reach; ty = h0.y + (ty - h0.y) * reach; T *= reach; }
      // a bit of inaccuracy (worse when tired, rushed or far)
      const d = Math.hypot(tx - h0.x, ty - h0.y);
      const err = d * (0.012 + (100 - from.rating('pass')) * 0.0009) * (from.stamina < 20 ? 1.6 : 1) * (from.state === 'gather' && from.meterT < 0.08 ? 1.4 : 1) * (ph ? 0.4 : 1);
      tx += GK.rand(-err, err); ty += GK.rand(-err, err);
      const z1 = short ? 0.35 : lob ? 1.9 : 1.25;
      const vz = (z1 - h0.z + 0.5 * G * T * T) / T;
      this.holder = null; this.state = 'air';
      this.flight = { kind: 'pass', from, to, lob: !!lob, t: 0, T, x0: h0.x, y0: h0.y, z0: h0.z, vx: (tx - h0.x) / T, vy: (ty - h0.y) / T, vz, rolled: new Set(), speed: fast ? 9 : passV, power, short, dist: d, untouchable: fast || !!(GK.sp && GK.sp.has(to, 'misdirect')) };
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
  Ball.idealPower = (d) => GK.clamp((d - 2) / 17, 0.12, 0.95);
  GK.Ball = Ball;
})(window.GK);
