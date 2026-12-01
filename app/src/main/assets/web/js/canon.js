// Gakusei — the CANON: every official Kuroko no Basuke character that plays (or coaches, or yells from the bench) beyond
// the Seirin club and the Generation of Miracles: the rest of Kaijō, Shūtoku, Tōō, Yōsen and Rakuzan, Kirisaki Daiichi,
// Seihō, Shinkyō, Meikō, Fukuda Sōgō, Teikō's old captain, Jabberwock, the coaches, Alex and Kagetora. Plus the teams
// they make (and the Teikō / Vorpal Swords dream teams). The character list (title → 📚) shows everyone; anything about
// anyone can be edited there (look, traits, a description the AI reads, a portrait), like Mirehollow's journal.
'use strict';
(function (GK) {
  const P = GK.mkPlayer;
  const C = (id, school, name, jp, num, pos, r, preset, x) => Object.assign(P(id, name, jp, num, pos, r, preset, x), { school, canon: true });
  // ---------------------------------------------------------------- the new teams
  Object.assign(GK.TEAMS, {
    kirisaki: { id: 'kirisaki', name: 'Kirisaki Daiichi', jp: '霧崎第一高校', short: 'KIR', jersey: '#2a2a32', trim: '#c8c8d0', shorts: '#24242c', num: '#e8e8ee', paint: 'rgba(42,42,50,0.55)' },
    seiho: { id: 'seiho', name: 'Seihō High', jp: '正邦高校', short: 'SEH', jersey: '#f4f4f4', trim: '#1a3a7a', shorts: '#eeeeee', num: '#1a3a7a', paint: 'rgba(26,58,122,0.45)' },
    shinkyo: { id: 'shinkyo', name: 'Shinkyō Academy', jp: '新協学園', short: 'SHK', jersey: '#e8b830', trim: '#1a1a1a', shorts: '#d8a828', num: '#1a1a1a', paint: 'rgba(232,184,48,0.5)' },
    teiko: { id: 'teiko', name: 'Teikō (middle school)', jp: '帝光中学校', short: 'TEI', jersey: '#f4f4f4', trim: '#4a7ab8', shorts: '#f0f0f0', num: '#4a7ab8', paint: 'rgba(74,122,184,0.45)' },
    jabberwock: { id: 'jabberwock', name: 'Jabberwock', jp: 'ジャバウォック', short: 'JAB', jersey: '#1a1a1e', trim: '#c8202c', shorts: '#141418', num: '#c8202c', paint: 'rgba(26,26,30,0.6)' },
    vorpal: { id: 'vorpal', name: 'Vorpal Swords', jp: 'ヴォーパルソーズ', short: 'VOR', jersey: '#1a2a5a', trim: '#e8c860', shorts: '#16244e', num: '#e8c860', paint: 'rgba(26,42,90,0.55)' },
  });
  // their second kits (the rest get one made from their colours — see GK.altKit)
  GK.TEAMS.seirin.alt = { jersey: '#1a1a1e', trim: '#c8202c', shorts: '#18181c', num: '#f4f2ec' };
  GK.TEAMS.rakuzan.alt = { jersey: '#1f5a36', trim: '#f4f4f4', shorts: '#1a4e2e', num: '#f4f4f4' };
  GK.TEAMS.teiko.alt = { jersey: '#2a4a7a', trim: '#f4f4f4', shorts: '#244270', num: '#f4f4f4' };
  GK.TEAMS.seiho.alt = { jersey: '#1a3a7a', trim: '#f4f4f4', shorts: '#16326a', num: '#f4f4f4' };
  GK.CANON = [
    // ---- Kaijō
    C('moriyama', 'kaijo', 'Yoshitaka Moriyama', '森山 由孝', 5, 'SG', { three: 82, mid: 74, finish: 62, pass: 62, handle: 66, speed: 72, strength: 60, perD: 62, height: 181 }, 'coldPro', { skin: '#f0c8a0', hair: '#151215', hairStyle: 'neat', eye: '#2a1c14', triggers: [], traits: ['flirt', 'airhead'], playstyle: 'catchShoot', lines: 'cold', persona: 'Kaijō third-year shooting guard with a bizarre but deadly shooting form. Hopelessly girl-crazy — "it\'s FATE" every time he sees a cute girl; dramatic poet.', bio: 'Weird shooting form, falls in love daily.' }),
    C('kobori', 'kaijo', 'Kōji Kobori', '小堀 浩志', 8, 'C', { finish: 70, strength: 74, rebound: 72, intD: 72, block: 62, height: 188, three: 30 }, 'gentleGiant', { skin: '#e8b48a', hair: '#2a1e18', hairStyle: 'short', eye: '#2a1c14', triggers: [], traits: ['kind', 'teamfirst'], playstyle: 'pnrBig', lines: 'quiet', persona: 'Kaijō\'s calm third-year center and the voice of reason; patient, supportive, quietly reliable.', bio: 'Kaijō\'s calm, dependable big.' }),
    C('hayakawa', 'kaijo', 'Mitsuhiro Hayakawa', '早川 充洋', 6, 'PF', { rebound: 86, strength: 74, jump: 76, stamina: 88, intD: 66, height: 186, three: 30 }, 'workhorse', { skin: '#e8b48a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['competitive', 'hotheaded'], playstyle: 'hustler', lines: 'hothead', persona: 'Kaijō\'s second-year rebound king. Talks so fast and loud nobody understands him (he drops his r\'s), counts his rebounds out loud, all heart.', bio: 'Rebound machine. Nobody understands a word he says.' }),
    C('nakamura', 'kaijo', 'Shinya Nakamura', '中村 真也', 9, 'SG', { three: 70, pass: 60, perD: 64, height: 176 }, 'workhorse', { skin: '#f0c8a0', hair: '#2a1e18', hairStyle: 'neat', eye: '#2a1c14', glasses: true, triggers: [], traits: ['polite', 'teamfirst'], playstyle: 'corner', lines: 'quiet', persona: 'Kaijō second-year guard, serious and polite, the glasses on the bench.' }),
    // ---- Shūtoku
    C('otsubo', 'shutoku', 'Taisuke Ōtsubo', '大坪 泰介', 4, 'C', { finish: 80, strength: 86, rebound: 82, intD: 82, block: 72, height: 198, three: 20, speed: 56 }, 'gentleGiant', { skin: '#e8b48a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['leader', 'kind', 'teamfirst'], playstyle: 'wall', lines: 'captain', persona: 'Shūtoku\'s captain and center, a towering, calm, fair leader; the steady rock under the old-school powerhouse.', bio: 'Shūtoku\'s captain. A wall.' }),
    C('miyaji', 'shutoku', 'Kiyoshi Miyaji', '宮地 清志', 8, 'SF', { mid: 76, finish: 80, dunk: 70, speed: 76, jump: 78, strength: 70, height: 191 }, 'hothead', { skin: '#f4d2b2', hair: '#e8c860', hairStyle: 'short', eye: '#5a3a22', triggers: ['ace'], traits: ['hotheaded', 'tough', 'teamfirst'], playstyle: 'slasher', lines: 'hothead', persona: 'Shūtoku third-year forward with a sweet face and a violent mouth: threatens to throw pineapples at people or run them over with a truck (Kimura\'s family truck). Secret idol otaku (Mii-chan fan). Worked his way into the starting lineup.', bio: '"I\'ll run you over with a truck." Idol otaku.' }),
    C('kimura', 'shutoku', 'Shinsuke Kimura', '木村 信介', 7, 'PF', { finish: 70, strength: 74, rebound: 74, intD: 70, height: 187, three: 34 }, 'workhorse', { skin: '#e8b48a', hair: '#2a1e18', hairStyle: 'neat', eye: '#2a1c14', triggers: [], traits: ['kind', 'polite'], playstyle: 'energy', lines: 'quiet', persona: 'Shūtoku third-year power forward; his family runs a fruit shop (the pineapples, the truck). Gentle and steady.' }),
    // ---- Tōō
    C('imayoshi', 'too', 'Shōichi Imayoshi', '今吉 翔一', 4, 'PG', { three: 76, pass: 84, handle: 80, speed: 76, perD: 80, steal: 80, iq: 94, height: 180 }, 'floorGeneral', { skin: '#f0c8a0', hair: '#151215', hairStyle: 'neat', eye: '#2a1c14', glasses: true, triggers: ['playmaker'], traits: ['analyst', 'deadpan', 'leader', 'prankster'], playstyle: 'general', lines: 'captain', persona: 'Tōō\'s captain and point guard. Kansai dialect, eyes always smiling, terrifyingly good at reading people and finding their weak point. Calls himself the worst kind of person, cheerfully.', bio: 'Smiling Kansai mind-reader. Tōō\'s captain.' }),
    C('wakamatsu', 'too', 'Kōsuke Wakamatsu', '若松 孝輔', 7, 'C', { finish: 76, strength: 86, rebound: 82, intD: 80, block: 72, height: 193, three: 24 }, 'hothead', { skin: '#e8b48a', hair: '#e8c860', hairStyle: 'short', eye: '#2a1c14', triggers: ['defender'], traits: ['hotheaded', 'competitive', 'teamfirst'], playstyle: 'wall', lines: 'hothead', persona: 'Tōō\'s hot-blooded center; always yelling at Aomine for skipping practice, desperately wants a team that plays TOGETHER. Becomes captain after Imayoshi.', bio: 'Yells at Aomine. A lot.' }),
    C('sakurai', 'too', 'Ryō Sakurai', '桜井 良', 6, 'SG', { three: 90, mid: 80, ft: 86, pass: 60, speed: 74, perD: 58, strength: 50, height: 175 }, 'nervousRookie', { skin: '#f4d2b2', hair: '#8a5a30', hairStyle: 'fluffy', eye: '#5a3a22', triggers: ['ace'], traits: ['coward', 'polite', 'kind'], playstyle: 'catchShoot', lines: 'rookie', persona: 'Tōō\'s first-year shooting guard: apologises for EVERYTHING ("I\'m sorry! I\'m sorry for being alive!"), then fires a quick-release three. Makes amazing bento (Aomine steals them).', bio: '"I\'m sorry!" — swish.' }),
    C('susa', 'too', 'Yoshinori Susa', '諏佐 佳典', 9, 'SF', { mid: 72, perD: 72, strength: 66, height: 190 }, 'coldPro', { skin: '#f0c8a0', hair: '#2a1e18', hairStyle: 'short', eye: '#2a1c14', triggers: [], traits: ['deadpan', 'teamfirst'], playstyle: 'stay', lines: 'quiet', persona: 'Tōō\'s quiet third-year forward; reliable, never panics, says almost nothing.' }),
    // ---- Yōsen
    C('okamura', 'yosen', 'Kenichi Okamura', '岡村 建一', 4, 'C', { finish: 76, strength: 92, rebound: 84, intD: 86, block: 80, height: 200, three: 18, speed: 52 }, 'gentleGiant', { skin: '#d0966a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['kind', 'leader', 'oblivious'], playstyle: 'wall', lines: 'captain', persona: 'Yōsen\'s captain and center, built like a gorilla (everyone says so); kind, hopelessly unpopular with girls, gets teased by Fukui and Liu.', bio: 'Yōsen\'s gorilla-shaped captain. Kind. Single.' }),
    C('fukui', 'yosen', 'Kensuke Fukui', '福井 健介', 5, 'PG', { pass: 80, handle: 76, three: 70, speed: 76, steal: 74, iq: 80, height: 178 }, 'floorGeneral', { skin: '#f0c8a0', hair: '#e8c860', hairStyle: 'short', eye: '#2a1c14', triggers: ['playmaker'], traits: ['deadpan', 'prankster'], playstyle: 'tempo', lines: 'captain', persona: 'Yōsen third-year point guard with a sharp tongue; roasts his teammates (mostly Okamura) calmly.' }),
    C('liu', 'yosen', 'Wei Liu', '劉 偉', 8, 'C', { finish: 76, strength: 82, rebound: 80, intD: 82, block: 82, height: 199, three: 22 }, 'coldPro', { skin: '#f0c8a0', hair: '#151215', hairStyle: 'short', eye: '#2a1c14', triggers: ['defender'], traits: ['deadpan', 'polite'], playstyle: 'anchor', lines: 'quiet', persona: 'Yōsen\'s Chinese exchange student and center; deadpan, speaks blunt broken Japanese that roasts people by accident.' }),
    // ---- Rakuzan (the Uncrowned Kings)
    C('mibuchi', 'rakuzan', 'Reo Mibuchi', '実渕 玲央', 6, 'SG', { three: 94, mid: 90, finish: 70, ft: 90, pass: 70, handle: 78, speed: 76, perD: 76, height: 188 }, 'coldPro', { skin: '#f4d2b2', hair: '#151215', hairStyle: 'long', eye: '#5a3a6a', triggers: ['ace'], traits: ['polite', 'proud', 'model'], playstyle: 'deep', lines: 'cold', persona: 'Rakuzan\'s shooting guard, one of the Uncrowned Kings ("Night Sky"). Elegant, feminine speech, three different shots (Heaven, Earth, Void). Refined and quietly vicious.', bio: 'Uncrowned King. Heaven, Earth and Void shots.' }),
    C('hayama', 'rakuzan', 'Kotarō Hayama', '葉山 小太郎', 7, 'SF', { handle: 94, speed: 90, accel: 92, finish: 82, mid: 74, steal: 76, height: 180 }, 'scorer', { skin: '#f0c8a0', hair: '#e8c860', hairStyle: 'spiky', eye: '#e8a030', triggers: ['ace'], traits: ['extrovert', 'competitive'], playstyle: 'wild', lines: 'hothead', persona: 'Rakuzan\'s small forward, Uncrowned King ("Thunder Beast"). Hyper, cheerful, fanged grin; his Lightning Dribble gets faster with each finger he uses.', bio: 'Lightning Dribble. Five fingers = trouble.' }),
    C('nebuya', 'rakuzan', 'Eikichi Nebuya', '根武谷 永吉', 8, 'C', { finish: 82, strength: 99, rebound: 90, intD: 84, block: 74, height: 190, three: 10, speed: 58 }, 'hothead', { skin: '#b87a52', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['glutton', 'proud', 'tough'], playstyle: 'wall', lines: 'hothead', persona: 'Rakuzan\'s center, Uncrowned King ("Hammer"). A wall of muscle obsessed with muscle and gyudon; flexes constantly, loud, simple, strong.', bio: 'All muscle. Lives on gyudon.' }),
    C('mayuzumi', 'rakuzan', 'Chihiro Mayuzumi', '黛 千尋', 5, 'SF', { pass: 86, handle: 70, three: 70, steal: 70, iq: 82, height: 182, strength: 56 }, 'coldPro', { skin: '#f4d2b2', hair: '#c8c8c8', hairStyle: 'shaggy', eye: '#8a8a8a', triggers: ['playmaker'], traits: ['ghost', 'introvert', 'deadpan'], playstyle: 'phantom', lines: 'quiet', persona: 'Rakuzan\'s "new phantom sixth man", a third-year Akashi recruited to replace Kuroko. Grey hair, light-novel reader, cynical, wants to be left alone on the roof.', bio: 'The new phantom. Reads light novels on the roof.' }),
    // ---- Kirisaki Daiichi (the Bad Boy's team)
    C('hanamiya', 'kirisaki', 'Makoto Hanamiya', '花宮 真', 4, 'PG', { pass: 86, handle: 82, three: 72, steal: 88, iq: 96, perD: 78, height: 179 }, 'hothead', { skin: '#f4d2b2', hair: '#151215', hairStyle: 'neat', eye: '#3a2a4a', triggers: ['playmaker'], traits: ['analyst', 'proud', 'selfish', 'prankster'], playstyle: 'general', lines: 'cold', brain: { aggression: 0.95, temper: 0.4 }, persona: 'Kirisaki Daiichi\'s captain/coach, the "Bad Boy" — an Uncrowned King genius who plans "spider web" steals and dirty plays that injure opponents (he broke Kiyoshi\'s knee). Smirking, contemptuous, loves seeing hope crushed.', bio: 'The Bad Boy. Plans injuries like plays.' }),
    C('hara', 'kirisaki', 'Kazuya Hara', '原 一哉', 6, 'SF', { mid: 66, steal: 76, perD: 70, height: 176 }, 'hothead', { skin: '#f0c8a0', hair: '#8a5a30', hairStyle: 'shaggy', eye: '#2a1c14', triggers: [], traits: ['prankster', 'selfish'], playstyle: 'lock', lines: 'cold', brain: { aggression: 0.85 }, persona: 'Kirisaki Daiichi forward, bangs over his eyes, always blowing bubblegum; cheerful about dirty plays.' }),
    C('furuhashi', 'kirisaki', 'Kōjirō Furuhashi', '古橋 康次郎', 8, 'SF', { perD: 76, steal: 72, strength: 70, height: 184 }, 'coldPro', { skin: '#f4d2b2', hair: '#151215', hairStyle: 'short', eye: '#3a3a3a', triggers: [], traits: ['deadpan', 'selfish'], playstyle: 'lock', lines: 'quiet', brain: { aggression: 0.85 }, persona: 'Kirisaki Daiichi forward with dead-fish eyes and no expression; elbows people coldly.' }),
    C('seto', 'kirisaki', 'Kentarō Seto', '瀬戸 健太郎', 5, 'C', { intD: 78, strength: 78, rebound: 78, iq: 92, height: 188, three: 30 }, 'lazyTalent', { skin: '#e8b48a', hair: '#151215', hairStyle: 'up', eye: '#2a1c14', triggers: ['defender'], traits: ['sleepy', 'lazy', 'analyst'], playstyle: 'stay', lines: 'cold', persona: 'Kirisaki Daiichi center with an IQ of 160; sleeps on the bench until he\'s needed, then calculates everything.' }),
    C('yamazaki', 'kirisaki', 'Hiroshi Yamazaki', '山崎 弘', 7, 'PF', { strength: 78, rebound: 74, intD: 70, height: 183 }, 'hothead', { skin: '#f0c8a0', hair: '#e86a2a', hairStyle: 'spiky', eye: '#2a1c14', triggers: [], traits: ['hotheaded', 'selfish'], playstyle: 'energy', lines: 'hothead', brain: { aggression: 0.9 }, persona: 'Kirisaki Daiichi power forward, orange hair, short fuse, does Hanamiya\'s dirty work.' }),
    // ---- Seihō (the ancient martial-art footwork)
    C('iwamura', 'seiho', 'Tsutomu Iwamura', '岩村 努', 4, 'C', { finish: 74, strength: 84, rebound: 80, intD: 80, height: 192, three: 20 }, 'gentleGiant', { skin: '#d0966a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['leader', 'tough'], playstyle: 'wall', lines: 'captain', persona: 'Seihō\'s stern captain and center; old-fashioned, disciplined, plays with the school\'s ancient martial-art footwork.' }),
    C('kasuga', 'seiho', 'Ryūhei Kasuga', '春日 隆平', 5, 'PG', { pass: 80, handle: 76, speed: 74, steal: 74, height: 181 }, 'lazyTalent', { skin: '#f0c8a0', hair: '#2a1e18', hairStyle: 'shaggy', eye: '#2a1c14', triggers: [], traits: ['sleepy', 'deadpan'], playstyle: 'tempo', lines: 'cold', persona: 'Seihō\'s laid-back point guard; sleepy-eyed and relaxed, surprisingly sharp.' }),
    C('tsugawa', 'seiho', 'Tomoki Tsugawa', '津川 智紀', 6, 'SF', { perD: 86, steal: 78, speed: 78, height: 183 }, 'hothead', { skin: '#f4d2b2', hair: '#151215', hairStyle: 'spiky', eye: '#2a1c14', triggers: ['defender'], traits: ['extrovert', 'competitive', 'prankster'], playstyle: 'lock', lines: 'hothead', persona: 'Seihō first-year man-marker with a creepy grin; latches onto his target (Kuroko!) and won\'t shut up.' }),
    // ---- Shinkyō
    C('papa', 'shinkyo', 'Papa Mbaye Siki', 'パパ・ンバイ・シキ', 9, 'C', { finish: 84, dunk: 86, strength: 86, rebound: 86, block: 88, intD: 84, height: 200, three: 10, speed: 58, handle: 34 }, 'gentleGiant', { skin: '#6a4028', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['kind', 'oblivious'], playstyle: 'anchor', lines: 'quiet', persona: 'Shinkyō\'s exchange student from Senegal; enormous reach, friendly and simple, speaks slow Japanese; blocks everything.' }),
    // ---- Meikō / Fukuda Sōgō / Teikō
    C('ogiwara', 'meiko', 'Shigehiro Ogiwara', '荻原 シゲヒロ', 4, 'SF', { mid: 74, finish: 74, speed: 76, handle: 72, height: 182 }, 'workhorse', { skin: '#f0c8a0', hair: '#8a5a30', hairStyle: 'short', eye: '#5a3a22', triggers: [], traits: ['kind', 'extrovert', 'teamfirst'], playstyle: 'slasher', lines: 'rookie', persona: 'Kuroko\'s childhood friend from elementary school (Meikō). Cheerful, warm; quit basketball after Teikō crushed his team by 111 points — and came back.', bio: 'Kuroko\'s childhood friend. The 111-11 game.' }),
    C('haizaki', 'fukuda', 'Shōgo Haizaki', '灰崎 祥吾', 6, 'SF', { mid: 82, finish: 86, handle: 86, speed: 84, steal: 88, strength: 76, height: 188 }, 'hothead', { skin: '#e8b48a', hair: '#8a8a8a', hairStyle: 'slick', eye: '#3a3a3a', triggers: ['ace'], traits: ['hotheaded', 'selfish', 'proud', 'flirt'], playstyle: 'copycat', lines: 'hothead', brain: { aggression: 0.9, temper: 0.9 }, persona: 'Former Teikō regular kicked out by Akashi; Fukuda Sōgō\'s ace. Cornrows, delinquent, steals other players\' moves ("Robbery") and their girlfriends. Violent, smug, hates Kise.', bio: 'Steals moves. And girlfriends. Hates Kise.' }),
    C('nijimura', 'teiko', 'Shūzō Nijimura', '虹村 修造', 4, 'PF', { mid: 80, finish: 82, handle: 78, strength: 80, perD: 82, rebound: 78, iq: 84, height: 179 }, 'floorGeneral', { skin: '#f0c8a0', hair: '#151215', hairStyle: 'short', eye: '#2a1c14', triggers: ['playmaker'], traits: ['leader', 'tough', 'hotheaded'], playstyle: 'stay', lines: 'captain', persona: 'Teikō\'s captain before Akashi; the only one who could keep the Generation of Miracles (and Haizaki) in line, with his fists if needed. Moved to America for his father\'s treatment.', bio: 'The captain the Miracles feared.' }),
    // ---- Jabberwock (Extra Game)
    C('nash', 'jabberwock', 'Nash Gold Jr.', 'ナッシュ・ゴールド・Jr.', 7, 'PG', { pass: 96, handle: 96, three: 84, mid: 86, speed: 86, perD: 86, steal: 84, iq: 96, strength: 74, height: 192 }, 'scorer', { skin: '#f4d2b2', hair: '#e8c860', hairStyle: 'slick', eye: '#5a8ad8', triggers: ['emperor', 'playmaker'], traits: ['proud', 'selfish', 'leader'], playstyle: 'general', lines: 'cold', brain: { aggression: 0.85 }, persona: 'Jabberwock\'s leader, an American streetball "Magician" with the "Belial Eye". Blond, tattooed, contemptuous of Japanese basketball ("monkeys"). Brilliant and cruel.', bio: 'The Magician. Calls Japanese players monkeys.' }),
    C('silver', 'jabberwock', 'Jason Silver', 'ジェイソン・シルバー', 0, 'C', { finish: 94, dunk: 99, strength: 99, jump: 99, speed: 88, accel: 86, rebound: 92, block: 92, intD: 86, three: 30, height: 210 }, 'lazyTalent', { skin: '#5a3a28', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['ace'], traits: ['lazy', 'proud', 'flirt'], playstyle: 'runner', lines: 'cold', brain: { aggression: 0.9 }, persona: 'Jabberwock\'s monster center, "the god of physical talent": never practises, picks up girls, dunks over anyone. Arrogant and lazy until someone matches him.', bio: 'God-tier physique. Never practises.' }),
    C('allen', 'jabberwock', 'Allen', 'アレン', 4, 'SF', { finish: 82, speed: 82, strength: 80, perD: 74, height: 195 }, 'hothead', { skin: '#e8b48a', hair: '#2a1e18', hairStyle: 'spiky', eye: '#2a1c14', triggers: [], traits: ['proud', 'selfish'], playstyle: 'slasher', lines: 'cold', persona: 'Jabberwock forward; loud, cocky, follows Nash.' }),
    C('nick', 'jabberwock', 'Nick', 'ニック', 11, 'SG', { three: 84, mid: 80, handle: 80, height: 190 }, 'scorer', { skin: '#8a5a3a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: [], traits: ['proud', 'selfish'], playstyle: 'catchShoot', lines: 'cold', persona: 'Jabberwock guard; trash-talking shooter.' }),
    C('zack', 'jabberwock', 'Zack', 'ザック', 8, 'PF', { finish: 80, strength: 86, rebound: 82, height: 198 }, 'hothead', { skin: '#f0c8a0', hair: '#c8202c', hairStyle: 'mohawk', eye: '#2a1c14', triggers: [], traits: ['hotheaded', 'selfish'], playstyle: 'energy', lines: 'hothead', persona: 'Jabberwock big man; brutal and loud.' }),
    // ---- Alex: an ex-WNBA player (she can still play)
    C('alex', 'street', 'Alexandra Garcia', 'アレクサンドラ・ガルシア', 0, 'SF', { three: 86, mid: 88, finish: 86, pass: 82, handle: 86, speed: 80, strength: 72, perD: 82, iq: 92, height: 183 }, 'coldPro', { skin: '#f4d2b2', hair: '#e8c860', hairStyle: 'long', eye: '#5a8ad8', fem: true, triggers: ['ace'], traits: ['extrovert', 'flirt', 'kind'], playstyle: 'wild', lines: 'cold', persona: 'Alex — Kagami and Himuro\'s mentor from Los Angeles, a former WNBA star. Blonde, glasses, free-spirited, kisses everyone on the cheek (and lips) as a greeting, eats everything, a terrifyingly good teacher.', bio: 'Kagami & Himuro\'s mentor. Ex-WNBA. Kisses everyone.' }),
  ];
  // ---------------------------------------------------------------- not players: coaches, trainers, the rest
  GK.CANON_STAFF = [
    { id: 'kagetora', name: 'Kagetora Aida', jp: '相田 景虎', school: 'seirin', role: 'Riko\'s father, sports trainer', look: { skin: '#e8b48a', hair: '#3a2a22', hairStyle: 'shaggy', eye: '#2a1c14', h: 180 }, traits: ['protective', 'analyst', 'hotheaded'], persona: 'Riko\'s father, a former national player turned sports trainer. Laid-back, scruffy, a monster of a coach — and insanely overprotective of his daughter (any boy near Riko is in danger).' },
    { id: 'takeuchi', name: 'Genta Takeuchi', jp: '武内 源太', school: 'kaijo', role: 'Kaijō\'s coach', look: { skin: '#e8b48a', hair: '#3a3a3a', hairStyle: 'buzz', eye: '#2a1c14', h: 176, bulk: 1 }, traits: ['proud'], persona: 'Kaijō\'s heavy-set head coach; proud of his powerhouse school, underestimated Seirin once.' },
    { id: 'nakatani', name: 'Masaaki Nakatani', jp: '中谷 仁亮', school: 'shutoku', role: 'Shūtoku\'s coach', look: { skin: '#e0a878', hair: '#8a8a8a', hairStyle: 'neat', eye: '#2a1c14', h: 172 }, traits: ['deadpan', 'leader'], persona: 'Shūtoku\'s veteran coach — one of the "three kings" coaches of Tokyo; calm, sleepy-looking, sharp.' },
    { id: 'harasawa', name: 'Katsunori Harasawa', jp: '原澤 克徳', school: 'too', role: 'Tōō\'s coach', look: { skin: '#f0c8a0', hair: '#151215', hairStyle: 'long', eye: '#2a1c14', h: 186 }, traits: ['deadpan', 'polite'], persona: 'Tōō\'s coach; long hair, scouted the best individual players and lets them do as they like (even Aomine skipping).' },
    { id: 'araki', name: 'Masako Araki', jp: '荒木 雅子', school: 'yosen', role: 'Yōsen\'s coach', look: { skin: '#f4d2b2', hair: '#151215', hairStyle: 'ponytail', eye: '#2a1c14', fem: true, h: 168 }, traits: ['tough', 'hotheaded'], persona: 'Yōsen\'s female head coach, a former national player; keeps a bamboo sword and uses it on Murasakibara. Old friend (and rival) of Kagetora.' },
    { id: 'shirogane', name: 'Eiji Shirogane', jp: '白金 永治', school: 'rakuzan', role: 'Rakuzan\'s coach', look: { skin: '#e8b48a', hair: '#c8c8c8', hairStyle: 'neat', eye: '#2a1c14', h: 178 }, traits: ['leader', 'polite'], persona: 'Rakuzan\'s coach, a legendary old coach who led Teikō before; quiet authority, lets Akashi run the floor.' },
    { id: 'takeda', name: 'Takeda-sensei', jp: '武田', school: 'seirin', role: 'Seirin teacher (1-B)', look: { skin: '#e0a878', hair: '#5a5a5a', hairStyle: 'neat', eye: '#2a1c14', glasses: true, h: 172 }, traits: ['punctual', 'polite'], persona: 'Homeroom teacher of 1-B and maths teacher; tired, dry humour, secretly kind.' },
  ];
  // ---------------------------------------------------------------- rosters: canon first, generated players fill the bench
  const clone = (d) => JSON.parse(JSON.stringify(d));
  const of = (school) => GK.STARS.concat(GK.CANON).filter((s) => s.school === school && !s.manager).map(clone);
  const base = GK.makeSchoolTeam;
  GK.makeSchoolTeam = function (schoolId, seed) {
    const canon = of(schoolId);
    const gen = GK.makeOpponents((seed || Date.now()) + schoolId.length * 97).map((d, i) => Object.assign(d, { id: schoolId + '_' + i })).filter((d) => d.id !== 'blue' && d.name !== 'BLUE');
    const out = canon.slice(0, 8);
    for (const g of gen) { if (out.length >= 8) break; if (!out.some((d) => d.pos === g.pos) || out.length < 6) out.push(g); }
    return out.length ? out : base(schoolId, seed);
  };
  const DREAM = { teiko: ['akashi', 'nijimura', 'midorima', 'aomine', 'murasakibara', 'kise', 'haizaki', 'kuroko'], vorpal: ['kagami', 'kuroko', 'akashi', 'midorima', 'aomine', 'murasakibara', 'kise'] };
  const byId = (id) => GK.ROSTER_SEIRIN.concat(GK.STARS, GK.CANON).find((d) => d.id === id);
  const rf = GK.rosterFor;
  GK.rosterFor = function (key, seed) {
    if (DREAM[key]) return DREAM[key].map((id) => clone(byId(id))).filter(Boolean);
    if (['kirisaki', 'seiho', 'shinkyo', 'jabberwock'].includes(key) || ((GK.CANON.some((s) => s.school === key)) && !['seirin', 'seirinB', 'shohoku', 'home', 'away', 'random'].includes(key))) return GK.makeSchoolTeam(key, seed);
    return rf(key, seed);
  };
  GK.TEAM_CHOICES = GK.TEAM_CHOICES.concat([['Kirisaki Daiichi (Hanamiya)', 'kirisaki'], ['Seihō (Iwamura)', 'seiho'], ['Shinkyō (Papa)', 'shinkyo'], ['Teikō (the Miracles, middle school)', 'teiko'], ['Vorpal Swords (dream team)', 'vorpal'], ['Jabberwock (Nash, Silver)', 'jabberwock']]);

  // ================================================================ one portrait for every boy / every girl at school
  // (students without a portrait of their own use it; giving someone their own portrait still wins)
  GK.studentPortraits = function (back) {
    const H = GK.hud;
    const row = (id, label) => `<div class="sprow" data-id="${id}"><img src="${GK.portraits[id] || ''}" ${GK.portraits[id] ? '' : 'style="visibility:hidden"'}><b>${label}</b><label class="btn small ghost">Import<input type="file" accept="image/*" hidden></label><button class="btn small ghost" data-clr>Clear</button></div>`;
    const card = H.modal(`<h2>🖼 Default portraits</h2><p class="muted small">Used for anyone who doesn't have a portrait of their own. A portrait you give someone personally always wins.</p>
      <h3>Students (story)</h3>${row('_students_m', 'Boys')}${row('_students_f', 'Girls')}
      <h3>Citizens & shop staff (story)</h3>${row('_citizens_m', 'Men')}${row('_citizens_f', 'Women')}
      <h3>Players (in games)</h3>${row('_players_m', 'Boys')}${row('_players_f', 'Girls')}
      <div class="row end"><button class="btn" data-back id="spOk">Done</button></div>`);
    card.querySelectorAll('.sprow').forEach((r) => {
      const id = r.dataset.id, img = r.querySelector('img');
      r.querySelector('input').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const url = await GK.readPicture(f); GK.portraits[id] = url; await GK.idb.set('portrait_' + id, url); img.src = url; img.style.visibility = ''; H.toast('Saved'); } catch (err) { H.toast('Could not read that picture'); } };
      r.querySelector('[data-clr]').onclick = async () => { delete GK.portraits[id]; await GK.idb.del('portrait_' + id); img.style.visibility = 'hidden'; };
    });
    card.querySelector('#spOk').onclick = back;
  };
  // ================================================================ THE CHARACTER LIST (title → 📚)
  const SCHOOLS = [['seirin', 'Seirin'], ['kaijo', 'Kaijō'], ['shutoku', 'Shūtoku'], ['too', 'Tōō'], ['yosen', 'Yōsen'], ['rakuzan', 'Rakuzan'], ['kirisaki', 'Kirisaki Daiichi'], ['seiho', 'Seihō'], ['shinkyo', 'Shinkyō'], ['other', 'Teikō & others'], ['jabberwock', 'Jabberwock'], ['shohoku', 'Shōhoku (guests)']];
  const groupOf = (d) => (['meiko', 'fukuda', 'teiko', 'street'].includes(d.school) ? 'other' : d.school || 'other');
  GK.everyone = function () {
    const riko = GK.SEIRIN_STAFF.riko;
    const players = GK.ROSTER_SEIRIN.map((d) => Object.assign(clone(d), { school: 'seirin' })).concat(GK.STARS.map(clone), GK.CANON.map(clone), GK.ROSTER_SHOHOKU.map(clone));
    const staff = [Object.assign({}, riko, { school: 'seirin', staff: true, role: 'coach' })].concat(GK.CANON_STAFF.map((s) => Object.assign({}, s, { staff: true })));
    return players.concat(staff);
  };
  function lookFor(d) {
    const T = GK.TEAMS[d.school] || GK.TEAMS.random;
    if (d.staff) { const L = Object.assign({ outfit: d.look && d.look.fem ? 'sailor' : null, jersey: '#e8e4dc', trim: '#2a2a30', shorts: '#2a2a30', num: '#2a2a30', n: '' }, d.look); if (d.id === 'riko' || d.id === 'takeda') L.outfit = d.id === 'riko' ? 'sailor' : 'gakuran'; return L; }
    return { skin: d.skin, hair: d.hair, hairStyle: d.hairStyle, eye: d.eye, glasses: d.glasses, band: d.band, fem: !!d.fem, jersey: T.jersey, trim: T.trim, shorts: T.shorts, num: T.num, n: d.num, h: d.r.height, bulk: GK.bulkOf(d.r.strength, d.r.height), shoe: '#f0f0ea', sock: '#f4f4f0' };
  }
  GK.charList = function (back) {
    const H = GK.hud, esc = GK.esc, all = GK.everyone();
    let tab = 'seirin', q = '';
    const card = H.modal(`<h2>📚 Characters</h2><p class="muted small">Every official character. Tap one to see them and change anything — looks, traits, the description the AI reads, a portrait, their Zone song. Changes apply in every mode.</p>
      <div class="row2"><input id="clQ" class="clq" placeholder="Search a name…"><button class="btn small ghost" id="clSP">🖼 Defaults</button></div><div class="cltabs">${SCHOOLS.map(([k, l]) => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><div class="cllist"></div>
      <div class="row end"><button class="btn" data-back id="clOk">Done</button></div>`, 'wide');
    const list = card.querySelector('.cllist');
    const draw = () => {
      const rows = all.filter((d) => (q ? d.name.toLowerCase().includes(q) || (d.jp || '').includes(q) : groupOf(d) === tab));
      list.innerHTML = rows.map((d) => { const L = GK.lookWithEdits(d.id, lookFor(d)), pr = GK.chat.portrait({ id: d.id, look: L, outfit: L.outfit, portrait: GK.pinfo(d.id).portrait }); const T = GK.TEAMS[d.school]; return `<button class="clrow" data-id="${esc(d.id)}"><img class="${pr.art ? 'art' : 'pixel'}" src="${pr.src}"><span><b>${esc(d.name)}</b> <small class="muted">${esc(d.jp || '')}</small><small>${d.staff ? esc(d.role || 'staff') : `#${d.num} ${d.pos} · ${(d.r.height / 100).toFixed(2)} m`} · ${esc(T ? T.name : d.school === 'street' ? 'Los Angeles' : d.school === 'meiko' ? 'Meikō' : d.school === 'fukuda' ? 'Fukuda Sōgō' : d.school || '')}</small></span></button>`; }).join('') || '<p class="muted small">Nobody.</p>';
      list.querySelectorAll('.clrow').forEach((b) => (b.onclick = () => open(all.find((d) => d.id === b.dataset.id))));
    };
    const open = (d) => {
      const dd = GK.withEdits(clone(d)), L = lookFor(d);
      GK.info.open({ id: d.id, name: d.name, sub: d.staff ? `${d.role || ''}` : `#${d.num} · ${d.pos} · ${(GK.TEAMS[d.school] || { name: '' }).name}`, look: L, outfit: L.outfit, triggers: dd.triggers, traits: dd.traits, playstyle: dd.playstyle, sp: dd.sp, noBall: !!d.staff, radar: d.r ? GK.radarOf(d.r) : null,
        bio: `${d.bio ? `<p>${esc(d.bio)}</p>` : ''}<p class="small muted">${esc(d.persona || '')}</p>${GK.relsOf && GK.relsOf(d.id).length ? `<p class="small"><b>Feelings</b> ${GK.relsOf(d.id).map((r) => { const o = all.find((x) => x.id === r.b); return o ? `${esc(o.name.split(' ')[0])} <i style="color:${r.v >= 30 ? '#2a9a4a' : r.v <= -20 ? '#c8202c' : '#8a8a8a'}">${r.v > 0 ? '+' : ''}${r.v}</i> <small class="muted">${esc(r.l)}</small>` : ''; }).filter(Boolean).join(' · ')}</p>` : ''}`, back: () => GK.charList(back) });
    };
    card.querySelectorAll('.cltabs button').forEach((b) => (b.onclick = () => { tab = b.dataset.k; q = ''; card.querySelector('#clQ').value = ''; card.querySelectorAll('.cltabs button').forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
    card.querySelector('#clQ').oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
    card.querySelector('#clOk').onclick = back;
    card.querySelector('#clSP').onclick = () => GK.studentPortraits(() => GK.charList(back));
    draw();
  };
})(window.GK);
// ================================================================ who thinks what of whom (canon), like Mirehollow's relationships
// [a, b, value −100…100, how a sees b] — one-way; [b, a] gets the same unless listed separately. Everyone else in the
// canon knows their own teammates (+20), and the old Teikō crowd knows each other.
(function (GK) {
  const RAW = [
    ['kuroko', 'kagami', 55, 'his light — partners'], ['kagami', 'kuroko', 50, 'partner; drives him crazy'],
    ['kuroko', 'ogiwara', 80, 'childhood friend, the promise'], ['ogiwara', 'kuroko', 80, 'best friend from elementary school'],
    ['kuroko', 'aomine', 30, 'his old light — it\'s complicated'], ['aomine', 'kuroko', 35, 'his old shadow; still respects him'],
    ['kuroko', 'kise', 35, 'old teammate, too clingy'], ['kise', 'kuroko', 70, 'Kurokocchi! adores him'],
    ['kuroko', 'akashi', 20, 'the captain who found him — and changed'], ['akashi', 'kuroko', 30, 'his discovery, the sixth man'],
    ['kuroko', 'momoi', 30, 'kind to her, a little lost'], ['momoi', 'kuroko', 80, 'Tetsu-kun ♡'],
    ['kuroko', 'mayuzumi', -10, 'his replacement'], ['mayuzumi', 'kuroko', -15, 'the original he was told to replace'],
    ['kagami', 'aomine', -15, 'rival — the one to beat'], ['aomine', 'kagami', -5, 'the only one who might be fun'],
    ['kagami', 'himuro', 45, 'his "brother" from LA, rival'], ['himuro', 'kagami', 40, 'little brother — and rival'],
    ['kagami', 'alex', 75, 'his teacher from LA'], ['alex', 'kagami', 85, 'her favourite student'], ['himuro', 'alex', 70, 'his teacher'], ['alex', 'himuro', 80, 'her other student'],
    ['kagami', 'kise', 5, 'rival'], ['kise', 'kagami', 15, 'rival he respects now'], ['kagami', 'midorima', 0, 'rival'], ['midorima', 'kagami', -10, 'reckless idiot'],
    ['kagami', 'murasakibara', -20, 'rival in the paint'], ['murasakibara', 'kagami', -25, 'annoying, too passionate'],
    ['kise', 'kasamatsu', 40, 'his captain (who kicks him)'], ['kasamatsu', 'kise', 35, 'his idiot ace'],
    ['kise', 'aomine', 45, 'the one who made him start basketball'], ['aomine', 'kise', 20, 'the copycat'],
    ['kise', 'haizaki', -70, 'can\'t forgive him'], ['haizaki', 'kise', -65, 'took his spot at Teikō'],
    ['midorima', 'takao', 30, 'won\'t admit they\'re friends'], ['takao', 'midorima', 60, 'Shin-chan, favourite person to tease'],
    ['midorima', 'akashi', 35, 'shogi rival, old captain'], ['akashi', 'midorima', 35, 'the one he plays shogi with'],
    ['aomine', 'momoi', 40, 'childhood friend, nag'], ['momoi', 'aomine', 55, 'childhood friend she worries about'],
    ['aomine', 'wakamatsu', -20, 'loud and annoying'], ['wakamatsu', 'aomine', -40, 'can\'t stand his attitude'],
    ['aomine', 'imayoshi', 5, 'the captain who lets him be'], ['imayoshi', 'aomine', 20, 'his weapon — handled with care'],
    ['sakurai', 'aomine', 10, 'terrified of him (makes his bento)'], ['aomine', 'sakurai', 15, 'the one with the good bento'],
    ['murasakibara', 'himuro', 50, 'Muro-chin'], ['himuro', 'murasakibara', 45, 'Atsushi, the giant kid'],
    ['murasakibara', 'akashi', 60, 'only listens to him'], ['akashi', 'murasakibara', 35, 'useful, obedient'],
    ['murasakibara', 'araki', 20, 'the coach with the bamboo sword'], ['araki', 'murasakibara', 15, 'talent, zero discipline'],
    ['akashi', 'mibuchi', 30, 'loyal subordinate'], ['mibuchi', 'akashi', 50, 'Sei-chan, their captain'], ['hayama', 'akashi', 45, 'their scary captain'], ['nebuya', 'akashi', 40, 'the captain'],
    ['mayuzumi', 'akashi', -10, 'the kid who used him'], ['akashi', 'mayuzumi', 10, 'a tool'],
    ['akashi', 'nijimura', 60, 'the captain he admired'], ['nijimura', 'akashi', 55, 'the kid he left the team to'],
    ['nijimura', 'haizaki', 15, 'the brat only he could control'], ['haizaki', 'nijimura', 20, 'the only one he listened to'],
    ['haizaki', 'akashi', -55, 'kicked him out'],
    ['hyuga', 'riko', 55, 'childhood friend (and more?)'], ['riko', 'hyuga', 50, 'childhood friend'],
    ['hyuga', 'kiyoshi', 45, 'annoying, trusts him completely'], ['kiyoshi', 'hyuga', 50, 'his captain'],
    ['izuki', 'hyuga', 45, 'teammate since middle school'], ['hyuga', 'izuki', 35, 'hates his puns'],
    ['koganei', 'mitobe', 80, 'best friends'], ['mitobe', 'koganei', 80, 'best friends'],
    ['riko', 'kagetora', 50, 'her overprotective dad'], ['kagetora', 'riko', 95, 'his daughter — touch her and die'],
    ['riko', 'momoi', -20, 'the other manager (jealous)'], ['momoi', 'riko', -10, 'Seirin\'s coach, a rival'],
    ['riko', 'kiyoshi', 45, 'worried about his knee'], ['riko', 'kagami', 25, 'great body, terrible brain'], ['riko', 'kuroko', 35, 'can\'t read his numbers'],
    ['kiyoshi', 'hanamiya', -40, 'the one who broke his knee'], ['hanamiya', 'kiyoshi', -80, 'hates his good-guy face'],
    ['hyuga', 'hanamiya', -70, 'hurt Kiyoshi'], ['hanamiya', 'hyuga', -50, 'a pest'], ['hanamiya', 'imayoshi', -30, 'the only one who reads him'], ['imayoshi', 'hanamiya', 20, 'his old kouhai, amused'],
    ['tsugawa', 'kuroko', 30, 'obsessed with marking him'], ['kuroko', 'tsugawa', -5, 'very annoying'],
    ['takao', 'kuroko', 15, 'his Hawk Eye can see him'], ['kuroko', 'takao', 10, 'the one who sees him'],
    ['nash', 'akashi', -40, 'a monkey with an eye'], ['akashi', 'nash', -50, 'will be put in his place'], ['nash', 'silver', 30, 'his muscle'], ['silver', 'nash', 25, 'the boss'],
    ['kagami', 'silver', -60, 'insulted Japanese basketball'], ['kise', 'nash', -50, 'insulted them'],
    ['kasamatsu', 'moriyama', 30, 'teammate (girl-crazy)'], ['hayakawa', 'kasamatsu', 45, 'his captain'],
    ['miyaji', 'midorima', -10, 'arrogant first-year (pineapple)'], ['midorima', 'miyaji', 5, 'loud senpai'], ['miyaji', 'takao', 10, 'annoying kouhai'],
    ['okamura', 'fukui', 30, 'teammate who roasts him'], ['fukui', 'okamura', 30, 'gorilla captain'], ['liu', 'okamura', 20, 'gorilla'],
  ];
  const M = {};
  RAW.forEach(([a, b, v, l]) => { (M[a] = M[a] || {})[b] = { v, l }; });
  RAW.forEach(([a, b, v, l]) => { if (!(M[b] && M[b][a])) (M[b] = M[b] || {})[a] = { v, l, mirror: true }; });
  const all = () => GK.ROSTER_SEIRIN.concat(GK.STARS, GK.CANON || []);
  const schoolOf = (id) => { if (id === 'riko' || id === 'kagetora') return 'seirin'; const d = all().find((x) => x.id === id); return d ? d.school : null; };
  const MIRACLES = ['kuroko', 'kise', 'midorima', 'aomine', 'murasakibara', 'akashi', 'haizaki', 'nijimura', 'momoi'];
  // how a sees b: explicit canon, else teammates / old Teikō / nothing
  GK.relOf = function (a, b) {
    if (M[a] && M[a][b]) return M[a][b];
    const sa = schoolOf(a), sb = schoolOf(b);
    if (sa && sa === sb) return { v: 20, l: 'teammate' };
    if (MIRACLES.includes(a) && MIRACLES.includes(b)) return { v: 10, l: 'old Teikō teammate' };
    return null;
  };
  GK.relsOf = (a) => Object.entries(M[a] || {}).map(([b, r]) => ({ b, v: r.v, l: r.l }));
})(window.GK);
