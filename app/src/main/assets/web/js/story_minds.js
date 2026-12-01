// Gakusei — minds: what makes a nobody a somebody. Every generic student, citizen and clerk gets a stable personality
// card (seeded from who they are), a "today" that changes day to day, an opinion about foreigners, and timestamped
// memories. This is what the AI reads, so two strangers never sound alike.
'use strict';
(function (GK) {
  const M = (GK.minds = {});
  const hsh = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  const pick = (list, seed, k = 0) => list[hsh(seed + ':' + k) % list.length];
  const pickW = (list, seed) => { const tot = list.reduce((a, x) => a + x[0], 0); let v = hsh(seed) % tot; for (const x of list) { if ((v -= x[0]) < 0) return x; } return list[0]; };

  const NATURE = ['blunt', 'dreamy', 'nervous', 'sarcastic', 'earnest', 'lazy', 'nosy', 'competitive', 'gentle', 'grumpy', 'bubbly', 'deadpan', 'anxious', 'proud', 'scatterbrained', 'stoic', 'chatty', 'awkward', 'cynical', 'romantic', 'stubborn', 'easy-going', 'theatrical', 'meticulous', 'impatient', 'mischievous', 'polite but distant', 'warm', 'insecure', 'know-it-all', 'clumsy', 'shy', 'cheeky', 'serious', 'optimistic', 'gloomy', 'flirty', 'nerdy', 'pushy', 'laid-back'];
  const SPEECH = ['short, clipped sentences', 'rambles and drifts off on tangents', 'stiff polite keigo even when it isn\'t needed', 'casual slang, drops particles', 'mumbles and trails off with "…"', 'loud, lots of exclamation marks', 'asks question after question', 'answers questions with questions', 'dry one-liners', 'old-fashioned expressions', 'sprinkles in English words, badly', 'talks fast when excited, then catches themself', 'sighs before answering', 'Kansai-ben (Osaka dialect)', 'soft and careful, picks words slowly', 'internet slang and memes', 'over-explains everything', 'blunt to the point of rude', 'lots of "ne?" and "right?"', 'whispers like everything is a secret'];
  const HUMOUR = ['dad jokes', 'dry sarcasm', 'teasing people they like', 'self-deprecating', 'absurd non-sequiturs', 'laughs at their own jokes before the punchline', 'almost no sense of humour (takes jokes literally)', 'puns', 'pranks and fake-outs', 'deadpan exaggeration', 'roasting', 'wholesome and goofy'];
  const LIKES = ['idols', 'shōnen manga', 'gacha games', 'baking', 'trains', 'cats', 'horror movies', 'fashion', 'rhythm games', 'fishing', 'astronomy', 'baseball', 'cooking', 'K-pop', 'VTubers', 'calligraphy', 'skateboarding', 'gardening', 'gunpla model kits', 'photography', 'TV dramas', 'insects', 'café hopping', 'retro games', 'band music', 'fortune telling', 'conspiracy videos', 'mahjong', 'anime figures', 'rakugo', 'sneakers', 'NBA highlights', 'convenience-store sweets', 'karaoke', 'crime novels', 'birdwatching', 'dance covers', 'pro wrestling', 'cars', 'cosplay'];
  const STUDENT_LIFE = ['has three younger siblings to look after after school', 'works part-time at a konbini', 'their parents run a small restaurant', 'is failing maths and quietly panicking', 'just got dumped', 'has a crush they will never admit', 'moved from Hokkaido last year and still misses the snow', 'wants to be a voice actor', 'lives with their grandma', 'is saving up for a motorbike', 'is in a band that has never played a single show', 'has cram school every evening', 'got a dog last week and shows everyone photos', 'is class rep and stressed about it', 'is secretly great at drawing', 'is training for a marathon', 'comes from a rich family and hides it', 'lost their phone yesterday', 'is obsessed with getting into Tōdai', 'wants to study abroad someday', 'sleeps through most classes', 'runs a small anonymous account that reviews konbini food', 'got caught cheating once and everyone remembers', 'is the youngest of five', 'just quit their club and feels lost', 'has a part-time job they\'re not allowed to have'];
  const CITY_LIFE = {
    salaryman: ['is overworked and misses his kids', 'just got chewed out by his boss', 'secretly wants to quit and open a ramen shop', 'goes drinking with coworkers every Friday', 'just got promoted and is terrified', 'is on his third coffee of the day'],
    'office worker': ['is planning a solo trip to Okinawa', 'has a horrible manager', 'is on her lunch break and guards it fiercely', 'does night classes in English', 'is getting married next spring'],
    grandma: ['walks her shiba every morning', 'complains about her knees but is tough as nails', 'her grandson moved abroad', 'loves pachinko a little too much', 'feeds every stray cat in the neighbourhood', 'has run the same tobacco shop for forty years'],
    grandpa: ['played baseball in his youth and still talks about it', 'is a retired train driver', 'plays shōgi in the park every day', 'fought with his son and won\'t call him', 'grows tomatoes on his balcony'],
    kid: ['is collecting trading cards', 'is supposed to be at juku', 'wants to be a pro basketball player', 'lost his yo-yo', 'is on the way home from school'],
    'college student': ['is broke and lives on cup noodles', 'is job hunting in a suit that doesn\'t fit', 'is in an improv club', 'skips lectures to work at a bar', 'is writing a thesis on something nobody understands'],
    jogger: ['is training for the Tokyo Marathon', 'started running after a breakup', 'runs the same route every day at the same minute'],
    tourist: ['is visiting from Osaka and judges Tokyo food', 'is lost and too proud to admit it', 'is visiting from another prefecture with family'],
    'delivery rider': ['is behind on deliveries', 'is saving up for his own shop', 'knows every shortcut in the ward'],
    housewife: ['is hunting for today\'s sale', 'her son plays basketball in middle school', 'runs the neighbourhood association with an iron fist'],
    shopper: ['is buying a present for someone', 'is killing time before a date', 'shops to de-stress after work'],
    'police officer': ['works at the local kōban and knows everyone', 'is new on the job and takes it very seriously', 'is bored out of his mind'],
    'idol otaku': ['spent his whole paycheck on a concert', 'runs a fan club for an underground idol', 'is waiting for a handshake event'],
    'street baller': ['plays at the court every evening', 'got cut from his high-school team and never got over it', 'thinks he could have gone pro'],
    'student from another school': ['is waiting for friends at the station', 'is on the way to cram school', 'is skipping club practice'],
    'high-school girl': ['is waiting for her friends', 'is filming a dance for social media', 'is late for cram school'],
  };
  const TODAY = ['tired — stayed up way too late', 'in a hurry', 'starving', 'bored out of their mind', 'in a great mood for no reason', 'annoyed about something small that happened this morning', 'excited about something coming up', 'worried about a test or a deadline', 'glued to their phone', 'a bit under the weather', 'nostalgic and talkative', 'chatty today', 'distracted, thinking about something else', 'grumpy — bad sleep', 'restless and looking for something to do', 'proud of something they did yesterday', 'feeling a little lonely'];
  // what people think of a foreigner standing in front of them (Tokyo: most people honestly don't care)
  const ABROAD = [
    [40, 'indifferent', 'doesn\'t care that the player is a foreigner — Tokyo is full of them; treats them like anyone else'],
    [16, 'curious', 'mildly curious about the foreigner; might ask where they\'re from or how long they\'ve been in Japan, once'],
    [9, 'english', 'tries out their awkward school English on the foreigner, then is relieved (or impressed) they speak Japanese'],
    [12, 'stiff', 'polite but a little stiff and formal with foreigners'],
    [10, 'wary', 'a bit wary of foreigners; keeps it short'],
    [5, 'rude', 'doesn\'t like foreigners: stares, mutters, short answers'],
    [8, 'fan', 'loves foreign culture and gets excited to meet someone from abroad'],
  ];
  const DOING = {
    salaryman: ['on the way to work, checking his watch', 'on a cigarette break', 'heading home after overtime', 'on the phone with a client'],
    'office worker': ['grabbing lunch', 'heading home', 'waiting for a friend', 'scrolling her phone'],
    grandma: ['out shopping with her trolley', 'walking slowly with a bag of oranges', 'chatting with a neighbour'],
    grandpa: ['taking his daily walk', 'reading a newspaper', 'watching the street'],
    kid: ['running around', 'playing a handheld game', 'buying snacks'],
    jogger: ['mid-run, out of breath'], tourist: ['looking at a map', 'taking photos of everything'], 'delivery rider': ['between deliveries'],
    'police officer': ['on patrol'], 'street baller': ['shooting around'], shopper: ['shopping'], housewife: ['grocery shopping'],
    'college student': ['killing time', 'heading to a lecture'], 'idol otaku': ['carrying a bag full of merch'],
  };
  const GENERIC = (p) => ['student', 'citizen', 'clerk'].includes(p.kind) || (p.kind === 'rival' && !(p.d && p.d.persona));

  // the stable card
  M.card = function (p) {
    if (!p || p.dog || !GENERIC(p)) return '';
    const s = p.id, role = p.role || '';
    const nat = [pick(NATURE, s, 1), pick(NATURE, s, 2)].filter((x, i, a) => a.indexOf(x) === i).join(' and ');
    const life = p.kind === 'citizen' ? pick(CITY_LIFE[role] || STUDENT_LIFE, s, 3) : p.kind === 'clerk' ? pick(['is a university student working here part-time', 'has worked here for years and has seen everything', 'hates the uniform', 'is the owner\'s nephew', 'is saving up to move out'], s, 3) : pick(STUDENT_LIFE, s, 3);
    const parts = [`Personality: ${nat}.`, `Speech: ${pick(SPEECH, s, 4)}.`, `Humour: ${pick(HUMOUR, s, 5)}.`, `Into: ${pick(LIKES, s, 6)}${hsh(s + 'x') % 2 ? ' and ' + pick(LIKES, s, 7) : ''}.`, `Life: ${life}.`];
    return parts.join(' ');
  };
  M.abroad = (p) => (p.dog ? null : pickW(ABROAD, p.id + ':abroad'));
  M.today = (p, day) => pick(TODAY, p.id, 100 + (day || 0));
  M.doing = (p) => { const l = DOING[p.role]; return l ? pick(l, p.id, 200 + Math.floor(((GK.story && GK.story.S && GK.story.S.t) || 0) / 90)) : ''; };
  // "[yesterday 17:40]" etc.
  M.ago = function (m, S) {
    if (!m || m.day == null) return '';
    const d = S.day - m.day, clk = GK.story.clock(m.t || 0);
    if (d <= 0) { const mins = Math.round(S.t - (m.t || 0)); return mins < 3 ? 'just now' : mins < 60 ? mins + ' min ago' : 'today ' + clk; }
    return d === 1 ? 'yesterday ' + clk : d < 7 ? d + ' days ago' : d < 14 ? 'last week' : Math.round(d / 7) + ' weeks ago';
  };
  M.memLines = (st, S, n = 8) => (st.mem || []).slice(-n).map((m) => `[${M.ago(m, S)}] ${m.text}`).join(' | ');
  // something that just happened to them (they don't have to have "met" the player for it)
  M.recent = function (p, S) {
    const out = [];
    if (p.bumped && p.bumped.day === S.day && S.t - p.bumped.t < 240) out.push(`${Math.round(S.t - p.bumped.t) < 3 ? 'Just now' : Math.round(S.t - p.bumped.t) + ' min ago'}, THE PLAYER came running and slammed into them${p.bumped.n > 1 ? ' (' + p.bumped.n + ' times!)' : ''} — they know it was this exact person.`);
    if (p.saw && p.saw.length) out.push('Saw with their own eyes earlier: ' + p.saw.join('; ') + '.');
    if (p.watched) out.push('Watched one of the player\'s games: ' + p.watched + '.');
    return out.join(' ');
  };
  // offline small talk that comes from who they are (used when there's no AI)
  const TODAY_LINE = { tired: ['*yawns* Sorry. I barely slept.', 'I\'m running on two hours of sleep, don\'t mind me.'], hurry: ['Sorry, I\'m kind of in a rush—', 'I really have to go soon, so…'], starving: ['I\'m so hungry I could eat a whole konbini.', 'Is it lunch yet? Please say yes.'], bored: ['Ugh, today is SO boring.', 'Say something interesting, I\'m dying of boredom.'], great: ['Hehe, I\'m in a weirdly good mood today.', 'Today\'s a good day. I can feel it.'], annoyed: ['Don\'t ask. This morning was a disaster.', 'Some guy cut in line at the konbini. Still mad.'], excited: ['I\'ve got something fun coming up, I can\'t focus.', 'Okay I can\'t keep it in — something good\'s happening this weekend!'], worried: ['I have a test I\'m definitely going to fail.', 'Ugh, deadlines…'], phone: ['*looks up from their phone* Hm? Sorry, what?', '*still typing* Yeah, yeah, I\'m listening.'], weather: ['*sniffles* I think I\'m catching a cold.', 'I feel kinda off today.'], nostalgic: ['You ever miss being a little kid? Just me?', 'This street used to have a candy shop, you know.'], chatty: ['Oh! Did you hear about— wait, you probably don\'t know who I mean.', 'You know what I realised today?'], distracted: ['…huh? Sorry, I was thinking about something.', 'Mm… sorry, my head\'s somewhere else.'], grumpy: ['*grunts* Morning.', 'Not in the mood, honestly.'], restless: ['I need to DO something. Anything.', 'Wanna know how bored I am? Very.'], proud: ['Guess who aced something yesterday. Me.', 'Heh. I did something cool yesterday.'], lonely: ['…it\'s nice that someone talked to me, actually.', 'Everyone\'s busy today. It\'s fine.'] };
  const keyOfToday = (t) => /tired/.test(t) ? 'tired' : /hurry/.test(t) ? 'hurry' : /starv/.test(t) ? 'starving' : /bored/.test(t) ? 'bored' : /great mood/.test(t) ? 'great' : /annoyed/.test(t) ? 'annoyed' : /excited/.test(t) ? 'excited' : /worried/.test(t) ? 'worried' : /phone/.test(t) ? 'phone' : /weather/.test(t) ? 'weather' : /nostalgic/.test(t) ? 'nostalgic' : /chatty/.test(t) ? 'chatty' : /distracted/.test(t) ? 'distracted' : /grumpy/.test(t) ? 'grumpy' : /restless/.test(t) ? 'restless' : /proud/.test(t) ? 'proud' : 'lonely';
  M.smalltalk = function (p, S) {
    if (!p || p.dog || !GENERIC(p)) return null;
    const r = Math.random();
    if (r < 0.5) return GK.pick(TODAY_LINE[keyOfToday(M.today(p, S.day))] || ['Hm.']);
    const like = pick(LIKES, p.id, 6);
    return GK.pick([`I've been really into ${like} lately.`, `Do you know anything about ${like}? …no? Okay.`, `Sorry, I was thinking about ${like} again.`, `If you ever want to talk ${like}, I'm your person.`]);
  };
  // who knows what about the gaijin transfer student: school people do, the rest of Tokyo doesn't
  M.schoolSide = (p) => ['student', 'seirin', 'staff', 'teacher'].includes(p.kind) && !(p.gang === 'street');
})(window.GK);
