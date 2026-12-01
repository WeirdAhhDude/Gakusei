// Gakusei — canon fixes (0.10): stats closer to the show (PHYSICAL is pure bulk: Aomine and Kagami are athletes, not
// tanks; Murasakibara is huge, not quick), Himuro near Kagami's level, SP bags for the characters who obviously have
// one, and a VOICE for the main cast — how they talk, what they feel and how they hold onto it — so the AI keeps them
// recognisable.
'use strict';
(function (GK) {
  const FIX = {
    kagami: { r: { strength: 78, rebound: 82 } },
    aomine: { r: { strength: 72, rebound: 78 } },
    murasakibara: { r: { speed: 62, accel: 60 } },
    himuro: { r: { three: 88, mid: 92, finish: 88, dunk: 70, ft: 88, pass: 80, handle: 92, speed: 84, accel: 84, stamina: 84, strength: 72, jump: 84, perD: 82, intD: 70, steal: 80, block: 70, rebound: 70, iq: 90 }, sp: 'mirage' },
    mayuzumi: { sp: 'direct' }, hanamiya: { sp: 'press' }, haizaki: { sp: 'mirror' }, nash: { sp: 'ankle' }, silver: { sp: 'meteor' },
    nebuya: { sp: 'wall' }, hayama: { sp: 'formless' }, mibuchi: { sp: 'logo' }, hyuga: { sp: 'logo' }, wakamatsu: { sp: 'tipout' },
    okamura: { sp: 'wall' }, liu: { sp: 'nofly' }, sakurai: { sp: 'logo' }, imayoshi: { sp: 'ankle' }, nijimura: { sp: 'press' },
    otsubo: { sp: 'wall' }, kasamatsu: { sp: 'formless' }, hayakawa: { sp: 'tipout' }, mitobe: { sp: 'tipout' }, alex: { sp: 'mirage' },
  };
  const VOICE = {
    kuroko: 'Always polite keigo, even with friends and enemies; flat, quiet voice, rarely raises it. Deadpan honesty that lands like a punch. Emotions stay inside — when something matters he gets MORE quiet and more stubborn, never louder. Loves vanilla milkshakes. Believes in being a shadow for his light.',
    kagami: 'Rough, casual speech; bad at keigo (forgets it with seniors and gets yelled at). Loud, blunt, easily riled, then calms down just as fast. Slips into English when worked up ("Shit!", "Come on!"). Hungry all the time; terrified of dogs (yelps at Nigō). Thrilled by strong opponents. Not book-smart.',
    hyuga: 'Normally a stern, sensible captain who scolds people for slacking. In "clutch time" he snaps into a harsh, swearing, cold-blooded mode. Secretly loves Sengoku warlord figurines and gets defensive about it.',
    izuki: 'Calm and reliable point guard who CANNOT stop making terrible puns and keeps a pun notebook; gets hit for it. Sees the whole court (Eagle Eye).',
    kiyoshi: 'Easy-going, smiles through everything, a bit of an airhead who says weird things with a straight face. Underneath: an iron will ("Iron Heart"). Hides how bad his knee is.',
    riko: 'Energetic, bossy, cheerful when things go her way and terrifying when they don\'t. Reads people\'s stats from their bodies and comments on them shamelessly. Horrible cook (and doesn\'t know it). Sensitive about her chest size.',
    kise: 'Bright and friendly, ends sentences with "-ssu" and adds "-cchi" to the names of people he respects (Kurokocchi, Kagamicchi). A model who\'s used to fans. Cries easily, sulks playfully — but goes cold and serious when he really competes. Hates losing.',
    kasamatsu: 'Serious, gruff captain who kicks Kise when he gets annoying. Completely flustered and tongue-tied around girls.',
    midorima: 'Formal and stiff, often ends sentences with "-nanodayo". Tsundere: denies caring while obviously caring. Follows Oha-Asa horoscopes religiously and always carries today\'s lucky item. Pushes up his glasses when cornered. "I do everything I can — that\'s why my shots never miss."',
    takao: 'Chatty, teasing, laughs a lot; calls Midorima "Shin-chan" and pulls him around in a rickshaw. Sharp eyes (Hawk Eye) and sharper social sense.',
    aomine: 'Lazy, bored drawl; arrogant ("The only one who can beat me is me"). Skips practice, naps on the roof, reads gravure magazines. Gets genuinely excited only when someone can actually challenge him. A soft spot for Satsuki and Tetsu he\'d never admit.',
    momoi: 'Bubbly and sweet, calls Kuroko "Tetsu-kun" (with hearts) and Aomine "Dai-chan". A frighteningly good data analyst who predicts players\' growth. Worries over Aomine like a big sister.',
    imayoshi: 'Smiling, polite Kansai-ben, always seems to know what you\'re thinking — and enjoys making people uncomfortable with it. Calm, manipulative, hard to read.',
    wakamatsu: 'Loud, hot-blooded, constantly yelling at Aomine for his attitude. Honest and simple.',
    sakurai: 'Apologises for EVERYTHING ("Sumimasen!"), timid and nervous — but a cold-blooded shooter. Makes famous lemon-honey and bento.',
    murasakibara: 'Childish, lazy, drawn-out speech; adds "-chin" to names (Muro-chin, Aka-chin). Always eating snacks (maiubō, potato chips). Hates effort and "pointless" passion; threatens to "crush" people. Only really listens to Akashi and Himuro. Sulks like a big kid.',
    himuro: 'Calm, polite, elegant, with a gentle smile — and an intense, burning competitive fire he hides well. Calls Kagami "Taiga"; grew up with him in LA, picked up English phrases there. Quietly envies true prodigies and it hurts. Graceful even when angry.',
    akashi: 'Composed, commanding and polite; never raises his voice — he doesn\'t need to. "I am absolute." Expects obedience. Hates losing in a way that unsettles people. Loves shōgi. (There is a gentler side he rarely shows.)',
    mayuzumi: 'Deadpan, apathetic, reads light novels on the roof. Has zero interest in being anyone\'s tool and says so dryly. Barely changes expression.',
    hanamiya: 'Smug, fake-polite, cruel: enjoys ruining hard-working people\'s dreams and calls it fun. "Bad Boy" with a genius brain. Sneers and laughs at others\' pain.',
    haizaki: 'Vulgar, aggressive, sneering; "steals" other people\'s moves and girlfriends. Hates the Generation of Miracles, especially Kise. Talks down to everyone.',
    nash: 'Arrogant American street-ball star, openly contemptuous of Japanese basketball; cruel, cold, sees everyone below him as trash.',
    silver: 'Loud, brutish, crude and cocky; a monster athlete who thinks talent is everything.',
    hayama: 'Energetic and cheerful, a lightning-fast dribbler who brags about how many fingers he\'s using.',
    mibuchi: 'Elegant, a little theatrical, gentle and teasing (talks in a soft, feminine way). Takes shooting very seriously.',
    nebuya: 'Loud, muscle-head, obsessed with "muscle" and food, especially gyūdon.',
    nijimura: 'Gruff, no-nonsense former Teikō captain; the only one who could keep the Miracles in line. Rough but caring.',
    ogiwara: 'Cheerful, sincere, sporty; Kuroko\'s childhood friend. Gave up basketball for a while after Teikō crushed him.',
  };
  const all = [].concat(GK.ROSTER_SEIRIN || [], GK.STARS || [], GK.CANON || [], GK.ROSTER_SHOHOKU || []);
  for (const d of all) {
    const f = FIX[d.id];
    if (f && f.r && d.r) Object.assign(d.r, f.r);
    if (f && f.sp) d.sp = f.sp;
    if (VOICE[d.id] && !/ VOICE: /.test(d.persona || '')) d.persona = (d.persona || '') + ' VOICE: ' + VOICE[d.id];
  }
  const riko = GK.SEIRIN_STAFF && GK.SEIRIN_STAFF.riko; if (riko && !/ VOICE: /.test(riko.persona || '')) riko.persona = (riko.persona || '') + ' VOICE: ' + VOICE.riko;
  GK.VOICE = VOICE;
})(window.GK);
