// Gakusei — the PEOPLE of the story: the Seirin club (players, Riko, Nigō), the other schools' stars, teachers, 90
// students, townsfolk and shop staff. Each has a SCHEDULE (where they are at any minute of any day), a life of their own
// (they walk there, chat, gossip, nap, prank, eat), and — once you've met them — a RELATIONSHIP with you like in
// Mirehollow: bond (−100…100) and a label, a mood, memories (what they saw and heard), how they feel about each other.
// Their TRAITS act on all of it. Talking goes through the AI (with action codes the game carries out: follow, drag,
// fight, play a 1-on-1, give their number…) or offline patterns.
'use strict';
(function (GK) {
  const PP = (GK.people = {});
  const ST = GK.story, WD = GK.world, SP = GK.sprites, esc = GK.esc;
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  let S = null, LIST = [], BY = {};
  const has = (p, k) => GK.hasTrait(p.d, k);

  // ================================================================ who's who
  const FAM = ['Sato', 'Suzuki', 'Takahashi', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi', 'Shimizu', 'Yamazaki', 'Abe', 'Ikeda', 'Hashimoto', 'Ishikawa', 'Ogawa', 'Okada', 'Hasegawa', 'Fujita', 'Goto', 'Murakami', 'Sakamoto', 'Saito', 'Ota', 'Nishimura', 'Fujii', 'Kaneko', 'Miura', 'Nakajima', 'Harada', 'Kudo', 'Mori', 'Endo', 'Aoki', 'Sakai', 'Ueda', 'Morita'];
  const BOY = ['Haruto', 'Sota', 'Yuto', 'Riku', 'Kaito', 'Minato', 'Yuma', 'Itsuki', 'Takumi', 'Daiki', 'Kenta', 'Shota', 'Ryota', 'Kazuki', 'Sho', 'Kota', 'Naoki', 'Yamato', 'Hayato', 'Tsubasa', 'Ren', 'Sora', 'Akira', 'Hiro'];
  const GIRL = ['Yui', 'Hina', 'Mei', 'Rin', 'Sakura', 'Aoi', 'Yuna', 'Koharu', 'Mio', 'Akari', 'Nanami', 'Saki', 'Miyu', 'Ayaka', 'Haruka', 'Natsuki', 'Kaede', 'Chihiro', 'Emi', 'Hana', 'Momo', 'Nao', 'Shiori', 'Yuki'];
  const TONES = ['cheerful', 'shy', 'sarcastic', 'serious', 'gossip', 'delinquent', 'airhead', 'nerd', 'sporty', 'cold', 'polite', 'dramatic'];
  const CLUBS = [['volleyball', 'Sports field'], ['swimming', 'Pool'], ['track', 'Sports field'], ['tennis', 'Tennis courts'], ['tennis', 'Tennis courts'], ['soccer', 'Sports field'], ['baseball', 'Sports field'], ['kendo', 'Kendo dojo'], ['art', 'Art club'], ['literature', 'Literature club'], ['music', 'Music room'], ['science', 'Science lab'], ['going-home club', null], ['going-home club', null], ['library committee', 'Library'], ['student council', 'Staff room']];
  const CLASSES = ['1-A', '1-B', '1-C', '2-A', '2-B', '2-C', '3-A', '3-B'];
  const OTHER_CLASSES = ['1-D', '2-D', '3-C', '3-D'];
  const SKINS = ['#f8dcc0', '#f4d2b2', '#f0c8a0', '#e8b48a', '#e0a878', '#d0966a', '#b87a52', '#8a5a3a'];
  const HAIRS = ['#151215', '#151215', '#1c1a1e', '#2a1e18', '#3a2a22', '#4a3020', '#6a4228', '#8a5a30', '#c89a50', '#e8c860', '#b83a2a', '#2a3048', '#d8d4cc'];
  const EYES = ['#2a1c14', '#3a2a1a', '#4a3a2a', '#5a8ad8', '#6a9a5a', '#8a6a3a', '#9a5ad8'];
  const BOYHAIR = ['short', 'spiky', 'neat', 'buzz', 'shaggy', 'slick', 'fluffy', 'up', 'bowl', 'short', 'neat', 'pixie'];
  const GIRLHAIR = ['long', 'hime', 'ponytail', 'twintails', 'bob', 'bun', 'wavy', 'side', 'braid', 'odango', 'halfup', 'long', 'ponytail', 'bob', 'pixie'];
  const STUDENT_TRAITS = ['gossip', 'introvert', 'extrovert', 'glutton', 'sleepy', 'late', 'prankster', 'kind', 'hotheaded', 'coward', 'tough', 'wary', 'oblivious', 'polite', 'clumsy', 'flirt', 'puns', 'nightowl', 'competitive', 'proud'];
  const CASUAL = [['#f4f4f4', '#2a6ae8'], ['#2a2a30', '#e8b830'], ['#c8202c', '#f4f4f4'], ['#3a6a4a', '#f4f4f4'], ['#e8e0d0', '#7a5a3a'], ['#6a7aa8', '#f4f4f4'], ['#f8a8c8', '#ffffff'], ['#5a5a62', '#c8c8c8'], ['#e8b830', '#2a2a30']];

  const GANG = [
    { id: 'goda', name: 'Ryūji Gōda', boss: true, cls: '3-C', traits: ['tough', 'proud', 'hotheaded'], shirt: '#c8202c', look: { skin: '#e8b48a', hair: '#e8c860', hairStyle: 'slick', h: 186 }, persona: 'Gōda Ryūji, third-year, boss of Seirin\'s delinquents ("the behind-the-gym crew"). Bleached pompadour, open gakuran over a red shirt. Proud, territorial, hates being looked down on; respects strength and guts, despises cowards. Extorts first-years, skips class, but has a code: he never hits girls and keeps his word. Secretly loved basketball in middle school.' },
    { id: 'sabu', name: 'Saburō Kaneda', cls: '2-D', traits: ['hotheaded', 'prankster'], shirt: '#7a3a9a', look: { skin: '#f0c8a0', hair: '#b83a2a', hairStyle: 'mohawk', h: 176 }, persona: 'Kaneda "Sabu" Saburō, second-year delinquent, Gōda\'s loud right hand. Red mohawk, purple shirt. Picks fights to impress Gōda, laughs at everything, all bark at first.' },
    { id: 'tetsu', name: 'Tetsuo Ishii', cls: '3-C', traits: ['tough', 'wary'], shirt: '#f4f4f4', look: { skin: '#d0966a', hair: '#151215', hairStyle: 'buzz', h: 183 }, persona: 'Ishii Tetsuo, third-year, the crew\'s silent muscle. Buzz cut, white shirt under the open jacket. Says little; when he moves, it\'s over.' },
    { id: 'reiko', name: 'Reiko Kurosawa', fem: true, cls: '3-D', traits: ['cold', 'proud', 'tough'], look: { skin: '#f4d2b2', hair: '#c89a50', hairStyle: 'long', h: 165 }, persona: 'Kurosawa Reiko, third-year "sukeban" (delinquent girl boss) — long bleached hair, long skirt, razor tongue. Gōda\'s childhood friend and the only one who can shut him up. Protects the girls of the school from creeps.' },
    { id: 'hirata', name: 'Mamoru Hirata', cls: '1-D', traits: ['coward', 'gossip'], shirt: '#e8b830', look: { skin: '#f8dcc0', hair: '#c89a50', hairStyle: 'spiky', h: 166 }, persona: 'Hirata Mamoru, first-year wannabe delinquent and the crew\'s errand boy. Badly bleached hair, yellow shirt. Acts tough behind Gōda, folds instantly alone. Knows every rumor.' },
    { id: 'kiryu', name: 'Shinji Kiryū', boss: true, street: true, traits: ['tough', 'proud', 'hotheaded'], jacket: '#2a1a3a', trim: '#c8a8ff', look: { skin: '#e8b48a', hair: '#151215', hairStyle: 'slick', h: 184 }, persona: 'Kiryū Shinji, 19, leader of the Black Fang (黒牙), a bōsōzoku motorcycle gang. Long purple-black tokkōfuku coat with kanji, slicked-back hair. Calm and dangerous; loves his bike and his "brothers"; hates the police and rival gang Red Lotus. Respects people who don\'t flinch.' },
    { id: 'gin', name: 'Ginji Sakuma', street: true, traits: ['hotheaded', 'competitive'], jacket: '#2a1a3a', trim: '#c8a8ff', look: { skin: '#f0c8a0', hair: '#d8d4cc', hairStyle: 'spiky', h: 178 }, persona: 'Sakuma "Gin" Ginji, Black Fang member with silver hair; used to play streetball, still talks trash on courts and bets money on games.' },
    { id: 'taku', name: 'Takuya Mine', street: true, traits: ['prankster'], jacket: '#2a1a3a', trim: '#e8b830', look: { skin: '#e0a878', hair: '#e8c860', hairStyle: 'shaggy', h: 172 }, persona: 'Mine Takuya, Black Fang\'s joker; a dropout who hangs outside the konbini all night and harasses passers-by "for fun".' },
    { id: 'oda', name: 'Daigo Oda', street: true, traits: ['tough'], jacket: '#2a1a3a', trim: '#c8202c', look: { skin: '#b87a52', hair: '#151215', hairStyle: 'buzz', h: 190 }, persona: 'Oda Daigo, Black Fang\'s giant. Slow to anger, terrifying once he is.' },
  ];
  PP.GANG = GANG;
  function lookOf(d, outfit) {
    const L = { skin: d.skin, hair: d.hair, hairStyle: d.hairStyle, eye: d.eye, glasses: d.glasses, band: d.band, fem: !!d.fem, outfit: outfit === undefined ? (d.fem ? 'sailor' : 'gakuran') : outfit, h: (d.r && d.r.height) || d.h || 175, bulk: d.r ? GK.bulkOf(d.r.strength, d.r.height) : 0 };
    return L;
  }
  function casual(L, r) { const c = CASUAL[Math.floor(r() * CASUAL.length)]; return Object.assign(L, { outfit: null, jersey: c[0], trim: c[1], shorts: GK.shade(c[0], 0.75), num: c[1], n: '', shoe: '#2a2a30', sock: '#f4f4f0' }); }
  function mk(o) {
    const p = Object.assign({ map: null, x: 0, y: 0, face: Math.PI / 2, vx: 0, vy: 0, path: null, goal: null, state: 'idle', speed: 0, anim: Math.random() * 4, idleT: Math.random() * 3, bub: null, bubT: 0, planT: Math.random() * 2 }, o);
    p.baseLook = Object.assign({}, p.look); p.look = GK.lookWithEdits(p.id, p.look); SP.lookKey(p.look);
    LIST.push(p); BY[p.id] = p; return p;
  }
  // ---------------------------------------------------------------- build everyone
  PP.init = function (S0) {
    S = S0; LIST = []; BY = {};
    const r = GK.seeded(S.seed);
    // the Seirin club
    for (const d0 of GK.ROSTER_SEIRIN) { const d = GK.withEdits(JSON.parse(JSON.stringify(d0))); mk({ id: d.id, kind: 'seirin', d, name: d.name, given: d.name.split(' ')[0], family: d.name.split(' ').slice(1).join(' '), cls: d.cls, look: lookOf(d), tone: d.lines === 'hothead' ? 'delinquent' : d.lines === 'quiet' ? 'cold' : d.lines === 'rookie' ? 'cheerful' : 'serious', club: 'basketball' }); }
    const R0 = GK.SEIRIN_STAFF.riko; mk({ id: 'riko', kind: 'staff', d: { id: 'riko', traits: R0.traits.slice(), persona: R0.persona, bio: R0.bio, fem: true, year: 2 }, name: R0.name, given: 'Riko', family: 'Aida', cls: '2-B', look: Object.assign({}, R0.look), tone: 'serious', club: 'basketball (coach)' });
    const N0 = GK.SEIRIN_STAFF.nigo; mk({ id: 'nigo', kind: 'dog', dog: true, d: { id: 'nigo', traits: ['dog'], persona: N0.persona, bio: N0.bio }, name: N0.name, given: 'Nigō', family: '', look: { dog: true }, tone: 'dog' });
    mk({ id: 'takeda', kind: 'teacher', d: { id: 'takeda', traits: ['punctual', 'polite'], persona: 'Takeda-sensei, homeroom teacher of class 1-B and maths teacher; middle-aged, tired, dry humour, secretly kind.' }, name: 'Takeda-sensei', given: 'Takeda', family: 'sensei', look: { skin: '#e0a878', hair: '#5a5a5a', hairStyle: 'neat', eye: '#2a1c14', glasses: true, outfit: 'gakuran', h: 172 }, tone: 'serious' });
    mk({ id: 'kamiya', kind: 'teacher', d: { id: 'kamiya', traits: ['tough', 'kind', 'prankster'], persona: 'Kamiya-sensei (Kamiya Daisuke), 23, homeroom teacher of 2-D — the delinquents\' class. An ex-bōsōzoku gang leader who became a teacher "to fix the system from inside": bleached hair, loose tie, rides a motorbike to school, naps on the roof. Crude, loud, terrible at paperwork, but would jump off a building for his students. Settles fights with a headlock and a ramen treat. The delinquents respect him because he beat all of them once.' }, name: 'Kamiya-sensei', given: 'Kamiya', family: 'sensei', look: Object.assign({ skin: '#e8b48a', hair: '#e8c860', hairStyle: 'shaggy', eye: '#2a1c14', glasses: false, outfit: null, h: 182 }, { jersey: '#f4f4f4', trim: '#2a2a30', shorts: '#2a2a30', num: '#2a2a30', n: '', shoe: '#2a2a30', sock: '#f4f4f0' }), tone: 'delinquent' });
    // the stars of other schools (out in town on their own schedules)
    for (const d0 of GK.STARS) { const d = GK.withEdits(JSON.parse(JSON.stringify(d0))); mk({ id: d.id, kind: 'star', d, name: d.name, given: d.name.split(' ')[0], family: d.name.split(' ').slice(1).join(' '), look: lookOf(d), tone: 'cold', school: d.school, club: 'basketball' }); }
    // the other clubs: Kaijō, Shūtoku and Tōō practise in their own gyms in town (their stars are above)
    for (const key of ['kaijo', 'shutoku', 'too']) {
      GK.makeSchoolTeam(key, S.seed + key.length * 13).filter((d) => !GK.STARS.some((x) => x.id === d.id)).slice(0, 5).forEach((d0, i) => {
        const d = GK.withEdits(Object.assign(d0, { id: d0.canon ? d0.id : `rv_${key}_${i}` })); mk({ id: d.id, kind: 'rival', d, name: d.name, given: d.name.split(' ')[0], family: d.name.split(' ').slice(1).join(' '), look: lookOf(d), tone: GK.pick(['serious', 'cold', 'sporty', 'cheerful', 'sarcastic']), school: key, club: 'basketball' });
      });
    }
    // 160 students: 88 sit in the eight classrooms you can walk into, the rest are in classes held in the annex (you see
    // them in the morning, at the break, at lunch and after school)
    for (let i = 0; i < 160; i++) {
      const g = r() < 0.5 ? 'f' : 'm', club = CLUBS[Math.floor(r() * CLUBS.length)], cls = i < 88 ? CLASSES[i % CLASSES.length] : OTHER_CLASSES[i % OTHER_CLASSES.length];
      const d = { id: 'st' + i, traits: [], fem: g === 'f', skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * (r() < 0.85 ? 7 : HAIRS.length))], hairStyle: (g === 'f' ? GIRLHAIR : BOYHAIR)[Math.floor(r() * (g === 'f' ? GIRLHAIR : BOYHAIR).length)], eye: EYES[Math.floor(r() * EYES.length)], glasses: r() < 0.14, h: g === 'f' ? 148 + Math.floor(r() * 20) : 160 + Math.floor(r() * 24) };
      const nt = r() < 0.3 ? 0 : r() < 0.7 ? 1 : 2; for (let k = 0; k < nt; k++) { const t = STUDENT_TRAITS[Math.floor(r() * STUDENT_TRAITS.length)]; if (!d.traits.includes(t)) d.traits.push(t); }
      const tone = TONES[Math.floor(r() * TONES.length)];
      if (tone === 'delinquent' && g === 'm' && r() < 0.6) d.hairStyle = ['slick', 'mohawk', 'spiky'][Math.floor(r() * 3)];
      if (tone === 'delinquent' && !d.traits.includes('hotheaded') && r() < 0.6) d.traits.push('hotheaded');
      if (tone === 'gossip' && !d.traits.includes('gossip')) d.traits.push('gossip');
      const given = (g === 'f' ? GIRL : BOY)[Math.floor(r() * 24)], family = FAM[Math.floor(r() * FAM.length)];
      const baller = (tone === 'sporty' || d.traits.includes('competitive') || club[0] === 'going-home club') && r() < (g === 'm' ? 0.55 : 0.25);
      mk({ id: d.id, kind: 'student', d: GK.withEdits(d), gender: g, name: `${family} ${given}`, given, family, cls, tone, club: club[0], clubSpot: club[1], look: lookOf(d), seatIdx: Math.floor(i / CLASSES.length), townie: r() < 0.3, lunch: null, baller });
    }
    // the DELINQUENTS — Seirin's own "behind-the-gym" crew (they skip half their classes), and the Black Fang (黒牙), a
    // bōsōzoku gang that owns the streets at night
    for (const g of GANG) {
      const d = Object.assign({ traits: g.traits.slice(), fem: !!g.fem, persona: g.persona, eye: '#2a1c14' }, g.look);
      const L = lookOf(d, g.street ? null : g.fem ? 'sailor' : 'gakuran');
      if (g.street) Object.assign(L, { jersey: g.jacket || '#2a1a3a', trim: g.trim || '#c8a8ff', shorts: '#1a1a22', num: g.trim || '#c8a8ff', n: '', shoe: '#151517', sock: '#151517' });
      else if (!g.fem) Object.assign(L, { open: true, shirt: g.shirt || '#c8202c' });
      mk({ id: g.id, kind: g.street ? 'citizen' : 'student', role: g.street ? 'delinquent (Black Fang)' : undefined, gang: g.street ? 'street' : 'school', boss: !!g.boss, d, gender: g.fem ? 'f' : 'm', name: g.name, given: g.name.split(' ')[0], family: g.name.split(' ').slice(1).join(' '), cls: g.cls, tone: 'delinquent', club: g.street ? undefined : 'going-home club', look: L, home: 0.5 });
    }
    // townsfolk
    const KINDS = [['salaryman', 'm', 'gakuran'], ['office worker', 'f', null], ['student from another school', 'm', null], ['student from another school', 'f', 'sailor'], ['jogger', 'm', null], ['grandma', 'f', null], ['grandpa', 'm', null], ['kid', 'm', null], ['kid', 'f', null], ['college student', 'f', null], ['college student', 'm', null], ['street baller', 'm', null],
      ['salaryman', 'm', 'gakuran'], ['office worker', 'f', null], ['shopper', 'f', null], ['tourist', 'm', null], ['tourist', 'f', null], ['delivery rider', 'm', null], ['housewife', 'f', null], ['college student', 'f', null], ['salaryman', 'm', 'gakuran'], ['police officer', 'm', null], ['idol otaku', 'm', null], ['high-school girl', 'f', 'sailor']];
    for (let i = 0; i < 200; i++) {
      const [kind, g, out] = KINDS[i % KINDS.length], old = /grand/.test(kind), kid = kind === 'kid';
      const d = { id: 'ct' + i, traits: r() < 0.4 ? [STUDENT_TRAITS[Math.floor(r() * STUDENT_TRAITS.length)]] : [], fem: g === 'f', skin: SKINS[Math.floor(r() * SKINS.length)], hair: old ? '#c8c8c8' : HAIRS[Math.floor(r() * HAIRS.length)], hairStyle: (g === 'f' ? GIRLHAIR : BOYHAIR)[Math.floor(r() * 9)], eye: EYES[Math.floor(r() * EYES.length)], glasses: old || r() < 0.2, h: kid ? 128 + Math.floor(r() * 18) : old ? 150 + Math.floor(r() * 16) : g === 'f' ? 152 + Math.floor(r() * 18) : 164 + Math.floor(r() * 22) };
      const L = lookOf(d, out); if (!out) casual(L, r);
      if (kind === 'police officer') Object.assign(L, { jersey: '#2a3a6a', trim: '#e8e8e8', shorts: '#1e2a4a', glasses: false });
      if (kind === 'delivery rider') Object.assign(L, { jersey: '#3aa86a', trim: '#f4f4f4' });
      if (kind === 'salaryman') Object.assign(L, { hairStyle: r() < 0.5 ? 'neat' : 'slick' });
      const given = (g === 'f' ? GIRL : BOY)[Math.floor(r() * 24)], family = FAM[Math.floor(r() * FAM.length)];
      let tone = TONES[Math.floor(r() * TONES.length)]; if (tone === 'delinquent' && !/street baller|college|another school|high-school|delivery/.test(kind)) tone = old ? 'grumpy' : 'sarcastic';
      mk({ id: d.id, kind: 'citizen', role: kind, d, gender: g, name: `${family} ${given}`, given, family, tone, look: L, home: r(), walker: !/street baller|kid|police/.test(kind) && r() < 0.62 });
    }
    // shop staff (they stay behind their counters)
    [['burger', 'clerk_b', 'f'], ['konbini', 'clerk_k', 'm'], ['karaoke', 'clerk_ka', 'f'], ['ramen', 'clerk_r', 'm'], ['sports', 'clerk_s', 'm'], ['cafe', 'clerk_c', 'f'], ['arcade', 'clerk_a', 'm'], ['hospital', 'nurse', 'f']].forEach(([map, id, g], i) => {
      const d = { id, traits: ['polite'], fem: g === 'f', skin: SKINS[i % SKINS.length], hair: HAIRS[(i * 3) % 7], hairStyle: g === 'f' ? 'ponytail' : 'short', eye: '#2a1c14', h: g === 'f' ? 158 : 170 };
      const L = casual(lookOf(d, null), GK.seeded(i + 3)); if (map === 'hospital') Object.assign(L, { jersey: '#f4f8fc', trim: '#f8a8c8', shorts: '#f4f8fc' }); if (map === 'burger') Object.assign(L, { jersey: '#c8202c', trim: '#e8b830' });
      const given = (g === 'f' ? GIRL : BOY)[i * 3 % 24];
      mk({ id, kind: 'clerk', shop: map, d, gender: g, name: map === 'hospital' ? 'Nurse ' + FAM[i + 9] : `${FAM[i + 9]} ${given}`, given, family: FAM[i + 9], tone: 'polite', look: L, role: map === 'hospital' ? 'nurse' : 'works at ' + WD.DEFS[map].name });
    });
    // the saved side of everyone you've met
    for (const p of LIST) { const st = S.ppl[p.id]; if (st && st.edits) Object.assign(p, st.edits); }
    seats(); PP.relocateAll();
    (S.companions || []).forEach((id) => { const p = BY[id]; if (p) { p.follow = true; } });
  };
  PP.get = (id) => BY[id];
  // temporary people for events (a thief, a street musician, a rival gang…): not saved
  PP.spawn = function (o) { if (BY[o.id]) PP.despawn(BY[o.id]); const p = mk(Object.assign({ kind: 'extra', tone: 'polite', d: { id: o.id, traits: [] }, given: (o.name || '').split(' ')[0], family: '' }, o)); p.extra = true; return p; };
  PP.despawn = function (p) { if (!p) return; const i = LIST.indexOf(p); if (i >= 0) LIST.splice(i, 1); delete BY[p.id]; };
  PP.keyOf = (g) => keyOf(g);
  PP.ensure = (p) => ensure(p);
  PP.lookOf = (d, outfit) => lookOf(d, outfit);
  PP.casual = (L, r) => casual(L, r);
  // an avatar edited from the journal shows up right away
  GK.on('lookEdited', (id) => { const p = BY[id]; if (!p || p.dog) return; p.look = GK.lookWithEdits(id, p.baseLook); p.gymLook = null; p._cv = null; });
  PP.all = () => LIST;
  PP.team = () => LIST.filter((p) => p.kind === 'seirin');
  PP.onThisMap = () => { const m = ST.me.map; return LIST.filter((p) => p.map === m); };

  // ================================================================ relationships (Mirehollow's model)
  const REL = { kuroko: { kagami: [55, 'partners — the light and the shadow'], kise: [45, 'old teammate; Kise adores him'], aomine: [30, 'his old "light"; it\'s complicated'], momoi: [35, 'she has a huge crush on him'], nigo: [90, 'his dog'], riko: [40, 'respects her'] }, kagami: { kuroko: [50, 'partner; Kuroko drives him crazy'], aomine: [-15, 'rivals'], himuro: [45, 'his "brother" from America — complicated'], nigo: [-40, 'TERRIFIED of the dog'], kise: [5, 'rivals'], midorima: [0, 'rivals'] }, hyuga: { riko: [55, 'childhood friends (and more?)'], kiyoshi: [45, 'annoyed by him, trusts him completely'], izuki: [40, 'hates his puns'] }, izuki: { hyuga: [45, 'teammate since middle school'] }, koganei: { mitobe: [80, 'best friends; speaks for him'] }, mitobe: { koganei: [80, 'best friends'] }, riko: { hyuga: [50, 'childhood friend'], kiyoshi: [45, 'worried about his knee'], kagami: [25, 'great body, terrible brain'], kuroko: [35, 'can\'t read his numbers — they\'re too low'] }, kiyoshi: { hyuga: [50, 'his captain'], riko: [45, 'their coach'] }, kise: { kuroko: [70, 'Kurokocchi!'], kasamatsu: [40, 'his captain who kicks him'], aomine: [40, 'the one he wants to beat'] }, kasamatsu: { kise: [35, 'his idiot ace'] }, midorima: { takao: [30, 'won\'t admit they\'re friends'], kuroko: [10, 'old teammate'] }, takao: { midorima: [60, 'his favourite person to tease'] }, aomine: { momoi: [40, 'childhood friend, nag'], kuroko: [35, 'his old shadow'], kagami: [-5, 'the only one who might be fun'] }, momoi: { aomine: [55, 'childhood friend'], kuroko: [75, 'Tetsu-kun ♡'] }, murasakibara: { himuro: [50, 'Muro-chin'], akashi: [60, 'only listens to him'] }, himuro: { kagami: [40, 'his little brother — and his rival'], murasakibara: [45, 'Atsushi'] }, akashi: { kuroko: [30, 'his old sixth man'] } };
  PP.st = function (id) {
    let st = S.ppl[id]; if (st) return st;
    const p = BY[id]; if (!p || (p.kind === 'student' || p.kind === 'citizen' || p.kind === 'clerk') && !p.met) return null;
    st = S.ppl[id] = { bond: 0, label: '', mood: 'fine', met: false, mem: [], rel: {}, num: false, talks: 0, lastTalk: -1e9, named: !['student', 'citizen', 'clerk', 'rival'].includes(p.kind) || !!p.gang };
    const R = REL[id]; if (R) for (const k in R) st.rel[k] = R[k][0];
    if (GK.relsOf) for (const r of GK.relsOf(id)) if (st.rel[r.b] == null) st.rel[r.b] = r.v;
    if (p.kind === 'student' && p.tone === 'delinquent') st.bond = -8;
    return st;
  };
  const ensure = (p) => { p.met = true; return PP.st(p.id) || (S.ppl[p.id] = { bond: 0, label: '', mood: 'fine', met: false, mem: [], rel: {}, num: false, talks: 0, lastTalk: -1e9 }); };
  PP.tier = (b) => (b <= -60 ? 'Enemy' : b <= -30 ? 'Hostile' : b <= -10 ? 'Cold' : b < 10 ? 'Acquaintance' : b < 30 ? 'Friendly' : b < 55 ? 'Friend' : b < 80 ? 'Close friend' : 'Best friend');
  PP.bondColor = (b) => (b <= -30 ? '#ff4a3a' : b <= -10 ? '#ff9a5a' : b < 10 ? '#d8d8d8' : b < 30 ? '#9ae87a' : b < 55 ? '#5ad86a' : '#ffd84a');
  // a bond is slow to build and quick to lose; traits bend it (wary = half the gain, double the loss; kind = half the loss)
  PP.bond = function (id, delta) {
    const p = BY[id], st = p && ensure(p); if (!st || !delta) return;
    let d = GK.clamp(delta, -12, 10);
    if (d > 0) d *= has(p, 'wary') ? 0.5 : 0.8; else d *= (has(p, 'wary') ? 2 : 1.3) * (has(p, 'kind') ? 0.5 : 1);
    const before = st.bond; st.bond = GK.clamp(Math.round((st.bond + d) * 10) / 10, -100, 100);
    if (PP.tier(before) !== PP.tier(st.bond)) { GK.emit('toast', `${st.bond > before ? '💗' : '💔'} ${p.name}: ${PP.tier(st.bond)}`, 2.6); if (GK.trophies && Object.values(S.ppl).filter((x) => x.bond >= 30).length >= 10) GK.trophies.unlock('friends'); if (GK.trophies && /dating|girlfriend|boyfriend/i.test(st.label || '')) GK.trophies.unlock('dating'); }
  };
  PP.memory = function (id, text, imp = 1) {
    const p = BY[id], st = p && ensure(p); if (!st || !text) return;
    text = String(text).slice(0, 220); if (st.mem.slice(-5).some((m) => m.text === text)) return;
    st.mem.push({ day: S.day, t: Math.round(S.t), text, imp });
    if (st.mem.length > 36) { const old = st.mem.splice(0, 12); st.mem.unshift({ day: old[0].day, t: old[0].t, text: 'Older memories, half-remembered: ' + old.sort((a, b) => b.imp - a.imp).slice(0, 6).map((m) => m.text.slice(0, 70)).join(' · '), imp: 3 }); }
  };
  PP.rel = function (a, b, delta) { const st = PP.st(a); if (!st || !BY[b]) return; st.rel[b] = GK.clamp((st.rel[b] || 0) + GK.clamp(delta, -10, 10), -100, 100); };
  // something happened in front of people: they remember it, they react, and it turns into a rumor
  PP.witness = function (text, map, x, y, exclude = [], radius = 9) {
    if (!text) return [];
    const seen = [];
    for (const p of LIST) {
      if (p.map !== map || exclude.includes(p) || p.dog || Math.hypot(p.x - x, p.y - y) > radius * (has(p, 'gossip') ? 1.6 : 1)) continue;
      seen.push(p);
      if (p.kind !== 'citizen' || p.met) PP.memory(p.id, 'Saw it myself: ' + text, 2); else p.saw = (p.saw || []).concat(text).slice(-3);
    }
    if (seen.length) { S.rumors.push({ text, day: S.day, heat: 1 + seen.length * 0.2, known: seen.map((p) => p.id) }); if (S.rumors.length > 50) S.rumors.shift(); }
    return seen;
  };
  PP.witnessHere = (text) => PP.witness(text, ST.me.map, ST.me.x, ST.me.y);
  PP.classWitness = (text) => { const cls = LIST.filter((p) => p.cls === ST.YOUR_CLASS); cls.forEach((p) => p.met && PP.memory(p.id, 'In class: ' + text, 1)); S.rumors.push({ text, day: S.day, heat: 1, known: cls.map((p) => p.id) }); };

  // ================================================================ schedules: where is everyone right now?
  const pt = (name, p, sit) => {
    const f = WD.find(name); if (!f) return null;
    const key = name + '|' + p.id;
    PP.spotCache = PP.spotCache || {};
    let q = PP.spotCache[key];
    if (!q || q.day !== S.day) { const fp = WD.freePoint(f.map, f.s.x0, f.s.y0, f.s.x1, f.s.y1); q = PP.spotCache[key] = { map: f.map, x: fp.x, y: fp.y, day: S.day }; }
    return { map: q.map, x: q.x, y: q.y, spot: name, sit };
  };
  // the desks: every class gets its seats, everyone in that class gets one
  let SEATS = {};
  function seats() {
    SEATS = {};
    for (const fl of ['1F', '2F']) { const m = WD.get(fl); for (const sp of m.spots.filter((s) => s.type === 'class')) SEATS[sp.name.replace('Class ', '')] = m.obj.filter((o) => o.seat && o.x >= sp.x0 && o.x < sp.x1 && o.y >= sp.y0 && o.y < sp.y1).map((o) => ({ map: fl, x: o.x + o.w / 2, y: o.y + o.h + 0.32 })); }
    const by = {}; LIST.filter((p) => p.cls).forEach((p) => { (by[p.cls] = by[p.cls] || []).push(p); });
    for (const c in by) by[c].forEach((p, i) => (p.seat = (SEATS[c] || [])[(i + (c === ST.YOUR_CLASS ? 1 : 0)) % Math.max(1, (SEATS[c] || []).length)]));
    PP.mySeat = (SEATS[ST.YOUR_CLASS] || [])[0];
  }
  const LUNCH = { glutton: 'Cafeteria', introvert: 'Rooftop', sleepy: 'Rooftop', extrovert: 'Courtyard', gossip: 'Courtyard' };
  const hid = { map: null, hidden: true };
  // returns the target for person p at day/time: { map, x, y, spot, sit } or hidden
  PP.plan = function (p) { return plan0(p) || hid; };
  function plan0(p) {
    if (p.evGoal && (p.evUntil || 0) > S.day * 1440 + S.t) return p.evGoal;
    if (p.kind === 'extra') return p.evGoal || hid;
    if (p.meet && p.meet.day === S.day && S.t >= p.meet.t - 15 && S.t < p.meet.t + 50 && !p.follow) { const g = p.meet.place === 'home' ? null : pt(p.meet.place, p); if (g) return g; }
    if (p.gang) return gangPlan(p);
    const t = S.t, wd = ST.wd(S.day), late = has(p, 'late') ? 15 : has(p, 'punctual') ? -10 : 0;
    if (p.follow) return { map: ST.me.map, x: ST.me.x, y: ST.me.y, follow: true };
    if (p.kind === 'clerk') return p.shop === 'konbini' || p.shop === 'hospital' || (t >= 9 * 60 && t < 22 * 60) ? counter(p) : hid;
    if (p.kind === 'dog') { if (!S.flags.nigoFound && S.day < 12) return hid; const k = BY.kuroko; return k && k.map && (ST.atSchool(k.map) || k.map === 'town') ? { map: k.map, x: k.x + 0.9, y: k.y + 0.5, dogOf: k } : hid; }
    if (p.id === 'kamiya') { if (wd >= 5) return t > 19 * 60 && t < 23 * 60 ? pt(rot(p, ['Ramen Hanabi', 'Riverside', 'Konbini'], 2), p) : hid; if (t < 7 * 60 + 40 || t > 19 * 60) return hid; if (t < 8 * 60 + 25) return pt('Front gate', p); if (t < 12 * 60 + 20) return pt((S.day % 3) ? 'Staff room' : 'Rooftop', p); if (t < 13 * 60 + 10) return pt('Rooftop', p); if (t < 15 * 60 + 20) return pt('Staff room', p); return pt((S.day % 2) ? 'Behind the gym' : 'Outdoor court', p); }
    if (p.kind === 'teacher') { if (wd >= 5 || t < 7.5 * 60 || t > 18 * 60) return hid; if ((t >= 8.5 * 60 && t < 12 * 60 + 20) || (t >= 13 * 60 + 10 && t < 15 * 60 + 20)) return pt('Class 1-B', p); return pt('Staff room', p); }
    if (p.kind === 'star') { const g = starPlan(p, t, wd); if (!g.hidden) return g; return clubPlan(p, t, wd); }
    if (p.kind === 'rival') return clubPlan(p, t, wd);
    if (p.kind === 'citizen') return citizenPlan(p, t, wd);
    // Seirin, Riko, students
    if (p.id === 'kiyoshi' && !S.flags.kiyoshiBack) return t >= 7 * 60 && t < 21 * 60 ? pt('Room 304', p) : hid;
    const seirin = p.kind === 'seirin' || p.id === 'riko';
    if (wd >= 5) {
      if (seirin && wd === 6 && t >= 9 * 60 + 30 && t < 12 * 60 + 40) return pt('Court', p);
      if (seirin || p.townie) return weekendTown(p, t, wd);
      return hid;
    }
    if (p.skipDay === S.day && t < 15 * 60 + 20) return p.tone === 'delinquent' ? pt(rot(p, ['Behind the gym', 'Rooftop', 'Game Center'], 2), p) : hid; // skipping today
    if (t < 7 * 60 + 5 + (hsh(p.id) % 72) + late) return hid; // everyone has their own train
    if (t < 8 * 60 + 12 + late) return pt(morningSpot(p), p);
    if (t < 8 * 60 + 25 + late) return p.seat ? Object.assign({}, p.seat, { spot: 'Class ' + p.cls }) : pt('Corridor', p);
    if (t >= 10 * 60 + 20 && t < 10 * 60 + 32 && (p.id.charCodeAt(p.id.length - 1) + S.day) % 3 !== 0) return pt(breakSpot(p), p); // the short break
    if (t < 12 * 60 + 20) return p.seat ? Object.assign({}, p.seat, { spot: classSpot(p), sit: true }) : hid;
    if (t < 13 * 60 + 10) return pt(lunchSpot(p), p);
    if (t >= 14 * 60 + 10 && t < 14 * 60 + 20 && (p.id.charCodeAt(0) + S.day) % 2 === 0) return pt(breakSpot(p), p);
    if (t < 15 * 60 + 20) return p.seat ? Object.assign({}, p.seat, { spot: classSpot(p), sit: true }) : hid;
    if (seirin) {
      if (t < 19 * 60 + 30) { if (has(p, 'lazy') && (S.day * 7 + p.id.length) % 4 === 0) return weekendTown(p, t, wd); return pt('Court', p); }
      if (t < 20 * 60 + 10 && (has(p, 'workhorse') || (S.day + p.id.length) % 3 === 0)) return pt('Court', p);
      return eveningTown(p, t);
    }
    if (t < 17 * 60 + 30 && p.clubSpot) return pt(p.clubSpot, p);
    if (t < 18 * 60 && p.baller && onCourtCrew(p, 'pm', 5)) return pt('Outdoor court', p);
    if (t < 17 * 60 + 30 && p.club === 'going-home club' && p.townie) return eveningTown(p, t);
    return p.townie && t < 21 * 60 ? eveningTown(p, t) : hid;
  }
  function counter(p) {
    const m = WD.get(p.shop), o = m.obj.find((q) => q.shop || q.type === 'counter');
    if (!o) return { map: p.shop, x: m.W / 2, y: 2 };
    return { map: p.shop, x: o.x + o.w / 2, y: o.y - 0.5 < 1.2 ? o.y + o.h + 0.6 : o.y - 0.5, spot: 'counter', face: Math.PI / 2 };
  }
  // before homeroom: the shoe lockers, the courtyard, the front path — friends in their usual corners
  const MORNING_OF = { kagami: 'Outdoor court', kuroko: 'Outdoor court', nigo: 'Outdoor court', hyuga: 'Entrance (genkan)', izuki: 'Entrance (genkan)', riko: 'Entrance (genkan)', koganei: 'Courtyard', mitobe: 'Courtyard', tsuchida: 'Front path', furihata: 'Courtyard', fukuda: 'Courtyard', kawahara: 'Courtyard' };
  function morningSpot(p) {
    if (MORNING_OF[p.id]) return MORNING_OF[p.id];
    if (p.baller && onCourtCrew(p, 'am', 2)) return 'Outdoor court';
    if (p.clubSpot && /tennis|soccer|baseball|track|swimming|kendo|volleyball/.test(p.club) && (p.id.charCodeAt(p.id.length - 1) + S.day) % 3 === 0) return p.clubSpot; // morning practice (asa-ren)
    if (p.tone === 'delinquent') return GK.pick ? ['Behind the gym', 'Bike lot', 'Front path'][(S.day + p.id.length) % 3] : 'Bike lot';
    const L = ['Courtyard', 'Courtyard', 'Entrance (genkan)', 'Front path', 'Corridor', 'Bike lot', classSpot(p), classSpot(p), 'Cafeteria', 'Park'];
    return L[(p.id.charCodeAt(p.id.length - 1) * 7 + S.day * 3) % L.length];
  }
  function breakSpot(p) {
    if (p.kind === 'seirin' && p.d.year === 2) return ['Corridor', 'Class 2-B', 'School store'][(S.day + p.id.length) % 3];
    if (p.kind === 'seirin' || p.id === 'riko') return ['Corridor', 'School store', 'Courtyard'][(S.day + p.id.length) % 3];
    const L = ['Corridor', 'Corridor', "Boys' toilets", "Girls' toilets", 'School store', 'Courtyard', classSpot(p)];
    const k = L[(p.id.charCodeAt(p.id.length - 1) + S.day * 5) % L.length];
    return k === "Boys' toilets" && p.gender === 'f' ? "Girls' toilets" : k === "Girls' toilets" && p.gender === 'm' ? "Boys' toilets" : k;
  }
  const classSpot = (p) => (p.seat ? 'Class ' + p.cls : 'Corridor');
  // who plays at the outdoor court today (a few at a time — in the anime it's barely five people shooting around)
  const CREW = {};
  function onCourtCrew(p, slot, n) {
    const k = S.day + ':' + slot; let set = CREW[k];
    if (!set) { const r = GK.seeded((S.seed || 1) + S.day * 31 + slot.length * 7), ball = LIST.filter((q) => q.baller); for (let i = ball.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ball[i], ball[j]] = [ball[j], ball[i]]; } set = CREW[k] = new Set(ball.slice(0, n).map((q) => q.id)); }
    return set.has(p.id);
  }
  function lunchSpot(p) {
    if (p.lunch && p.lunchDay === S.day) return p.lunch;
    p.lunchDay = S.day;
    for (const k of Object.keys(LUNCH)) if (has(p, k) && Math.random() < 0.7) return (p.lunch = LUNCH[k]);
    if (p.tone === 'delinquent' && Math.random() < 0.6) return (p.lunch = 'Behind the gym');
    if (p.id === 'kagami' || p.id === 'kuroko') return (p.lunch = GK.pick(['Rooftop', 'Cafeteria', 'Class 1-B', 'School store', 'Rooftop']));
    if (p.id === 'riko' || p.id === 'hyuga') return (p.lunch = GK.pick(['Class 2-B', 'Rooftop', 'Cafeteria']));
    if (p.kind === 'seirin') return (p.lunch = GK.pick(['Cafeteria', 'Cafeteria', 'Courtyard', 'Rooftop', 'School store', classSpot(p), p.id === 'koganei' || p.id === 'kawahara' ? 'Outdoor court' : 'Cafeteria']));
    if (p.baller && onCourtCrew(p, 'lunch', 4)) return (p.lunch = 'Outdoor court');
    return (p.lunch = GK.pick(['Cafeteria', 'Cafeteria', 'Cafeteria', 'School store', 'Courtyard', 'Courtyard', 'Rooftop', 'Park', 'Tennis courts', 'Sports field', 'Library', 'Front path', 'Bike lot', classSpot(p)]));
  }
  const TOWN_SPOTS = ['Station plaza', 'Shopping street', 'Central park', 'Riverside', 'Park court', 'Arena plaza', 'Shrine', 'Maji Burger', 'Konbini', 'Game Center', 'Café Lemon', 'Ramen Hanabi', 'Karaoke UTA', 'Sports Kanda'];
  const FAV = { kagami: ['Maji Burger', 'Riverside court', 'Park court'], kuroko: ['Maji Burger', 'Maji Burger', 'Riverside court', 'Central park'], hyuga: ['Sports Kanda', 'Ramen Hanabi'], izuki: ['Café Lemon', 'Shopping street'], koganei: ['Game Center', 'Karaoke UTA'], mitobe: ['Game Center', 'Konbini'], tsuchida: ['Café Lemon', 'Station plaza'], furihata: ['Maji Burger', 'Game Center'], fukuda: ['Ramen Hanabi', 'Park court'], kawahara: ['Karaoke UTA', 'Maji Burger'], kiyoshi: ['Shrine', 'Central park'], riko: ['Sports Kanda', 'Café Lemon'] };
  function rot(p, list, hours) { const k = Math.floor(S.t / 60 / (hours || 1.5)) + S.day * 13 + p.id.length * 7; return list[k % list.length]; }
  const fest = (t) => GK.events && GK.events.festival && t > 17 * 60;
  function weekendTown(p, t) { if (fest(t) && t < 22 * 60) return pt('Shrine', p); if (t < 10 * 60 || t > 20 * 60) return hid; return pt(rot(p, FAV[p.id] || TOWN_SPOTS, 2), p); }
  function eveningTown(p, t) { if (t > 21 * 60 + 30) return hid; if (fest(t)) return pt('Shrine', p); if (p.kind === 'seirin' && (p.id === 'kagami' || p.id === 'kuroko') && t < 21 * 60) return pt('Maji Burger', p); return (S.day + p.id.length) % 3 === 0 ? pt(rot(p, FAV[p.id] || TOWN_SPOTS, 1), p) : hid; }
  function citizenPlan(p, t) {
    if (t < 7 * 60 + p.home * 120 || t > 21 * 60 + p.home * 90) return hid;
    if (p.role === 'street baller') return pt(rot(p, ['Park court', 'Riverside court', 'Park court'], 2), p);
    if (fest(t) && p.home < 0.55 && t < 22 * 60) return pt('Shrine', p);
    if (p.role === 'police officer') return pt(rot(p, ['Koban', 'Station plaza', 'Shopping street'], 2), p);
    if (GK.events && GK.events.rain() && p.home < 0.6) return p.home < 0.3 ? hid : pt(rot(p, ['Konbini', 'Café Lemon', 'Game Center', 'Maji Burger', 'Karaoke UTA', 'Ramen Hanabi'], 1), p);
    if (p.walker) { if (!p.street || p.street.day !== S.day) { const q = PP.streetPoint(GK.rand(8, 312), GK.rand(16, 250), 30); p.street = { day: S.day, x: q.x, y: q.y }; } return { map: 'town', x: p.street.x, y: p.street.y, spot: 'street', walk: true }; }
    if (p.role === 'kid' && t > 16 * 60) return pt(rot(p, ['Central park', 'Riverside', 'Game Center'], 1), p);
    const kise = BY.kise; if (p.gender === 'f' && p.role !== 'grandma' && kise && kise.map === 'town' && kise.spotName === 'Station plaza' && p.id.charCodeAt(2) % 4 === 0) return { map: 'town', x: kise.x + Math.cos(p.home * 6.28) * 1.6, y: kise.y + 1 + Math.sin(p.home * 6.28) * 0.8, fan: true };
    return pt(rot(p, TOWN_SPOTS, 1 + p.home), p);
  }
  // somewhere on a sidewalk / plaza / crossing near (x, y) — where the pedestrians go
  const STREET = new Set([WD.T.walk, WD.T.plaza, WD.T.cross, WD.T.path, WD.T.bridge]);
  PP.streetPoint = function (x, y, R) {
    const m = WD.get('town');
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, d = GK.rand(R * 0.3, R), px = GK.clamp(x + Math.cos(a) * d, 2, m.W - 2), py = GK.clamp(y + Math.sin(a) * d, 15, 262); if (STREET.has(m.tiles[Math.floor(py) * m.W + Math.floor(px)]) && !WD.solidAt(m, px, py)) return { x: px, y: py }; }
    return WD.nearestFree('town', x, y);
  };
  // the delinquents' days: the school crew hangs at the bike lot and behind the gym, skips class on the roof, then hits the
  // game center; the Black Fang sleep all day and own the night (the konbini, the station, the riverside)
  function gangPlan(p) {
    const t = S.t, wd = ST.wd(S.day), k = S.day * 5 + p.id.length;
    if (p.gang === 'street') {
      if (t < 18 * 60 + 30 && !(wd >= 5 && t > 14 * 60)) return hid;
      if (t > 23 * 60 + 50) return hid;
      return pt(rot(p, ['Konbini', 'Game Center', 'Riverside', 'Station plaza', 'Riverside court', 'Shopping street'], 1.2), p);
    }
    if (wd >= 5) return t > 13 * 60 && t < 22 * 60 ? pt(rot(p, ['Game Center', 'Station plaza', 'Konbini', 'Karaoke UTA'], 2), p) : hid;
    if (t < 7 * 60 + 50 || t > 21 * 60 + 30) return hid;
    const skip = k % 5 !== 0; // most days, most of class
    if (t < 8 * 60 + 25) return pt(k % 2 ? 'Bike lot' : 'Behind the gym', p);
    if (t < 12 * 60 + 20) return skip ? pt(k % 3 ? 'Rooftop' : 'Behind the gym', p) : hid;
    if (t < 13 * 60 + 10) return pt(k % 2 ? 'Behind the gym' : 'Rooftop', p);
    if (t < 15 * 60 + 20) return skip && k % 2 ? pt('Rooftop', p) : hid;
    if (t < 17 * 60 + 30) return pt(k % 3 ? 'Behind the gym' : 'Bike lot', p);
    return pt(rot(p, ['Game Center', 'Konbini', 'Maji Burger'], 1.5), p);
  }
  // the other schools' clubs: practice in their gym after school, Saturday mornings too (Aomine skips, of course)
  const COURT_OF = { kaijo: 'Kaijō court', shutoku: 'Shūtoku court', too: 'Tōō court' };
  function clubPlan(p, t, wd) {
    const c = COURT_OF[p.school]; if (!c) return hid;
    if (p.id === 'aomine' && (S.day + p.id.length) % 4 !== 0) return hid;
    if (p.id === 'momoi' || p.id === 'aomine' || p.id === 'kise' || p.id === 'kasamatsu' || p.id === 'midorima' || p.id === 'takao' || p.kind === 'rival') {
      if (wd < 5 && t >= 16 * 60 && t < 19 * 60 + 15) return pt(c, p);
      if (wd === 5 && t >= 9 * 60 + 30 && t < 12 * 60 + 30) return pt(c, p);
    }
    return hid;
  }
  // the stars: rare, on their own clocks
  function starPlan(p, t, wd) {
    const D = S.day, wk = Math.floor(D / 7);
    switch (p.id) {
      case 'kise': if ((wd >= 5 && t > 13 * 60 && t < 17 * 60) || (wd === 3 && t > 18 * 60 && t < 20 * 60)) return Object.assign(pt(wd >= 5 ? 'Station plaza' : 'Maji Burger', p), {}); return hid;
      case 'kasamatsu': return wd === 6 && t > 13 * 60 && t < 16 * 60 ? pt('Station plaza', p) : hid;
      case 'aomine': return t > 18 * 60 + 30 && t < 21 * 60 + 30 && wd !== 6 && (D + wk) % 3 !== 0 ? pt('Riverside court', p) : wd === 5 && t > 12 * 60 && t < 15 * 60 ? pt('Rooftop', p) && hid : hid;
      case 'momoi': return BY.aomine && BY.aomine.map && t > 19 * 60 && t < 21 * 60 ? pt('Riverside court', p) : wd === 5 && t > 14 * 60 && t < 17 * 60 ? pt('Café Lemon', p) : hid;
      case 'midorima': return wd === 5 && t > 15 * 60 && t < 18 * 60 ? pt('Shrine', p) : wd === 2 && t > 17 * 60 + 30 && t < 19 * 60 ? pt('Konbini', p) : hid;
      case 'takao': return wd === 5 && t > 15 * 60 && t < 18 * 60 ? pt('Shrine', p) : hid;
      case 'murasakibara': return wd === 6 && t > 14 * 60 && t < 18 * 60 && wk % 2 === 1 ? pt('Konbini', p) : hid;
      case 'himuro': return wd === 6 && t > 15 * 60 && t < 18 * 60 && wk % 2 === 1 ? pt('Riverside court', p) : hid;
      case 'akashi': return wd === 6 && t > 10 * 60 && t < 12 * 60 && wk >= 2 && wk % 3 === 2 ? pt('Park court', p) : hid;
    }
    return hid;
  }

  // ================================================================ moving around (only the map you're on is simulated)
  const hop = (from, to) => {
    const P = WD.get(from).portals, school = (m) => ST.atSchool(m);
    if (from === '2F') return P.find((q) => q.to === (to === 'roof' ? 'roof' : '1F'));
    if (from === 'roof') return P.find((q) => q.to === '2F');
    if (from === 'gym') return P.find((q) => q.to === '1F');
    if (from === 'canteen') return P.find((q) => q.to === '1F');
    if (from === '1F') { if (to === '2F' || to === 'roof') return P.find((q) => q.to === '2F'); if (to === 'gym') return P.find((q) => q.to === 'gym'); if (to === 'canteen') return P.find((q) => q.to === 'canteen'); return P.find((q) => q.menu === 'gate'); }
    if (from === 'town') { if (school(to)) return P.find((q) => q.to === '1F'); return P.find((q) => q.to === to) || null; }
    return P.find((q) => q.back || q.menu === 'home');
  };
  // where someone coming from map `from` shows up on map `to`
  const hsh = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  PP.hsh = hsh;
  const arrival = (to, from, p) => {
    if (to === 'town') { if (ST.atSchool(from)) return [67, 184]; const [x, y] = WD.townDoor(from || 'burger'); return [x, y]; }
    if (to === '1F') {
      if (from === '2F' || from === 'roof') return [28.5, 39.6]; if (from === 'gym') return [76.6, 36.5]; if (from === 'canteen') return [44, 22.4];
      // coming to school: most through the front gate (spread across it), the cyclists from the bike lot
      if (p) { const k = hsh(p.id + S.day); if (k % 5 === 0) { const q = WD.nearestFree('1F', 5 + (k % 15), 58 + (k % 3)); return [q.x, q.y]; } return [41.5 + (k % 13), 86.5 + (k % 3) * 0.8]; }
      return [48, 87];
    }
    if (to === '2F') return [28.5, 39.6];
    if (to === 'gym') return [2.2, 15];
    if (to === 'roof') return [70.5, 41.5];
    const m = WD.get(to); return m && m.entry ? m.entry : [5, 5];
  };
  const place = (p, g) => { p.goal = g.hidden ? null : g; p.map = g.hidden ? null : g.map; if (!g.hidden) { p.x = g.x; p.y = g.y; } p.path = null; p.via = null; p.state = g.sit ? 'sit' : 'idle'; p.sit = !!g.sit; p.speed = 0; if (g.sit) p.face = -Math.PI / 2; if (g.face != null) p.face = g.face; p.spotName = g.spot || null; };
  PP.relocateAll = function () { for (const p of LIST) { if (p.follow) continue; const g = PP.plan(p); p.planKey = keyOf(g); place(p, g); } PP.onMap(ST.me.map); };
  const keyOf = (g) => (g.hidden ? 'hidden' : g.map + ':' + (g.spot || '') + ':' + (g.sit ? 's' : '') + (g.fan ? 'f' : ''));
  PP.onMap = function (map, from) {
    // companions come along
    for (const p of LIST) if (p.follow) { p.map = map; p.x = ST.me.x + GK.rand(-0.8, 0.8); p.y = ST.me.y + 0.9; p.path = null; }
  };
  PP.update = function (dt) {
    const me = ST.me;
    PP.planT = (PP.planT || 0) - dt;
    if (PP.planT <= 0) {
      PP.planT = 0.8;
      const per = ST.period(S.t, ST.wd(S.day));
      for (const p of LIST) {
        if (p.inTalk) continue;
        if (p.followAfter && per !== 'class' && per !== 'class2') { if (p.map === me.map || p.map) { p.followAfter = false; startFollow(p); GK.emit('toast', `${p.name} catches up with you`, 2.4); const a = arrival(me.map, p.map); if (p.map !== me.map) { p.map = me.map; p.x = a[0]; p.y = a[1]; } } }
        const g = PP.plan(p), k = keyOf(g);
        if (k === p.planKey && !p.follow && !g.dogOf && !g.fan) continue;
        p.planKey = k;
        const here = p.map === me.map, there = !g.hidden && g.map === me.map;
        if (g.follow || g.dogOf || g.fan) { p.goal = g; if (p.map !== g.map) { const a = arrival(g.map, p.map, p); p.map = g.map; p.x = a[0]; p.y = a[1]; } p.path = null; p.state = 'walk'; continue; }
        if (!here && !there) { place(p, g); continue; }
        if (!here && there) { const a = arrival(g.map, p.map, p); p.map = g.map; p.x = a[0]; p.y = a[1]; }
        p.goal = g; p.path = null; p.state = 'walk'; p.sit = false;
      }
    }
    // Tokyo is crowded wherever you are: pedestrians who drift far from you come back around the next corner
    if (me.map === 'town') {
      PP.crowdT = (PP.crowdT || 0) - dt;
      if (PP.crowdT <= 0) {
        PP.crowdT = 0.4; let n = 0;
        const W = LIST.filter((p) => p.walker && p.map === 'town' && !p.inTalk && !p.follow && p.goal && p.goal.walk), near = W.filter((p) => Math.hypot(p.x - me.x, p.y - me.y) < 36).length;
        for (const p of W) {
          if (n >= 8 || near + n >= 75) break;
          if (Math.hypot(p.x - me.x, p.y - me.y) < 36) continue;
          const a = Math.random() * 6.283, d = GK.rand(15, 30), q = PP.streetPoint(me.x + Math.cos(a) * d * 0.6, me.y + Math.sin(a) * d, 5);
          if (Math.abs(q.x - me.x) < 12 && Math.abs(q.y - me.y) < 22) continue; // not in plain sight
          p.x = q.x; p.y = q.y; p.path = null; p.state = 'idle'; p.idleT = 0; n++;
        }
      }
    }
    // path searches: several per frame, inside a small time budget (crowds start walking at every bell)
    const t0 = performance.now();
    for (const q of LIST) {
      if (q.map !== me.map || q.state !== 'walk' || q.path || !q.goal || q.goal.follow || q.goal.dogOf || q.goal.fan) continue;
      planPath(q); if (performance.now() - t0 > 5) break;
    }
    for (const p of LIST) if (p.map === me.map) step(p, dt);
    life(dt);
  };
  function planPath(p) {
    const g = p.goal;
    if (g.hidden || g.map !== p.map) {
      const portal = hop(p.map, g.hidden ? 'hidden' : g.map);
      if (!portal) { place(p, g); return; }
      const cx = (portal.r[0] + portal.r[2]) / 2, cy = (portal.r[1] + portal.r[3]) / 2;
      p.path = WD.path(p.map, p.x, p.y, cx, cy) || [{ x: cx, y: cy }]; p.via = portal;
    } else { p.path = WD.path(p.map, p.x, p.y, g.x, g.y) || [{ x: g.x, y: g.y }]; p.via = null; }
  }
  function step(p, dt) {
    p.bubT = Math.max(0, p.bubT - dt);
    p.anim += dt * (p.speed > 0.2 ? 6 : 1.5);
    if (p.recT > 0) { p.recT -= dt; p.speed = 0; return; }
    if (p.laps && !p.inTalk) { lapStep(p, dt); return; }
    if (p.inTalk) { p.speed = 0; p.face = Math.atan2(ST.me.y - p.y, ST.me.x - p.x); return; }
    // following someone (you, or the dog following Kuroko, or fans around Kise)
    if (p.goal && (p.goal.follow || p.goal.dogOf || p.goal.fan)) {
      const tx = p.goal.follow ? ST.me.x : p.goal.dogOf ? p.goal.dogOf.x + 0.9 : p.goal.x, ty = p.goal.follow ? ST.me.y : p.goal.dogOf ? p.goal.dogOf.y + 0.5 : p.goal.y;
      if (p.goal.dogOf && p.goal.dogOf.map !== p.map) { p.map = p.goal.dogOf.map; p.x = tx; p.y = ty; }
      const d = Math.hypot(tx - p.x, ty - p.y), stop = p.goal.follow ? 1.3 : 0.6;
      if (d > 12) { p.x = tx - 0.8; p.y = ty + 0.6; return; }
      if (d > stop) { const v = Math.min(d * 2.2, p.dog ? 6.8 : 6.4), nx = p.x + (tx - p.x) / d * v * dt, ny = p.y + (ty - p.y) / d * v * dt; const m = WD.get(p.map); if (!WD.solidAt(m, nx, ny)) { p.x = nx; p.y = ny; } else { p.x += (tx - p.x) * dt; p.y += (ty - p.y) * dt; } p.face = Math.atan2(ty - p.y, tx - p.x); p.speed = v; }
      else { p.speed = 0; if (p.goal.follow || p.goal.fan) p.face = Math.atan2((p.goal.fan ? BY.kise.y : ST.me.y) - p.y, (p.goal.fan ? BY.kise.x : ST.me.x) - p.x); }
      return;
    }
    if (p.state === 'walk' && p.path) {
      const w = p.path[0];
      if (!w) { // arrived
        if (p.via) { const g = p.goal, v = p.via; p.via = null; p.path = null; if (!g || g.hidden) { p.map = null; return; } const to = v.menu === 'gate' ? 'town' : v.back ? 'town' : v.menu === 'home' ? 'town' : v.to; if (to !== ST.me.map) { place(p, g); return; } const a = arrival(to, p.map); p.map = to; p.x = a[0]; p.y = a[1]; return; }
        const g = p.goal; p.state = g && g.sit ? 'sit' : 'idle'; p.sit = !!(g && g.sit); p.speed = 0; p.idleT = GK.rand(3, 10); if (p.sit) p.face = -Math.PI / 2; if (g && g.face != null) p.face = g.face; p.spotName = g && g.spot;
        return;
      }
      const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy), v = p.runT > 0 ? p.runV || 5.2 : (has(p, 'late') && ST.period(S.t, ST.wd(S.day)) === 'class' ? 3.8 : p.tone === 'sporty' || p.kind === 'seirin' || p.kind === 'star' ? 2.6 : p.role === 'grandpa' || p.role === 'grandma' ? 1.3 : p.role === 'kid' || p.role === 'jogger' || p.role === 'delivery rider' ? 3 : 2.2) * (p.walkK || 1);
      if (p.runT > 0) p.runT -= dt;
      if (d < 0.15) { p.path.shift(); return; }
      p.x += dx / d * Math.min(d, v * dt); p.y += dy / d * Math.min(d, v * dt); p.face = Math.atan2(dy, dx); p.speed = v;
      return;
    }
    p.speed = 0;
    if (p.state === 'idle' && p.goal && p.goal.walk && !p.chat) { // a pedestrian: keep walking the streets
      p.idleT -= dt * 3;
      if (p.idleT <= 0) { p.idleT = GK.rand(1, 10); const me = ST.me, near = me.map === p.map && Math.random() < 0.6, q = near ? PP.streetPoint((p.x + me.x) / 2, (p.y + me.y) / 2, 22) : PP.streetPoint(p.x, p.y, GK.rand(14, 40)); p.path = WD.path(p.map, p.x, p.y, q.x, q.y, 9000); if (p.path && p.path.length) p.state = 'walk'; }
      return;
    }
    if (p.state === 'idle' && !p.sit && !p.chat) { // drift around the spot now and then
      p.idleT -= dt;
      if (p.idleT <= 0) { p.idleT = GK.rand(5, 14); if (p.goal && p.goal.spot && Math.random() < 0.45) { const g = pt(p.goal.spot, p); if (g && g.map === p.map) { const f = WD.find(p.goal.spot); const fp = f ? WD.freePoint(f.map, f.s.x0, f.s.y0, f.s.x1, f.s.y1) : null; if (fp) { p.path = WD.path(p.map, p.x, p.y, fp.x, fp.y); if (p.path && p.path.length) p.state = 'walk'; } } } }
    }
  }

  // ================================================================ everyday life on your map: chatter, gossip, traits
  const RUMOR_OPEN = { gossip: ['Did you hear? ', 'Okay so listen — ', 'You didn\'t hear it from me, but '], delinquent: ['Tch. Apparently ', 'Heard '], shy: ['U-um… I heard ', 'S-someone said '], cheerful: ['Guess what! ', 'Ehh, did you know '], sarcastic: ['Oh great, apparently ', 'Wow. So '], cold: ['', 'They\'re saying '], airhead: ['Ehh? Someone said ', 'Wait, isn\'t it true that '], nerd: ['Reportedly, '], sporty: ['Yo! ', 'Hey, '], serious: ['I heard that '], polite: ['Excuse me, but I heard that '], dramatic: ['You will NOT believe this. ', 'Oh my god — '] };
  const SMALL = ['So, did you finish the homework?', 'I\'m so hungry.', 'Club is gonna kill me today.', 'Ugh, math next.', 'Wanna go to the konbini after?', 'Did you see the new transfer student?', 'The basketball club is weird this year.', 'It\'s so hot today…', 'Is it raining later?', 'I want melon bread.'];
  const PUNS = ['The ball\'s in your court — get it? Court?', 'I came up with a new one: "a smart basket ball… is a well-rounded player."', 'Don\'t be so shot-sighted.', 'I\'m a little hoopset about that.', 'That pass was dribble-ly genius.'];
  const bubble = (p, text, secs = 3) => { if (!p || !p.map) return; p.bub = text; p.bubT = secs; };
  PP.bubble = bubble;
  function life(dt) {
    const me = ST.me, here = LIST.filter((p) => p.map === me.map && !p.inTalk);
    PP.lifeT = (PP.lifeT || 0) - dt; if (PP.lifeT > 0) return;
    PP.lifeT = GK.rand(1.2, 2.6);
    const per = ST.period(S.t, ST.wd(S.day)), inClass = (per === 'class' || per === 'class2') && ST.atSchool(me.map);
    // groups chatting (rumors spread; gossips talk most)
    if (!inClass) {
      const idle = here.filter((p) => p.state === 'idle' && !p.dog && p.kind !== 'clerk' && !p.chat);
      const a = GK.pick(idle);
      if (a) {
        const near = idle.filter((b) => b !== a && Math.hypot(b.x - a.x, b.y - a.y) < 3.2 && !(has(b, 'introvert') && Math.random() < 0.6)).slice(0, 3);
        if (near.length) {
          const group = [a].concat(near);
          group.forEach((s) => { s.chat = true; s.face = Math.atan2(a.y - s.y, a.x - s.x); }); a.face = Math.atan2(near[0].y - a.y, near[0].x - a.x);
          const speaker = group.slice().sort((x, y) => (has(y, 'gossip') ? 2 : 0) - (has(x, 'gossip') ? 2 : 0) + Math.random() - 0.5)[0];
          const pool = S.rumors.filter((r) => r.known.includes(speaker.id) && r.day >= S.day - 4);
          const r = pool.length && Math.random() < (has(speaker, 'gossip') ? 0.9 : 0.5) ? GK.pick(pool) : null;
          if (r) { bubble(speaker, (GK.pick(RUMOR_OPEN[speaker.tone] || ['']) + r.text).replace(/^(.)/, (c) => c.toUpperCase()), 4.5); group.forEach((s) => { if (!r.known.includes(s.id)) { r.known.push(s.id); if (s.met) PP.memory(s.id, `Heard from ${speaker.given}: ${r.text}`, 1); } }); r.heat += 0.3; }
          else bubble(speaker, has(speaker, 'puns') ? GK.pick(PUNS) : speaker.kind === 'seirin' ? GK.pick(['Riko\'s menu today… I\'m dead.', 'Did you see Kagami\'s dunk yesterday?', 'Winter Cup… we have to make it.', 'Where\'s Kuroko? …oh. He\'s right there.']) : GK.pick(SMALL), 3.4);
          setTimeout(() => group.forEach((s) => (s.chat = false)), 7000);
        }
      }
    }
    // traits on display
    for (const p of here) {
      if (p.dog) { if (Math.random() < 0.08) bubble(p, GK.pick(['Wan!', 'Wan wan!', '*wags*']), 1.6); const kg = BY.kagami; if (kg && kg.map === p.map && Math.hypot(kg.x - p.x, kg.y - p.y) < 2.6 && !kg.inTalk) { bubble(kg, GK.pick(['D-D-DOG!!', 'GET IT AWAY FROM ME!', 'Kuroko!! Your dog!!']), 2.4); kg.recT = 0; const a = Math.atan2(kg.y - p.y, kg.x - p.x); kg.path = [{ x: kg.x + Math.cos(a) * 5, y: kg.y + Math.sin(a) * 5 }]; kg.state = 'walk'; } continue; }
      if (has(p, 'sleepy') && (p.sit || p.state === 'idle') && Math.random() < 0.04) bubble(p, '💤', 3);
      if (has(p, 'puns') && p.state === 'idle' && Math.random() < 0.02) bubble(p, GK.pick(PUNS), 3.4);
      if (has(p, 'clumsy') && p.state === 'walk' && Math.random() < 0.02) { bubble(p, GK.pick(['Waah—!', '*trips*', 'Ow…']), 2); p.recT = 1; }
      if (has(p, 'prankster') && p.state === 'idle' && Math.random() < 0.015) { const v = here.find((o) => o !== p && !o.dog && Math.hypot(o.x - p.x, o.y - p.y) < 3); if (v) { bubble(p, GK.pick(['*pokes ' + v.given + '\'s side*', '*sneaks up behind ' + v.given + '*', 'Hehe~']), 2.6); setTimeout(() => bubble(v, GK.pick(['Hey!!', 'Cut it out!', 'Hyaa!']), 2), 900); } }
      if (has(p, 'flirt') && p.state === 'idle' && Math.random() < 0.01 && Math.hypot(p.x - me.x, p.y - me.y) < 4 && (PP.st(p.id) || {}).met) bubble(p, GK.pick(['Looking good today~', '*winks at you*', 'Oh, hey you ♡']), 2.6);
      // the GHOST: suddenly right next to you (or someone else) — they jump
      if (has(p, 'ghost') && !p.follow && p.kind !== 'citizen' && Math.random() < 0.012 && !GK.chat.active && Math.hypot(p.x - me.x, p.y - me.y) < 9 && !(p.sit && (per === 'class' || per === 'class2'))) {
        const a = me.face + Math.PI * (Math.random() < 0.5 ? 0.6 : -0.6), nx = me.x + Math.cos(a) * 0.8, ny = me.y + Math.sin(a) * 0.8;
        if (!WD.solidAt(WD.get(me.map), nx, ny)) { p.x = nx; p.y = ny; p.face = Math.atan2(me.y - ny, me.x - nx); p.state = 'idle'; p.path = null; p.idleT = 6; bubble(p, GK.pick(['…I\'ve been here the whole time.', 'Good morning.', '…hello.', 'You walked right past me.']), 3.2); GK.emit('shake', 3); GK.emit('toast', `😱 ${p.name} was RIGHT next to you`, 2.2); if (p.met) PP.memory(p.id, `Startled ${S.name} again by just being there.`, 1); }
      }
      // the extrovert walks up and says hi
      if (has(p, 'extrovert') && p.state === 'idle' && !p.inTalk && Math.random() < 0.01 && Math.hypot(p.x - me.x, p.y - me.y) < 8 && ((PP.st(p.id) || {}).bond || 0) > -10 && !GK.chat.active) { p.path = WD.path(p.map, p.x, p.y, me.x + 1, me.y); if (p.path) { p.state = 'walk'; setTimeout(() => bubble(p, GK.pick(['Heyyy!', 'Oh! It\'s you!', 'Yo! What\'s up?']), 2.6), 1800); } }
    }
    // canon habits: Kagami's tower of burgers, Kuroko's vanilla shake
    for (const p of here) { if (p.state !== 'idle' || p.inTalk) continue; if (p.id === 'kagami' && p.map === 'burger' && Math.random() < 0.05) bubble(p, GK.pick(['*a tower of 20 cheeseburgers on his tray*', '*inhales burger #14*', 'Whaddya mean "too many"?']), 3); if (p.id === 'kuroko' && p.map === 'burger' && Math.random() < 0.05) bubble(p, '*sips a vanilla shake*', 2.6); }
    // no running in the halls — a teacher nearby will say so
    if (me.run && (me.map === '1F' || me.map === '2F') && /Corridor/.test(ST.spot || '') && (PP.hallT || 0) < S.t) { const tch = here.find((p) => p.kind === 'teacher' && Math.hypot(p.x - me.x, p.y - me.y) < 9); if (tch) { PP.hallT = S.t + 20; bubble(tch, GK.pick(['NO RUNNING IN THE HALLS!', 'Walk! WALK!', 'Oi, transfer student! Slow down!']), 2.6); GK.rep.add(-0.2, 'ran in the halls', 'rowdy'); } }
    // Riko's bento of doom (rarely, at lunch, if she likes you a bit)
    const riko = BY.riko; if (riko && riko.map === me.map && per === 'lunch' && !GK.chat.active && !S.done[S.day].bento && Math.random() < 0.06 && Math.hypot(riko.x - me.x, riko.y - me.y) < 6 && ((PP.st('riko') || {}).bond || 0) > 0) { S.done[S.day].bento = true; PP.converse([riko], { title: 'LUNCH', opener: [{ who: 'riko', say: 'Hey! I made lunch for the team. You first — try it! *holds out a suspicious bento*' }], quick: [{ label: '😬 Eat it', fn: (c) => { GK.fight.setHp(GK.fight.hp() - 30); c.say('riko', 'Well? WELL?! …why are you that colour?'); GK.chat.narrate('Your stomach declares war. (−30 HP)'); PP.bond('riko', 3); } }, { label: '🙅 Politely refuse', fn: (c) => { c.say('riko', '…you\'re saying my cooking is bad? Triple menu at practice.'); PP.bond('riko', -2); } }] }); }
  }
  // you sprint into someone: they react (the hot-tempered ones might want to settle it)
  PP.bumps = function (me) {
    if (!me.run) return;
    for (const p of LIST) {
      if (p.map !== me.map || p.dog || p.inTalk || Math.hypot(p.x - me.x, p.y - me.y) > 0.55 || p.bumpT > S.t) continue;
      p.bumpT = S.t + 4; p.recT = 1.2; GK.emit('sfx', 'bump'); GK.emit('shake', 2);
      p.flashT = 0.35; me.flashT = 0.25;
      { const a = Math.atan2(p.y - me.y, p.x - me.x), m0 = WD.get(p.map); for (let k = 0.6; k > 0.1; k -= 0.15) { const nx = p.x + Math.cos(a) * k, ny = p.y + Math.sin(a) * k; if (!WD.solidAt(m0, nx, ny)) { p.x = nx; p.y = ny; break; } } me.vx *= -0.3; me.vy *= -0.3; }
      const st = PP.st(p.id);
      p.bumped = { day: S.day, t: S.t, n: p.bumped && p.bumped.day === S.day && S.t - p.bumped.t < 60 ? p.bumped.n + 1 : 1 };
      if (st && st.met) PP.memory(p.id, `${S.name} came sprinting and slammed right into me${ST.spot ? ' at ' + ST.spot : ''}.`, 1);
      if (has(p, 'hotheaded') && Math.random() < 0.55) { bubble(p, GK.pick(['OI. You blind?!', 'You wanna die?!', 'HAH?!']), 2.4); setTimeout(() => PP.talkTo(p, [{ who: p.id, say: GK.pick(['You bumped into me. Say sorry. NOW.', 'Hah? You think you can just slam into me?', '*grabs your collar* Got a problem?']) }]), 700); }
      else bubble(p, GK.pick(p.tone === 'shy' || has(p, 'coward') ? ['Eek—!', 's-sorry…!'] : ['Hey! Watch it!', 'Ow!', 'Don\'t run in the halls!']), 2.2);
      if (st) PP.bond(p.id, -1.5);
      if (ST.atSchool(me.map) && me.map !== 'gym') PP.witness(`${S.name} was sprinting around and slammed into ${p.name}`, me.map, me.x, me.y, [p], 6);
    }
  };
  PP.nearest = (me) => LIST.filter((p) => p.map === me.map && !p.inTalk && Math.hypot(p.x - me.x, p.y - me.y) < 1.7).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] || null;
  PP.label = (p) => { const st = PP.st(p.id); return st && st.met ? `${nameShown(p) === '???' ? (p.kind === 'citizen' ? 'Someone (' + p.role + ')' : 'Someone from ' + (p.cls || 'school')) : p.name} · ${PP.tier(st.bond)}${st.label ? ' · ' + st.label : ''}` : p.dog ? 'A husky puppy' : p.kind === 'citizen' ? `Someone (${p.role})` : p.kind === 'clerk' ? (p.role || 'staff') : p.kind === 'star' ? 'Someone who looks really strong…' : p.kind === 'rival' ? `A player from ${(GK.TEAMS[p.school] || {}).name || 'another school'}` : `Someone from ${p.cls || 'school'}`; };

  // ================================================================ talking (the Mirehollow chat)
  // you only know a stranger's name once they've told you (classmates you know from roll call)
  const nameKnown = (p) => { const st = PP.st(p.id); if (!st || !st.met) return false; if (p.kind === 'student' && p.cls === ST.YOUR_CLASS && S.day > 1) return true; return st.named !== false; };
  PP.nameKnown = nameKnown;
  const nameKnownMe = (p) => { const st = PP.st(p.id) || {}; return !!st.knowsMe || ['seirin', 'staff', 'teacher'].includes(p.kind) || (p.kind === 'student' && (p.cls === ST.YOUR_CLASS || st.talks > 1)); };
  const nameShown = (p) => (nameKnown(p) ? p.name : '???');
  PP.learnName = (p) => { const st = p && ensure(p); if (!st || st.named !== false) return; st.named = true; GK.chat.setName && GK.chat.setName(p.id, p.name); };
  // in the gym the club wears its practice kit
  PP.lookNow = (p) => { if (p.map !== 'gym' || p.kind !== 'seirin') return p.look; if (!p.gymLook) { p.gymLook = Object.assign({}, p.look, { outfit: null, jersey: '#f4f2ec', trim: '#1a1a1e', shorts: '#f0eee8', num: '#c8202c', n: p.d.num }); delete p.gymLook.key; SP.lookKey(p.gymLook); } return p.gymLook; };
  PP.member = (p) => { const st = PP.st(p.id), L = PP.lookNow(p); let pi = L !== p.look ? GK.pinfoGame(p.id) : GK.pinfo(p.id); // in the gym, in the practice kit: the in-game portrait
    if (!pi.portrait && (p.kind === 'student' || p.kind === 'citizen' || p.kind === 'clerk') && !p.gang) { const g = GK.pinfo((p.kind === 'student' ? '_students_' : '_citizens_') + (p.gender === 'f' ? 'f' : 'm')); if (g.portrait) pi = g; } return { id: p.id, name: nameShown(p), look: L, outfit: L.outfit, portrait: pi.portrait, pScale: pi.pScale, pX: pi.pX, pY: pi.pY, sub: subOf(p), col: st && st.met ? PP.bondColor(st.bond) : '#7a8aa8' }; };
  const subOf = (p) => p.kind === 'rival' ? `${(GK.TEAMS[p.school] || {}).name || ''} · #${p.d.num} ${p.d.pos}` : p.kind === 'seirin' ? `Seirin · #${p.d.num} ${p.d.pos} · ${p.d.year === 1 ? '1st' : '2nd'} year` : p.kind === 'staff' ? 'Seirin · coach' : p.kind === 'star' ? `${(GK.TEAMS[p.school] || {}).name || ''}` : p.kind === 'student' ? `${p.cls} · ${p.club}` : p.kind === 'teacher' ? 'teacher' : p.role || '';
  const greet = (p, first, rep) => {
    if (p.dog) return '*wags its tail and stares at you with Kuroko\'s eyes*';
    if (has(p, 'mute')) return GK.pick(['*nods at you*', '*waves, smiling*', '*tilts his head*']);
    const cold = rep < -15 && GK.settings.story !== false;
    if (p.kind === 'seirin' || p.kind === 'staff' || p.kind === 'star') {
      const L = { kuroko: ['…Hello. I\'m Kuroko. I\'ve been here for a while.', 'Hello.'], kagami: ['Huh? You\'re the new guy? Can you even play?', 'Yo.'], hyuga: ['You\'re the transfer student? I\'m Hyūga, captain. Don\'t slack off.', 'Oh, it\'s you.'], izuki: ['Ah, the new first-year. Izuki. Welcome to Seirin — the "Sei-rin-forcements" have arrived.', 'Hey.'], koganei: ['Ohh! A new guy! I\'m Koganei! This is Mitobe — he says hi!', 'Yooo!'], tsuchida: ['Hi. Tsuchida. Nice to meet you.', 'Hey.'], furihata: ['Ah—! H-hi! Furihata! First year too!', 'H-hey!'], fukuda: ['Fukuda. You\'re on the team? …don\'t take my spot.', 'Yo.'], kawahara: ['Heyyy! Kawahara! First-year buddies!', 'Yo yo!'], kiyoshi: ['Oh? A new face. I\'m Kiyoshi. I started the club, you know. Hahaha.', 'Oh, hello again.'], riko: ['You\'re the transfer student! I\'m Aida Riko — the coach. Yes, me.', 'Oh, it\'s you!'], kise: ['Hm? Do I know you? Sorry, I don\'t sign autographs on Wednesdays~ just kidding!', 'Oh, hey hey!'], midorima: ['…Who are you. You\'re standing on my lucky side. Move.', '…It\'s you again, nanodayo.'], takao: ['Hahaha, you just walked up to Shin-chan? You\'ve got guts.', 'Yo!'], aomine: ['…Hah? What do you want.', 'Oh. You.'], momoi: ['Ehh? You\'re Seirin\'s new one, right? I know your data already~', 'Hiii!'], murasakibara: ['…who are you… you\'re in the way of the snacks…', '…mm.'], himuro: ['Hello. You play, don\'t you? I can tell.', 'Hello again.'], akashi: ['You\'re from Seirin. …Interesting.', 'We meet again.'], kasamatsu: ['Kaijō. Kasamatsu. …don\'t mind the idiot.', 'Hey.'] }[p.id];
      if (L) return first ? L[0] : L[1];
    }
    if (p.kind === 'clerk') return GK.pick(['Irasshaimase! Welcome!', 'Welcome! What can I get you?', 'Hi there — what can I do for you?']);
    const M = GK.minds, st = PP.st(p.id) || {};
    // you just ran into them: that's the first thing on their mind
    if (p.bumped && p.bumped.day === S.day && S.t - p.bumped.t < 90) return GK.pick(p.tone === 'shy' || has(p, 'coward') ? ['O-oh… you\'re the one who ran into me…', '…um. You bumped me earlier.'] : ['You\'re the one who just slammed into me!', 'Oh, NOW you stop running?', 'Hey — you nearly knocked me over back there.', '*rubs their shoulder* You again. Watch where you\'re going.']);
    const school = M.schoolSide(p), ab = M.abroad(p) || [0, 'indifferent'];
    if (!first) { const b = st.bond || 0; return b >= 30 ? GK.pick(['Hey! There you are.', 'Oh, it\'s you~', 'Yo! What\'s up?']) : b <= -15 ? GK.pick(['…what now?', 'You again.', '*sighs* Yes?']) : GK.pick(['Oh, hey.', 'Hm? Oh, you.', '…yeah?', 'What\'s up?', 'Oh, hi again.']); }
    if (school) {
      if (cold && ['delinquent', 'cold', 'sarcastic', 'gossip'].includes(p.tone)) return GK.pick(['Hah? The foreigner wants something?', '…the transfer student. What.', 'Do you even understand what I\'m saying?', 'Oh. You\'re the one everyone\'s talking about.']);
      return GK.pick(['Hm? Yes?', 'Oh— hi?', '…? Me?', 'Ah, the transfer student…', 'Can I help you?', p.tone === 'cheerful' ? 'Ooh, hi hi!' : 'Hello.']);
    }
    // the rest of Tokyo doesn't know who you are — just that you're obviously not from here (and most don't care)
    return GK.pick({ indifferent: ['Hm? Yes?', 'Can I help you?', 'Yes?', 'Hm?'], curious: ['Oh? …where are you from, if you don\'t mind me asking?', 'Ah— are you a tourist?', 'Yes? …oh, you speak Japanese?'], english: ['H-hello! Ah… nice to meet you?', 'Ha-ro! …do you, um, speak Japanese?', 'Ah— eto… May I help you?'], stiff: ['…Yes. How may I help you?', 'Excuse me— yes?'], wary: ['…yes?', '*eyes you* What is it?', '…do you need something?'], rude: ['*clicks tongue* What.', '…tch. Foreigners.', '*looks you up and down* What?'], fan: ['Whoa, are you from overseas?! That\'s so cool!', 'Eh?! Your Japanese is so good!'] }[ab[1]] || ['Yes?']);
  };
  // open a conversation with someone (and whoever they're hanging out with)
  PP.talkTo = function (p, opener) {
    if (!p || GK.chat.active) return;
    const me = ST.me;
    const group = [p].concat(LIST.filter((o) => o !== p && o.map === p.map && !o.dog && (o.chat || o.follow) && Math.hypot(o.x - p.x, o.y - p.y) < 2.8).slice(0, 3));
    if (p.dog && BY.kuroko && BY.kuroko.map === p.map && Math.hypot(BY.kuroko.x - p.x, BY.kuroko.y - p.y) < 4 && !group.includes(BY.kuroko)) group.push(BY.kuroko);
    const firsts = group.filter((g) => !(PP.st(g.id) || {}).met);
    const rep = GK.rep.score();
    group.forEach((g) => { const st = ensure(g); st.talks++; g.inTalk = true; g.face = Math.atan2(me.y - g.y, me.x - g.x); });
    const op = opener || [{ who: p.id, say: greet(p, firsts.includes(p), rep) }].concat(group.length > 1 && Math.random() < 0.5 ? [{ who: group[1].id, say: greet(group[1], firsts.includes(group[1]), rep) }] : []);
    PP.converse(group, { opener: op, firsts });
    group.forEach((g) => (ensure(g).met = true));
    if (firsts.length && ST.atSchool(me.map)) PP.witness(`${S.name} was talking with ${p.name}`, me.map, me.x, me.y, group, 6);
  };
  // the chat itself (also used by practice, the bento, the shout)
  PP.converse = function (group, o = {}) {
    if (o.meet) group.forEach((g) => (ensure(g).met = true));
    const pickWho = () => group.find((g) => g.id === GK.chat.to) || group[0];
    const t0 = group.map((g) => (g.talk || []).length);
    const atCourt = (WD.spotObj(ST.me.map, ST.me.x, ST.me.y) || {}).type === 'court' || ST.me.map === 'gym';
    const rikoStart = !o.quick && group.some((g) => g.id === 'riko') && ST.canStartPractice && ST.canStartPractice();
    const quick = o.quick || (rikoStart ? [{ label: '🏀 Start practice', cls: 'go', fn: (c) => { c.send('Coach, everyone\'s ready — can we start practice?'); setTimeout(() => { GK.chat.close(); ST.training(); }, 1800); } }] : []).concat([
      { label: '📱 Number', fn: (c) => askNumber(pickWho(), c) },
      { label: atCourt ? '🏀 1-on-1?' : '🚶 Come with me', fn: (c) => (atCourt ? c.send('Wanna play a 1-on-1?') : c.send('Come with me for a bit?')) },
      ...(group.some((g) => !['seirin', 'staff', 'dog'].includes(g.kind)) ? [{ label: '📣 Watch my game?', fn: (c) => c.send(`We've got a practice game ${PP.gameDayText()} at 10 in the Seirin gym — wanna come watch?`) }] : []),
      { label: 'Leave', cls: 'alt', fn: (c) => c.close() },
    ]);
    GK.chat.open({
      members: group.map(PP.member), title: o.title || ST.spot || '', where: `${ST.spot}, ${ST.clock(S.t)}`, listen: true, opener: o.opener, quick, freeze: o.freeze,
      placeholder: group.length > 1 ? 'Talk… (tap a portrait to pick one · *actions* in asterisks)' : 'Say something… *actions* in asterisks',
      onClose: () => {
        // what was said stays with them (so next time they can bring it up)
        group.forEach((g, i) => { const said = (g.talk || []).slice(t0[i] || 0).filter((l) => l.who === 'Player').map((l) => '"' + l.text.slice(0, 60) + '"'); if (said.length && !g.dog && PP.st(g.id)) PP.memory(g.id, `Talked with ${nameKnownMe(g) ? S.name : 'the foreign kid'} at ${ST.spot || 'somewhere'} — they said ${said.slice(-3).join(', ')}.`, 1); });
        group.forEach((g) => { g.inTalk = false; g.chat = false; if (g.despawnLater) PP.despawn(g); }); o.onClose && o.onClose(); ST.save();
      },
      onSend: async (text, to, ctl) => PP.turn(group, text, to, ctl),
    });
  };
  // hold Ⓐ: say (or do) something to everyone around you
  PP.shout = function () {
    if (GK.chat.active || GK.paused) return;
    const me = ST.me, near = LIST.filter((p) => p.map === me.map && !p.dog && Math.hypot(p.x - me.x, p.y - me.y) < 7).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 6);
    if (!near.length) { GK.emit('toast', 'Nobody around to hear you.', 1.8); return; }
    near.forEach((g) => { ensure(g); g.inTalk = true; });
    PP.converse(near, { title: 'EVERYONE AROUND', opener: [{ who: 'narrator', say: 'Everyone nearby can hear you. Say or *do* something.' }] });
  };
  async function askNumber(p, ctl) {
    if (!p || p.dog) return;
    const st = ensure(p);
    if (st.num) { GK.chat.narrate(`You already have ${p.given}'s number.`); return; }
    if (st.bond < (has(p, 'wary') ? 15 : p.kind === 'star' ? 20 : 3) || p.kind === 'clerk') { await ctl.say(p.id, has(p, 'mute') ? '*shakes his head*' : GK.pick(['…maybe once I actually know you.', 'Why would I give YOU my number?', 'Hmm, not yet~', 'No.'])); PP.bond(p.id, -0.5); return; }
    st.num = true; GK.phone.updateBadge();
    await ctl.say(p.id, has(p, 'mute') ? '*types his number into your phone*' : GK.pick(['Sure, here.', 'Okay! Text me sometime.', '…fine. Don\'t spam me.', 'Ooh, okay!']));
    GK.chat.narrate(`📱 ${p.name} is in your contacts now.`); PP.memory(p.id, `Swapped numbers with ${S.name}.`, 1);
  }
  // ---------------------------------------------------------------- one turn of a conversation
  const PLACES = ['Maji Burger', 'Konbini', 'Karaoke UTA', 'Ramen Hanabi', 'Game Center', 'Sports Kanda', 'Café Lemon', 'Riverside court', 'Park court', 'Shrine', 'Station plaza', 'Central park', 'Rooftop', 'Cafeteria', 'Court', 'Class 1-B', 'Nurse\'s office', 'Hospital', 'Behind the gym', 'home'];
  function persona(p) {
    const st = PP.st(p.id) || { bond: 0, mem: [], rel: {} }, d = p.d || {};
    const traits = GK.traitText(d), base = d.persona || (p.kind === 'student' ? `${p.family} ${p.given}, a ${p.gender === 'f' ? 'girl' : 'boy'} in class ${p.cls} (${p.club}); manner: ${p.tone}` : p.kind === 'citizen' ? `${p.family} ${p.given}, a ${p.role} in town; manner: ${p.tone}` : p.kind === 'clerk' ? `${p.name}, ${p.role}` : p.name);
    const tx = GK.phone && st.num ? GK.phone.thread(p.id).slice(-4).map((m) => `${m.from === 'me' ? 'player' : 'me'}: ${m.text.slice(0, 60)}`).join(' | ') : '';
    const M = GK.minds, mems = M.memLines(st, S, 8), card = M.card(p), ab = M.abroad(p), doing = M.doing(p), recent = M.recent(p, S);
    const relL = (o) => (REL[p.id] && REL[p.id][o.id] ? REL[p.id][o.id][1] : (GK.relOf && (GK.relOf(p.id, o.id) || {}).l) || '');
    const rels = group0().filter((o) => o !== p && (st.rel[o.id] != null || (GK.relOf && GK.relOf(p.id, o.id)))).map((o) => `${o.given}: ${st.rel[o.id] != null ? st.rel[o.id] : GK.relOf(p.id, o.id).v}${relL(o) ? ' (' + relL(o) + ')' : ''}`).join(', ');
    const looks = p.dog ? 'a husky puppy' : GK.llm.looks({ look: p.look, r: { height: p.look.h } });
    const knowsName = st.knowsMe || (p.kind !== 'citizen' && p.kind !== 'clerk' && st.met && st.talks > 1) || ['seirin', 'staff'].includes(p.kind);
    return `${base}. Looks: ${looks}.${card ? ' ' + card : ''} Today: ${M.today(p, S.day)}${doing ? ', ' + doing : ''}.${ab && !p.dog ? ' About foreigners: ' + ab[2] + '.' : ''}${traits ? ' TRAITS: ' + traits + '.' : ''}${st.named === false ? ' They have NOT told the player their name.' : ''}${knowsName ? '' : ' They don\'t know the player\'s name unless the player says it.'}${recent ? ' RECENT: ' + recent : ''}${tx ? ' Latest TEXTS with the player (over the phone): ' + tx + '.' : ''}${GK.hasTrait(d, 'analyst') ? ` (They can read the player's stats at a glance: shoot ${Math.round(S.radar.shoot)}, speed ${Math.round(S.radar.speed)}, defence ${Math.round(S.radar.defence)}, handle ${Math.round(S.radar.handle)}, physical ${Math.round(S.radar.physical)} out of 100.)` : ''}${GK.hasTrait(d, 'superstitious') ? ` Today's lucky item: ${['a frog figurine', 'a teddy bear', 'a red pen', 'a rubber duck', 'a cat-ear headband', 'a toy piano'][S.day % 6]}.` : ''} Mood: ${st.mood}. Toward the player: bond ${Math.round(st.bond)} (${PP.tier(st.bond)})${st.label ? ', relationship: ' + st.label : ''}${st.met ? '' : ' — FIRST MEETING, they don\'t know the player'}.${rels ? ' Feelings about others here: ' + rels + '.' : ''}${mems ? ' Memories (use them naturally — callbacks, inside jokes, grudges; never list them): ' + mems : ''}${needsToGo(p)}`;
  }
  let CUR = [];
  const group0 = () => CUR;
  function needsToGo(p) { const now = PP.plan(p), at = p.planKey; return now && keyOf(now) !== at && !now.hidden ? ` (Needs to go to ${now.spot || 'somewhere'} soon.)` : now.hidden && p.map ? ' (Needs to head home soon.)' : ''; }
  const RULES = () => [
    'REAL PEOPLE: every person is their own person — use THEIR card (personality, speech, humour, what they\'re into, their life, how today is going) so two strangers never sound alike. No generic NPC filler ("Hello, how can I help you?"). Real people are distracted, joke, complain, ask things back, change the subject, mention their own day, sometimes don\'t want to talk. Be a little unpredictable.',
    'NAMES: strangers never announce their name unprompted ("Yes? I\'m Ueda Yuma." is wrong). They give it only when asked or when introductions naturally happen — then add their id to "introduce". People use family names (+ -san/-kun) unless close. Someone only knows the player\'s name after the player said it (then add them to "learned_name").',
    'FOREIGNER: the player is visibly a foreigner. People at Seirin know about the gaijin transfer student (rumours, reputation). Everyone else in Tokyo does NOT know who the player is — to them it\'s just a foreigner, and most honestly don\'t care; follow each card\'s "About foreigners".',
    'HOW TO WRITE: write ONLY the characters (and rare narration), never the player\'s words or actions. Lines are short and chat-like (1–2 sentences); *actions* go in asterisks. In a group, NOT everyone speaks — usually the one addressed plus at most one other with a real reason. Characters with the Silent trait write ONLY *actions*. A dog only barks/acts.',
    'Each character stays in character (their own card only). Feelings follow the bond numbers; trust is earned slowly; rudeness, cruelty and violence cost far more than kindness gains. Violence is real: victims react with pain/fear/fury; tough ones fight back.',
    'Nobody walks off in the very first exchange unless they are offended, scared or truly busy; students in class can whisper and talk (they may get shushed). Asked to come along during class, they say "after class" (follow:"after") or skip class if that is who they are (follow:"start").',
    'GAMES: Seirin plays a practice game every Sunday at 10:00. Someone can agree to come and WATCH the player\'s next game — put their id in "watch" (only if they really agree; busy or uninterested people say no).',
    'Practice: in the gym before practice starts, Riko can start it right now if asked ("practice": true); otherwise people chat, stretch and shoot around until she calls it.',
    'Delinquents (yankii) talk rough, test people, extort the weak and respect guts; they back down from someone who stands firm or is clearly stronger, and they fight when insulted. Bystanders can call a teacher/the police ("police": true); anyone can run off ("flee"). Someone can agree to skip class ("skip") or to meet the player later somewhere ("meet").',
    'People have their own lives: they leave when they need to be somewhere ("leave"), nearby people can walk over ("join", only ids listed as NEARBY). They can agree to come along ("follow"), drag the player somewhere ("drag"), challenge or accept a basketball game ("play"), give their number ("number"), start a fight ("fight").',
  ].join('\n');
  const KEYS = ', "watch": ["id"], "introduce": ["id"], "learned_name": ["id"], "bond": {"id": -10..10}, "mood": {"id": "1-2 words"}, "memory": {"id": "first-person note worth remembering"}, "label": {"id": "friends|rivals|crush|partners|…"}, "relations": [{"a": "id", "b": "id", "delta": -8..8}], "leave": ["id"], "join": ["id"], "follow": {"id": "start|stop|after"}, "drag": {"by": "id", "to": "place"}, "fight": {"with": "id"}, "play": {"with": ["id"], "kind": "1v1|2v2|3v3"}, "number": ["id"], "rep": -3..3, "witness": "one sentence an onlooker would gossip about, or empty", "give_player": [{"from": "id", "item": ""}], "money": 0, "hurt_player": 0, "practice": false, "flee": ["id"], "police": false, "skip": ["id"], "meet": {"id": "", "place": "", "at": "HH:MM"}, "resolve": "one short sentence when the situation in front of them is settled, else empty"';
  PP.turn = async function (group, text, to, ctl) {
    const c = ctl.c, F = GK.fight, pn = GK.llm.playerName(), me = ST.me;
    CUR = group;
    const target = group.find((g) => g.id === to) || group[0];
    group.forEach((g) => { g.talk = g.talk || []; if (text) g.talk.push({ who: 'Player', text }); });
    let combat = null;
    if (text && F.isAttack(text) && !F.inFight(c)) startFight(group, [target], c, 'player');
    if (F.inFight(c)) combat = F.playerMove(c, text, to);
    const near = LIST.filter((p) => p.map === me.map && !group.includes(p) && !p.dog && Math.hypot(p.x - me.x, p.y - me.y) < 9).slice(0, 5);
    // gossips nearby overhear
    if (text) near.filter((p) => has(p, 'gossip')).forEach((p) => PP.memory(p.id, `Overheard ${S.name} saying to ${target.given}: "${text.slice(0, 80)}"`, 1));
    if (GK.llm.on('aiStudents')) {
      const known = S.rumors.filter((r) => group.some((g) => r.known.includes(g.id))).slice(-4).map((r) => r.text);
      const r = await GK.llm.group({
        members: group.map((g) => ({ id: g.id, name: nameShown(g) === '???' ? `${g.name} (the player doesn't know their name yet)` : g.name, persona: persona(g) })),
        scope: group.some(GK.minds.schoolSide) ? 'school' : 'town',
        setting: `${ST.when()} at ${ST.spot}${GK.events ? GK.events.weatherText() : ''}. ${group.some(GK.minds.schoolSide) ? `The player is ${pn}, a foreign transfer student (first year, class ${ST.YOUR_CLASS}) on Seirin High's basketball club. ${GK.rep.describe()}` : `The player (${pn}) is a teenager who is obviously a foreigner, in ${ST.atSchool && ST.atSchool(ST.me.map) ? 'a Seirin uniform' : 'everyday clothes'}. These people are NOT from the player's school: they have never heard of them and know nothing about their reputation or school rumours, except what is in their own card.`}${GK.events ? GK.events.ctxFor(group) : ''}${known.length ? ' Rumors these people know: ' + known.join('; ') + '.' : ''}${near.length ? ' NEARBY (could join): ' + near.map((p) => `${p.id} = ${nameShown(p) === '???' ? 'someone (' + subOf(p) + ')' : p.name}`).join(', ') + '.' : ''}${combat ? '\nCOMBAT (this turn): ' + combat : F.inFight(c) ? '\nA FIGHT is going on right now.' : ''}`,
        context: RULES(), history: c.lines.slice(-14).map((l) => ({ who: l.who === 'player' ? pn : l.who === 'narrator' ? 'Narrator' : (BY[l.who] || {}).name || l.who, text: l.text })), text, to,
        maxWords: 34, extra: `Places for "drag": ${PLACES.join(', ')}. Use "play" only when someone actually agrees to a game right now.`, keys: KEYS, maxTokens: 700,
      });
      if (r) { const after = applyResult(group, r.data || {}, c, ctl); r.lines.forEach((l) => { const g = BY[l.who]; if (g) { g.talk = g.talk || []; g.talk.push({ who: g.given, text: l.say }); } }); return { lines: r.lines, after }; }
    }
    return offline(group, target, text, c, ctl);
  };
  function applyResult(group, d, c, ctl) {
    const ids = group.map((g) => g.id), F = GK.fight, me = ST.me;
    const inG = (id) => ids.includes(id);
    for (const id in d.bond || {}) if (inG(id)) PP.bond(id, Number(d.bond[id]) || 0);
    (Array.isArray(d.introduce) ? d.introduce : []).forEach((id) => { if (inG(id)) PP.learnName(BY[id]); });
    (Array.isArray(d.watch) ? d.watch : []).forEach((id) => { if (inG(id) && !['seirin', 'staff'].includes(BY[id].kind)) { ensure(BY[id]).watch = PP.gameDay(); GK.chat.narrate(`📣 ${nameShown(BY[id]) === '???' ? 'They' : BY[id].given}'ll come watch your game (${PP.gameDayText()}).`); PP.memory(id, `Promised ${S.name} I'd come watch their game ${PP.gameDayText()}.`, 2); } });
    (Array.isArray(d.learned_name) ? d.learned_name : []).forEach((id) => { if (inG(id)) ensure(BY[id]).knowsMe = true; });
    for (const id in d.mood || {}) if (inG(id)) ensure(BY[id]).mood = String(d.mood[id]).slice(0, 24);
    for (const id in d.memory || {}) if (inG(id)) PP.memory(id, d.memory[id], 2);
    for (const id in d.label || {}) if (inG(id) && d.label[id]) ensure(BY[id]).label = String(d.label[id]).slice(0, 30);
    (Array.isArray(d.relations) ? d.relations : []).slice(0, 4).forEach((r) => { if (r && BY[r.a] && BY[r.b]) PP.rel(r.a, r.b, Number(r.delta) || 0); });
    if (d.rep) GK.rep.add(GK.clamp(+d.rep || 0, -3, 3), d.rep > 0 ? 'people liked how you handled yourself' : 'people didn\'t like that', d.rep > 0 ? 'decent' : 'rude');
    if (d.witness) PP.witness(String(d.witness).slice(0, 160), me.map, me.x, me.y, group, 8);
    (Array.isArray(d.number) ? d.number : []).forEach((id) => { if (inG(id)) { const st = ensure(BY[id]); if (!st.num) { st.num = true; GK.chat.narrate(`📱 ${BY[id].name} gave you their number.`); } } });
    (Array.isArray(d.give_player) ? d.give_player : []).slice(0, 2).forEach((g) => { if (g && g.item) { S.inv.push(String(g.item).slice(0, 40)); GK.chat.narrate(`🎁 You got: ${g.item}`); } });
    if (d.money) { const n = GK.clamp(Math.round(+d.money || 0), -5000, 5000); S.money = Math.max(0, S.money + n); if (n) GK.chat.narrate(`💴 ${n > 0 ? '+' : ''}¥${n}`); }
    if (d.hurt_player) { GK.fight.setHp(GK.fight.hp() - GK.clamp(+d.hurt_player || 0, 0, 30)); GK.emit('shake', 4); }
    for (const id in d.follow || {}) if (inG(id)) { const p = BY[id], v = d.follow[id]; if (v === 'start' && !p.follow) startFollow(p, p.sit && /class/.test(ST.period(S.t, ST.wd(S.day)))); else if (v === 'after') { p.followAfter = true; GK.chat.narrate(`${p.given} will come with you after this period.`); } else if (v === 'stop' && p.follow) stopFollow(p); }
    (Array.isArray(d.join) ? d.join : []).slice(0, 2).forEach((id) => { const p = BY[id]; if (p && !inG(id) && p.map === me.map && !p.dog) { group.push(p); ensure(p); p.inTalk = true; ctl.addMember(PP.member(p), 'walks over'); } });
    (Array.isArray(d.leave) ? d.leave : []).forEach((id) => { if (inG(id) && c.members.length > 1) setTimeout(() => { const p = BY[id]; if (p) { p.inTalk = false; if (p.follow) stopFollow(p); } ctl.removeMember(id, 'walks off'); const i = group.indexOf(BY[id]); if (i >= 0) group.splice(i, 1); }, 1200); else if (inG(id)) ctl.closeSoon(900); });
    const fightWith = d.fight && BY[d.fight.with];
    if (fightWith && inG(fightWith.id) && !F.inFight(c)) startFight(group, [fightWith], c, 'npc');
    if (d.drag && BY[d.drag.by] && inG(d.drag.by)) setTimeout(() => dragTo(BY[d.drag.by], String(d.drag.to || '')), 1400);
    if (d.practice && group.some((g) => g.id === 'riko') && ST.canStartPractice && ST.canStartPractice()) setTimeout(() => { GK.chat.close(); ST.training(); }, 1800);
    (Array.isArray(d.flee) ? d.flee : []).forEach((id) => { const p = BY[id]; if (p && inG(id)) setTimeout(() => { if (c.members.length > 1) { ctl.removeMember(id, 'runs off'); const i = group.indexOf(p); if (i >= 0) group.splice(i, 1); } p.inTalk = false; PP.runAway(p); if (!group.length) ctl.closeSoon(500); }, 900); });
    if (d.police) setTimeout(() => { GK.chat.narrate(ST.atSchool(me.map) ? '📣 "WHAT is going on here?!" — a teacher comes running.' : '🚓 A whistle — two officers from the koban come running.'); GK.events && GK.events.police(group); }, 1000);
    (Array.isArray(d.skip) ? d.skip : []).forEach((id) => { const p = BY[id]; if (p && inG(id)) { p.skipDay = S.day; PP.memory(id, `Skipped class with ${S.name}.`, 1); } });
    if (d.meet && BY[d.meet.id] && inG(d.meet.id) && d.meet.place) { const m = /(\d{1,2}):(\d{2})/.exec(d.meet.at || ''); const tt = m ? +m[1] * 60 + +m[2] : S.t + 60; if (tt > S.t) { BY[d.meet.id].meet = { day: S.day, t: tt, place: String(d.meet.place) }; GK.chat.narrate(`📅 ${BY[d.meet.id].given}: ${d.meet.place}, ${ST.clock(tt)}`); } }
    if (d.resolve && GK.events) GK.events.resolve(group, String(d.resolve).slice(0, 160));
    if (d.play && Array.isArray(d.play.with) && d.play.with.length) { const who = d.play.with.map((id) => BY[id]).filter((p) => p && inG(p.id) && !p.dog); if (who.length) setTimeout(() => { GK.chat.close(); PP.pickup(who, d.play.kind || '1v1'); }, 1600); }
    return () => { if (F.inFight(c)) F.afterTurn(c); };
  }
  function offline(group, target, text, c, ctl) {
    const F = GK.fight, low = (text || '').toLowerCase();
    let say = null;
    if (F.inFight(c)) say = has(target, 'mute') ? '*shoves you back*' : GK.pick(['Gah—!', 'You\'ll pay for that!', 'Stop it!', '*staggers*', 'Is that all?']);
    else if (!text) say = Math.random() < 0.5 ? null : has(target, 'mute') ? '*looks at you*' : GK.pick(['…', 'So…', 'Anyway.', 'Did you need something?']);
    else if (/shut up|stupid|idiot|ugly|loser|die|hate|fuck|bitch/.test(low)) { PP.bond(target.id, -4); GK.rep.add(-1, 'mouthed off at ' + target.given, 'rude'); say = has(target, 'hotheaded') ? 'Say that again. I dare you.' : has(target, 'mute') ? '*frowns and turns away*' : GK.pick(['…wow. Okay.', 'Rude.', 'Excuse me?!']); if (has(target, 'hotheaded') && Math.random() < 0.4) { startFight(group, [target], c, 'npc'); say = 'That\'s it.'; } }
    else if ((/(watch|see|come to|cheer).{0,30}(game|match)/.test(low) || /(game|match).{0,70}(come|watch|cheer)/.test(low)) && !target.dog && !['seirin', 'staff'].includes(target.kind)) {
      const st = ensure(target), yes = st.bond >= 4 || has(target, 'kind') || has(target, 'extrovert') || ['cheerful', 'sporty', 'gossip', 'airhead', 'dramatic'].includes(target.tone) || target.baller || (st.bond > -5 && Math.random() < 0.35);
      if (yes) { st.watch = PP.gameDay(); say = has(target, 'mute') ? '*nods and gives a thumbs up*' : GK.pick([`A game? Sure, I'll come ${PP.gameDayText()}!`, 'Hmm… okay, I\'ll come cheer. You better win.', 'Ooh, I\'ve never watched a basketball game live. I\'m in!', 'Fine, fine. I\'ll be there.']); GK.chat.narrate(`📣 ${target.given} will come watch your game (${PP.gameDayText()}).`); PP.memory(target.id, `Promised ${S.name} I'd come watch their game ${PP.gameDayText()}.`, 2); }
      else say = has(target, 'mute') ? '*shakes his head*' : GK.pick(['Sorry, I\'m busy on Sunday.', 'Basketball? Nah, not really my thing.', 'Maybe next time.', 'I… don\'t really know you that well.']);
    } else if (/(1.?on.?1|one.?on.?one|play|game|ball|shoot around|pickup)/.test(low) && !target.dog) {
      const st = ensure(target), yes = target.kind !== 'clerk' && (has(target, 'competitive') || has(target, 'rival') || st.bond > 5 || target.kind === 'seirin') && st.bond > -20;
      say = yes ? (has(target, 'mute') ? '*grins and picks up a ball*' : GK.pick(['Heh. You\'re on.', 'Alright, let\'s see what you got.', 'Sure, one game.'])) : (has(target, 'mute') ? '*shakes his head*' : GK.pick(['Not now.', 'Maybe another time.', 'I\'m busy.']));
      if (yes) setTimeout(() => { GK.chat.close(); PP.pickup([target], '1v1'); }, 1500);
    } else if (/come with|follow me|let'?s go|hang out|walk with|come along|tag along|with me/.test(low) && !target.dog) {
      const st = ensure(target), per = ST.period(S.t, ST.wd(S.day)), inClass = (per === 'class' || per === 'class2') && target.sit;
      const willing = st.bond >= 3 || has(target, 'extrovert') || ['cheerful', 'airhead', 'sporty', 'delinquent', 'dramatic'].includes(target.tone) || target.kind === 'seirin' || target.kind === 'staff';
      const skipper = target.tone === 'delinquent' || has(target, 'lazy') || has(target, 'late') || has(target, 'prankster');
      if (!willing) say = has(target, 'mute') ? '*shakes his head*' : GK.pick(['Hmm, not right now.', 'I have stuff to do.', '…I don\'t really know you.']);
      else if (inClass && !skipper) { say = has(target, 'mute') ? '*points at the clock, then at you* (after class)' : GK.pick(['Shh— after class, okay? Wait for me.', 'We\'re in class! At the break, I\'ll come.', 'After the bell. Promise.']); target.followAfter = true; }
      else { say = inClass ? GK.pick(['Heh, skipping? …I\'m in.', 'Finally, an excuse to get out of here.']) : has(target, 'mute') ? '*nods and follows*' : GK.pick(['Sure, where to?', 'Okay, I\'ve got time.', 'Lead the way.']); startFollow(target, inClass); }
    } else if (/thank|cool|nice|cute|awesome|great|sorry|please|good game|gg/.test(low)) { PP.bond(target.id, 1.5); say = has(target, 'mute') ? '*smiles*' : has(target, 'tsundere') ? 'I-it\'s not like I care what you think.' : GK.pick(['Heh, thanks.', 'Really? …thanks.', 'Hahaha, you\'re alright.']); }
    else if (/name/.test(low)) { say = target.dog ? 'Wan!' : has(target, 'mute') ? '*writes his name on your hand*' : GK.pick([`${target.family}. ${target.family} ${target.given}.`, `Oh— ${target.family}. Nice to meet you.`, `…${target.family}. Why?`, `It's ${target.family}!`]); if (!target.dog) PP.learnName(target); if (/my name|i'?m |call me/.test(low)) ensure(target).knowsMe = true; }
    else if (/stop following|go home|leave me/.test(low) && target.follow) { stopFollow(target); say = 'Okay, see you.'; }
    else if (GK.minds.card(target) && Math.random() < 0.45) say = GK.minds.smalltalk(target, S);
    else say = target.dog ? GK.pick(['Wan!', '*wags*', 'Wan wan!']) : has(target, 'mute') ? GK.pick(['*nods*', '*shrugs*', '*smiles warmly*']) : has(target, 'puns') && Math.random() < 0.4 ? GK.pick(PUNS) : GK.pick({ hothead: ['Hah?', 'Whatever.', 'You talk a lot.'], quiet: ['…I see.', 'Mm.'], captain: ['Got it.', 'Okay.', 'Focus.'], rookie: ['Haha, yeah!', 'Really?!'], giant: ['Hahaha, is that so?', 'Hmm, I wonder.'], cold: ['…', 'Sure.'] }[target.d.lines] || ['Hahaha, really?', 'Huh, I see.', 'Mm, yeah.', 'Is that so?']);
    if (text && !/shut up|stupid|idiot/.test(low)) PP.bond(target.id, 0.3);
    return { lines: say ? [{ who: target.id, say }] : [], after: () => { if (F.inFight(c)) F.afterTurn(c); } };
  }
  function startFollow(p, skipping) {
    if (p.follow) return; p.follow = true; p.followAfter = false; p.sit = false; p.state = 'walk';
    S.companions = Array.from(new Set((S.companions || []).concat(p.id)));
    GK.emit('toast', `🚶 ${p.name} is coming with you`, 2.5);
    PP.memory(p.id, skipping ? `Skipped class to go somewhere with ${S.name}.` : `Went along with ${S.name} for a while.`, 1);
    if (skipping) PP.witness(`${p.name} skipped class with ${S.name}`, p.map, p.x, p.y, [p], 7);
  }
  PP.startFollow = startFollow;
  PP.runAway = function (p) {
    if (!p || !p.map) return; const me = ST.me, m = WD.get(p.map), a = Math.atan2(p.y - me.y, p.x - me.x);
    let q = null; for (let i = 0; i < 8 && !q; i++) { const aa = a + GK.rand(-0.7, 0.7), d = GK.rand(14, 24), x = p.x + Math.cos(aa) * d, y = p.y + Math.sin(aa) * d; if (x > 1 && y > 1 && x < m.W - 1 && y < m.H - 1 && !WD.solidAt(m, x, y)) q = { x, y }; }
    if (!q) return;
    p.evGoal = { map: p.map, x: q.x, y: q.y, spot: 'fled' + Math.random().toFixed(3) }; p.evUntil = S.day * 1440 + S.t + 20; p.runT = 6; p.runV = 5.4; p.planKey = null; p.follow = false; p.state = 'walk'; p.path = null;
  };
  function stopFollow(p) { p.follow = false; S.companions = (S.companions || []).filter((x) => x !== p.id); p.planKey = null; GK.emit('toast', `${p.name} heads off on their own`, 2.2); }
  // dragged somewhere: you both end up there
  function dragTo(p, place) {
    GK.chat.close();
    const dest = place === 'home' ? { map: 'home', x: 9.5, y: 4.5 } : (() => { const f = WD.find(place); if (!f) return null; const q = WD.freePoint(f.map, f.s.x0, f.s.y0, f.s.x1, f.s.y1); return { map: f.map, x: q.x, y: q.y }; })();
    if (!dest) return;
    GK.emit('toast', `${p.name} drags you along…`, 2.5);
    S.t += 15;
    ST.travel(dest.map, dest.x, dest.y);
    setTimeout(() => { p.map = dest.map; p.x = dest.x + 0.9; p.y = dest.y + 0.3; p.follow = true; S.companions = Array.from(new Set((S.companions || []).concat(p.id))); }, 500);
  }
  // fights (Mirehollow's turn-based system inside the chat)
  const power = (p) => GK.clamp((p.d.r ? (p.d.r.strength - 40) / 15 : 1.6) + (has(p, 'tough') ? 1 : 0) - (has(p, 'coward') ? 1 : 0) + (p.tone === 'delinquent' ? 1 : 0), 1, 5);
  function startFight(group, foes, c, starter) {
    const F = GK.fight, me = ST.me;
    // protective friends jump in on their side; cowards don't stay
    const all = foes.concat(group.filter((g) => !foes.includes(g) && has(g, 'protective') && foes.some((f) => ((PP.st(g.id) || {}).rel || {})[f.id] > 20)));
    group.filter((g) => has(g, 'coward') && !all.includes(g)).forEach((g) => setTimeout(() => GK.chat.ctl.removeMember(g.id, 'runs away'), 800));
    F.begin(c, all.map((g) => ({ id: g.id, name: g.name, power: power(g) })), {
      starter,
      onEnd: (how) => {
        const names = all.map((g) => g.given).join(' and ');
        all.forEach((g) => { PP.bond(g.id, how === 'win' ? -10 : -5); PP.memory(g.id, `${how === 'win' ? 'Got beaten up by' : how === 'lose' ? 'Beat up' : 'Fought'} ${S.name}${starter === 'player' ? ' — they started it' : ''}.`, 3); });
        PP.witness(how === 'win' ? `${S.name} beat up ${names} at ${ST.spot}` : how === 'lose' ? `${names} beat up ${S.name} at ${ST.spot}` : how === 'fled' ? `${S.name} ran from a fight with ${names}` : `${S.name} got into a fight with ${names}`, me.map, me.x, me.y, all, 10);
        if (starter === 'player') GK.rep.add(-3, 'started a fight', 'violent'); else if (how === 'win') GK.rep.add(1, 'stood up for yourself', 'tough');
        if (how === 'lose') knockedOut(names);
      },
    });
  }
  function knockedOut(names) {
    setTimeout(() => {
      GK.chat.close(); GK.rep.add(-2, 'got beaten up', 'weak');
      ST.fade(() => {
        const school = ST.atSchool(ST.me.map), f = WD.find(school ? 'Nurse\'s office' : 'Hospital'), q = WD.freePoint(f.map, f.s.x0, f.s.y0, f.s.x1, f.s.y1);
        ST.me.map = f.map; ST.me.x = q.x; ST.me.y = q.y; PP.onMap(f.map); S.t += 60; GK.fight.setHp(55);
        GK.emit('toast', `Knocked out by ${names}. You wake up in the ${school ? 'nurse\'s office' : 'hospital'} — an hour later.`, 4);
      });
    }, 1500);
  }

  // ================================================================ basketball with the people of the story
  // a 1-on-1 (or 2v2 / 3v3) right where you are: the gym court, a street court, anywhere really
  PP.pickup = function (who, kind) {
    const n = GK.clamp(parseInt(kind, 10) || 1, 1, 3), me = ST.me;
    const others = LIST.filter((p) => p.map === me.map && !who.includes(p) && !p.dog && p.kind !== 'clerk' && Math.hypot(p.x - me.x, p.y - me.y) < 10);
    const theirs = who.slice(0, n), mine = [];
    while (theirs.length < n && others.length) theirs.push(others.shift());
    while (mine.length < n - 1 && others.length) mine.push(others.shift());
    const street = me.map !== 'gym';
    ST.playMatch({ n: Math.min(n, theirs.length, mine.length + 1), mine: mine.map((p) => p.id), theirs: theirs.map((p) => p.id), court: street ? 'street' : 'seirin', minutes: 2, homeDef: street ? { id: 'street', name: 'You', jp: '自分', short: 'YOU', jersey: '#f4f4f4', trim: '#2a2a30', shorts: '#2a2a30', num: '#2a2a30', paint: 'rgba(232,184,48,0.35)' } : GK.TEAMS.seirin, awayDef: street ? { id: 'street2', name: theirs[0].name, jp: '相手', short: theirs[0].given.slice(0, 3).toUpperCase(), jersey: '#2a2a30', trim: '#e8b830', shorts: '#1a1a1e', num: '#e8b830', paint: 'rgba(42,42,48,0.4)' } : GK.TEAMS.seirinB, kind: 'pickup' });
  };
  PP.courtMenu = function (sp) {
    const me = ST.me, cand = LIST.filter((p) => p.map === me.map && !p.dog && p.kind !== 'clerk' && Math.hypot(p.x - me.x, p.y - me.y) < 12 && (p.kind === 'seirin' || p.kind === 'star' || p.kind === 'rival' || p.baller || p.role === 'street baller' || p.club === 'basketball' || has(p, 'competitive')));
    if (!cand.length) { GK.emit('toast', 'You shoot around alone for a while. (+30 min)', 2.4); S.t += 30; return; }
    PP.talkTo(cand.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]);
  };
  // a roster entry for the match engine from anyone in the story
  PP.rosterEntry = function (id) {
    const p = BY[id]; if (!p) return null;
    if (p.d && p.d.r) return JSON.parse(JSON.stringify(p.d));
    const r = GK.seeded(id.length * 31 + id.charCodeAt(id.length - 1)), base = p.role === 'street baller' ? 64 : p.club === 'basketball' ? 60 : p.baller ? 50 : p.role === 'delinquent' || p.tone === 'delinquent' ? 48 : 42;
    const v = () => GK.clamp(Math.round(base + (r() - 0.5) * 20), 25, 85);
    return GK.mkPlayer(id, p.name, p.name, 3 + Math.floor(r() * 20), 'SF', { three: v(), mid: v(), finish: v(), dunk: 20, ft: v(), pass: v(), handle: v(), speed: v(), accel: v(), stamina: v(), strength: v(), jump: v(), perD: v(), intD: v(), steal: v(), block: v() - 10, rebound: v(), iq: v(), height: p.look.h || 172 }, 'bot', { skin: p.look.skin, hair: p.look.hair, hairStyle: p.look.hairStyle, eye: p.look.eye, glasses: p.look.glasses, fem: p.look.fem, traits: (p.d.traits || []).slice(), playstyle: 'offBall', persona: persona(p) });
  };
  // laps around the gym (the team's punishment run when you're very late)
  const LAP = [[3.5, 8], [36.5, 8], [36.5, 24.5], [8.5, 24.5], [8.5, 20.5], [3.5, 20.5]];
  PP.laps = function (on) {
    const team = PP.team().filter((p) => p.map === 'gym' && !p.follow);
    team.forEach((p, i) => { if (on) { p.laps = { seg: i % LAP.length, k: (i * 0.37) % 1 }; p.state = 'idle'; p.path = null; p.sit = false; } else if (p.laps) { p.laps = null; p.planKey = null; } });
  };
  function lapStep(p, dt) {
    const L = p.laps, a = LAP[L.seg], b = LAP[(L.seg + 1) % LAP.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.k += dt * 4.2 / len; if (L.k >= 1) { L.k -= 1; L.seg = (L.seg + 1) % LAP.length; }
    const a2 = LAP[L.seg], b2 = LAP[(L.seg + 1) % LAP.length];
    p.x = a2[0] + (b2[0] - a2[0]) * L.k; p.y = a2[1] + (b2[1] - a2[1]) * L.k; p.face = Math.atan2(b2[1] - a2[1], b2[0] - a2[0]); p.speed = 4.2; p.anim += dt * 4;
    if (Math.random() < 0.004) bubble(p, GK.pick(['Hah… hah…', 'Lap… forty…', 'Kagami, slow down…', '*wheeze*', 'Why us…']), 2);
  }
  PP.atPractice = function () { for (const p of PP.team().concat(BY.riko ? [BY.riko] : [])) { const g = PP.plan(p); if (!g.hidden && g.map === 'gym') { place(p, g); p.planKey = keyOf(g); } } };
  // ---- spectators: the next game day, who comes to watch, and what they take home
  PP.gameDay = () => { const wd = ST.wd(S.day); let d = S.day + ((6 - wd + 7) % 7); if (d === S.day && ((S.done[S.day] || {}).game || S.t > 12 * 60)) d += 7; return d; };
  PP.gameDayText = () => { const d = PP.gameDay() - S.day; return d === 0 ? 'today' : d === 1 ? 'tomorrow (Sunday)' : 'on Sunday'; };
  PP.fansFor = function (o) {
    const playing = new Set([].concat(o.mine || [], o.theirs || [])), out = [], add = (p) => { if (p && !playing.has(p.id) && !p.dog && !out.includes(p) && p.kind !== 'clerk') out.push(p); };
    if (o.kind === 'game') {
      for (const id in S.ppl) { const st = S.ppl[id]; if (st.watch === S.day && BY[id] && st.bond > -20 && Math.random() < 0.88) add(BY[id]); else if (st.watch === S.day && BY[id]) { PP.memory(id, `Couldn't make it to ${S.name}'s game in the end.`, 1); st.watchMiss = S.day; } }
      const away = o.court === 'away', pool = LIST.filter((p) => p.kind === 'student' && !p.gang && (p.baller || p.tone === 'sporty' || p.tone === 'gossip' || has(p, 'competitive')));
      for (let i = 0, n = away ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 4); i < n && pool.length; i++) add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    } else {
      LIST.filter((p) => p.map === ST.me.map && !p.inTalk && Math.hypot(p.x - ST.me.x, p.y - ST.me.y) < 11).slice(0, 6).forEach(add);
    }
    S.pendingMatch = Object.assign(S.pendingMatch || {}, { fans: out.map((p) => p.id) });
    return out.map((p) => ({ id: 'fan_' + p.id, pid: p.id, name: p.name, look: PP.lookNow(p) }));
  };
  PP.afterGame = function (m, pm, win) {
    const u = m.user && m.user.st, ids = (pm.mine || []).concat(pm.theirs || []);
    if ((pm.fans || []).length) {
      const T = m.teams, score = `${T[0].score}-${T[1].score}`, what = pm.kind === 'game' ? `Seirin's practice game vs ${pm.oppName}` : 'a pickup game';
      const line = `${what}: ${win ? 'won' : 'lost'} ${score}${u ? `; the foreign kid (${S.name}) had ${u.pts} pts${u.ast >= 3 ? ', ' + u.ast + ' assists' : ''}` : ''}`;
      for (const id of pm.fans) { const p = BY[id]; if (!p) continue; p.watched = line; const st = PP.st(id); if (!st || !st.met) continue; const invited = st.watch === S.day; PP.memory(id, `Watched ${line}.${invited ? ' (They invited me.)' : ''}`, 2); if (invited) PP.bond(id, (win ? 2 : 1) + (u && u.pts >= 10 ? 1 : 0)); st.watch = null; }
      S.rumors.push({ text: `${win ? 'Seirin won' : 'Seirin lost'} ${what.replace("Seirin's ", '')} ${score}${u && u.pts >= 8 ? ` — the gaijin transfer student scored ${u.pts}` : ''}`, day: S.day, heat: 1 + pm.fans.length * 0.25, known: pm.fans.slice() });
      if (S.rumors.length > 50) S.rumors.shift();
    }
    for (const p of m.players.concat(m.teams[0].bench, m.teams[1].bench)) {
      if (p.user || !BY[p.id.replace(/_2$/, '')]) continue;
      const id = p.id.replace(/_2$/, ''), mate = p.team === m.teams[0];
      PP.bond(id, mate ? (win ? 2 : 0.5) + (u ? u.ast * 0.4 : 0) : (win ? -0.5 : 1));
      PP.memory(id, pm.kind === 'training' ? `Scrimmage at practice: ${mate ? 'played with' : 'played against'} ${S.name} — ${m.teams[0].score}-${m.teams[1].score}${u && u.pts >= 8 ? `, they scored ${u.pts}` : ''}.` : pm.kind === 'game' ? `Practice game vs ${pm.oppName}: ${win ? 'won' : 'lost'} ${m.teams[0].score}-${m.teams[1].score}; ${S.name} had ${u ? u.pts : 0} pts.` : `Played ${pm.n}-on-${pm.n} ${mate ? 'with' : 'against'} ${S.name} — ${win === mate ? 'won' : 'lost'} ${m.teams[0].score}-${m.teams[1].score}.`, 2);
    }
    if ((m.memo || []).some((x) => x.c === 'ANK' && x.a === 'you')) PP.witness(`${S.name} broke someone's ankles at ${pm.kind === 'training' ? 'practice' : 'a game'}`, ST.me.map, ST.me.x, ST.me.y, [], 30);
    if ((m.memo || []).some((x) => x.c === 'ZON' && x.a === 'you')) PP.witness(`${S.name}'s eyes went strange mid-game — like they were in "the Zone"`, ST.me.map, ST.me.x, ST.me.y, [], 30);
    if (pm.kind === 'game') GK.rep.add(win ? 2 : -0.5, win ? `Seirin beat ${pm.oppName}` : `Seirin lost to ${pm.oppName}`, 'basketball');
  };
  PP.closingWords = function (m) {
    const riko = BY.riko, win = m && m.teams && m.teams[0].score > m.teams[1].score;
    if (riko && riko.map === ST.me.map) bubble(riko, GK.pick(win ? ['Good! That\'s what I want to see!', 'Not bad! Cool down, then go home!'] : ['Sloppy! We\'ll fix that tomorrow.', 'Again tomorrow. Rest up!']), 4);
    const k = BY.kagami; if (k && k.map === ST.me.map) setTimeout(() => bubble(k, GK.pick(['Oi. Again. Tomorrow.', 'Hah… not bad.', 'I\'m starving…']), 3), 1500);
  };
  PP.missedPractice = function (game) {
    PP.bond('riko', game ? -6 : -4); PP.team().forEach((p) => PP.bond(p.id, has(p, 'punctual') ? -2 : -0.8));
    PP.memory('riko', `${S.name} skipped ${game ? 'the practice game' : 'practice'} on day ${S.day}.`, 2);
    GK.rep.add(-1, `skipped ${game ? 'the practice game' : 'practice'}`, 'unreliable');
    if ((PP.st('riko') || {}).num) GK.phone.receive('riko', game ? 'Where WERE you?! We had a game today!!' : 'You skipped practice. Tomorrow: triple menu. Don\'t even think about skipping again.');
    else GK.emit('toast', game ? '😠 You missed the practice game. Riko is furious.' : '😠 You skipped practice. Riko won\'t forget it.', 3.5);
  };
  PP.karaoke = function () {
    const me = ST.me, comp = LIST.filter((p) => p.follow || (p.map === me.map && Math.hypot(p.x - me.x, p.y - me.y) < 4 && !p.dog && p.kind !== 'clerk'));
    S.t += 60;
    if (!comp.length) { GK.emit('toast', '🎤 You sing alone for an hour. Strangely freeing.', 3); return; }
    comp.forEach((p) => { PP.bond(p.id, 2.5); PP.memory(p.id, `Went to karaoke with ${S.name}.`, 2); bubble(p, has(p, 'mute') ? '*sings without a sound, passionately*' : GK.pick(['♪ Lalala~ ♪', '♪ DON\'T STOP ME NOW ♪', 'Your turn! Sing!', '*off-key screaming*']), 4); });
    GK.emit('toast', `🎤 An hour of karaoke with ${comp.map((p) => p.given).join(', ')}`, 3);
  };

  // ================================================================ days, saving, the journal, the phone
  PP.newDay = function () {
    S.rumors = S.rumors.filter((r) => r.day >= S.day - 7);
    if (S.day >= 22 && !S.flags.kiyoshiBack) { S.flags.kiyoshiBack = true; S.rumors.push({ text: 'Kiyoshi is back from the hospital — the club\'s founder!', day: S.day, heat: 3, known: PP.team().map((p) => p.id) }); }
    for (const id in S.ppl) { const st = S.ppl[id]; if (st.bond > 25) st.bond -= 0.2; if (st.bond < -25) st.bond += 0.4; st.mood = 'fine'; }
    for (const p of LIST) if (p.follow) { p.follow = false; } S.companions = [];
    PP.spotCache = {}; PP.relocateAll(); ST.lastPer = null;
  };
  PP.saveAll = function () { /* the social state lives in S.ppl already; nothing else to write */ };
  PP.journal = function () {
    GK.paused = true;
    const met = Object.keys(S.ppl).filter((id) => S.ppl[id].met && BY[id]).map((id) => BY[id]).sort((a, b) => S.ppl[b.id].bond - S.ppl[a.id].bond);
    const img = (p) => { const pr = GK.chat.portrait(PP.member(p)); return `<img class="${pr.art ? 'art' : 'pixel'}" src="${pr.src}">`; };
    const card = GK.hud.modal(`<h2>📖 Journal</h2><p class="muted small">Everyone you've met. Reputation <b>${Math.round(GK.rep.score())}</b> (${esc(GK.rep.tier(GK.rep.score()))}) · ¥${S.money}</p><div class="jlist">${met.map((p) => { const st = S.ppl[p.id]; return `<button class="jrow" data-id="${p.id}">${p.dog ? '<span class="dogi">🐕</span>' : img(p)}<span><b>${esc(p.name)}</b>${st.num ? ' 📱' : ''}${p.follow ? ' 🚶' : ''}<small><i style="color:${PP.bondColor(st.bond)}">●</i> ${PP.tier(st.bond)}${st.label ? ' · ' + esc(st.label) : ''} · ${esc(subOf(p))}</small></span></button>`; }).join('') || '<p class="muted">Nobody yet — go talk to people!</p>'}</div><div class="row end"><button class="btn ghost" id="jLog">📜 Chat log</button><button class="btn" data-back id="jOk">Close</button></div>`, 'wide');
    card.querySelectorAll('.jrow').forEach((b) => (b.onclick = () => PP.profile(BY[b.dataset.id])));
    card.querySelector('#jLog').onclick = () => GK.chat.openLog(true);
    card.querySelector('#jOk').onclick = () => { GK.hud.close(); GK.paused = false; };
  };
  PP.profile = function (p) {
    const st = PP.st(p.id), d = p.d || {};
    const rels = Object.entries(st.rel || {}).filter(([k]) => BY[k] && S.ppl[k] && S.ppl[k].met).map(([k, v]) => `${esc(BY[k].given)} <i style="color:${PP.bondColor(v)}">${v > 0 ? '+' : ''}${Math.round(v)}</i>`).join(' · ');
    GK.info.open({ id: p.id, name: p.name, sub: subOf(p), look: p.dog ? { dog: true } : p.look, outfit: p.look.outfit, triggers: d.triggers, traits: GK.traitsOf(d), playstyle: d.playstyle, sp: d.sp, noBall: !d.r, radar: d.r ? GK.radarOf(d.r) : null,
      bio: `${d.bio ? `<p>${esc(d.bio)}</p>` : ''}<p class="small"><b>You</b> <i style="color:${PP.bondColor(st.bond)}">●</i> ${PP.tier(st.bond)} (${Math.round(st.bond)})${st.label ? ' · ' + esc(st.label) : ''} · mood ${esc(st.mood)}${st.num ? ' · 📱' : ''}</p>${rels ? `<p class="small"><b>Feelings</b> ${rels}</p>` : ''}`,
      extra: `<h3>Memories</h3><div class="log">${st.mem.slice(-12).reverse().map((m) => `<div><i>Day ${m.day} ${ST.clock(m.t)}</i> ${esc(m.text)}</div>`).join('') || '<p class="muted">Nothing yet.</p>'}</div>`,
      back: () => { PP.journal(); } });
  };
  // the phone: in the story your contacts are only the people who gave you their number
  // texting stays with them (they know it was over the phone)
  PP.textMemory = function (id, mine, theirs, mem) { if (!BY[id]) return; PP.memory(id, `Texted with ${S.name} (over the phone): they wrote "${String(mine).slice(0, 70)}"${theirs ? `, I replied "${String(theirs).slice(0, 60)}"` : ''}.`, 1); if (mem) PP.memory(id, '(texting) ' + mem, 2); };
  PP.contacts = () => Object.keys(S.ppl).filter((id) => S.ppl[id].num && BY[id]).map((id) => { const p = BY[id]; return Object.assign(PP.member(p), { persona: persona(p) + ` They are texting with the player (${ST.when()}).` }); });
})(window.GK);
