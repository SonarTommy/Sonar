// The Sonar demo. Real songs, invented people. Nothing is saved or sent: reloading starts over.
// Songs, artist photos and their credits are in demo-songs.js.
(function () {
'use strict';
const $ = s => document.querySelector(s), view = $('#view'), nav = $('#nav');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NEED = 5, LOVE = 6, FIRST = 20, MORE = 10; // loved songs needed to compare, lowest rating that counts as love, cards in a round
const FEEL = ['', 'Barely', 'Not much', 'It’s fine', 'It’s okay', 'Halfway there', 'I like this', 'Really good', 'I love this', 'One of my favorites', 'This song is me'];
const TINTS = ['#3a2f5c', '#5c2f45', '#1f4a4d', '#5a3d1e', '#2c4a2b', '#2b3a63', '#5b2b2b', '#3d3d55'];

// ── Songs ──────────────────────────────────────────────────────
const ARTISTS = window.SONAR_ARTISTS, GROUPS = [...new Set(ARTISTS.map(a => a.group))], SONGS = new Map();
ARTISTS.forEach(a => a.songs.forEach((name, deep) => { const id = a.name + '|' + name; SONGS.set(id, { id, name, deep, artist: a.name, group: a.group, a }); }));

// ── Sample people ──────────────────────────────────────────────
// likes: artist, then which of their songs (0 is the biggest hit, 5 is a deep cut).
const pick = list => { const m = new Map(); list.forEach(([artist, places], i) => { const a = ARTISTS.find(x => x.name === artist); if (a) places.forEach((p, n) => m.set(artist + '|' + a.songs[p], [9, 'like', 10, 8, 7, 9][(i + n) % 6])); }); return m; };
const PEOPLE = {
  maya: { name: 'Maya', friend: true, gift: ['Burial|Near Dark', 'Best at 2am with headphones'], likes: pick([['Burial', [0, 1, 3, 5]], ['Four Tet', [0, 2, 5]], ['Frank Ocean', [0, 1, 4, 5]], ['SZA', [0, 1, 5]], ['Fred again..', [0, 1, 2]], ['Jamie xx', [1, 5]], ['Sade', [0, 3, 5]], ['Aphex Twin', [0, 1]], ['Charli xcx', [0, 3, 4]], ['Billie Eilish', [0, 4]], ['Kendrick Lamar', [1, 3]], ['Daft Punk', [1, 5]], ['Beach House', [0, 2]], ['Amy Winehouse', [0]], ['Khruangbin', [0]], ['Tems', [0]]]) },
  jordan: { name: 'Jordan', friend: true, gift: ['The Strokes|Ode to the Mets', 'Wait for the last minute of it'], likes: pick([['Radiohead', [0, 2, 4, 5]], ['Tame Impala', [0, 1, 5]], ['The Strokes', [0, 3, 4]], ['Mitski', [0, 3, 5]], ['Beach House', [0, 1, 4]], ['Fleetwood Mac', [0, 3, 5]], ['Talking Heads', [0, 5]], ['Phoebe Bridgers', [0, 2, 5]], ['Taylor Swift', [0, 3]], ['The Beatles', [0, 4]], ['Frank Ocean', [1, 4]], ['Lana Del Rey', [0, 2]], ['Kacey Musgraves', [0]], ['Nina Simone', [0]], ['Deftones', [2]], ['Black Sabbath', [0]]]) },
  sam: { name: 'Sam', friend: true, gift: ['OutKast|Aquemini', 'This one is my whole childhood'], likes: pick([['Kendrick Lamar', [0, 1, 3, 5]], ['Drake', [0, 1, 3]], ['OutKast', [0, 3, 4]], ['Tyler, The Creator', [0, 3, 5]], ['SZA', [0, 5]], ['The Weeknd', [0, 4]], ['Bad Bunny', [0, 3]], ['Erykah Badu', [0, 1, 5]], ['Burna Boy', [0, 2]], ['Amy Winehouse', [0, 5]], ['Stevie Wonder', [0, 4]], ['Bob Marley & The Wailers', [0]], ['Fela Kuti', [0]], ['Miles Davis', [0]], ['Dolly Parton', [0]]]) },
  zara: { name: 'Zara', city: 'New York', face: 'face-zara.jpg', bio: 'Dark rooms, long songs, last train home.', pics: ['zara-post-2.jpg', 'zara-post-4.jpg', 'zara-post-6.jpg'], gift: ['Burial|Come Down to Us', 'All thirteen minutes, please'], likes: pick([['Burial', [0, 1, 2, 3]], ['Four Tet', [0, 1, 5]], ['Aphex Twin', [0, 1, 5]], ['Jamie xx', [0, 1]], ['Fred again..', [0, 1]], ['Frank Ocean', [0, 1, 4]], ['The Weeknd', [0, 4, 5]], ['Lana Del Rey', [0, 2]], ['Radiohead', [0, 2, 3]], ['Deftones', [0, 2]], ['Sade', [0, 1]], ['Beach House', [0]], ['Daft Punk', [0, 5]]]) },
  marcus: { name: 'Marcus', city: 'New York', face: 'face-marcus.jpg', bio: 'My records are alphabetized. My life is not.', gift: ['Miles Davis|Blue in Green', 'Sunday morning, no phone'], likes: pick([['Miles Davis', [0, 1, 4]], ['Stevie Wonder', [0, 2, 4]], ['Erykah Badu', [0, 1, 3]], ['OutKast', [0, 1, 4]], ['Nina Simone', [0, 1]], ['Kendrick Lamar', [0, 1, 3]], ['Khruangbin', [0, 1]], ['Fela Kuti', [0, 1]], ['Bob Marley & The Wailers', [0, 3]], ['Sade', [0, 3]], ['Buena Vista Social Club', [0]], ['Amy Winehouse', [0, 3]]]) },
  leila: { name: 'Leila', city: 'New York', face: 'face-leila.jpg', bio: 'Will make you a playlist before I learn your last name.', gift: ['Fairuz|Li Beirut', 'My grandmother’s kitchen'], likes: pick([['Fairuz', [0, 3]], ['ROSALÍA', [0, 2]], ['Bad Bunny', [0, 2]], ['Tems', [0, 1]], ['Burna Boy', [0, 1]], ['Charli xcx', [0, 2]], ['Billie Eilish', [0, 1, 4]], ['Beyoncé', [0, 2]], ['Lana Del Rey', [0, 1]], ['Chappell Roan', [0, 1]], ['SZA', [0, 1]], ['Arijit Singh', [0]]]) },
  ryan: { name: 'Ryan', city: 'New York', face: 'face-ryan.jpg', bio: 'Front left, near the speaker.', gift: ['Deftones|Cherry Waves', 'Louder than you think'], likes: pick([['Deftones', [0, 1, 2, 4]], ['Metallica', [0, 1, 5]], ['Black Sabbath', [0, 2, 4]], ['Radiohead', [0, 1, 4]], ['The Strokes', [0, 1]], ['Tame Impala', [0, 1]], ['Talking Heads', [0, 1]], ['The Beatles', [0, 1, 4]], ['Fleetwood Mac', [0, 1]], ['Kendrick Lamar', [0]], ['Aphex Twin', [2]]]) },
  amara: { name: 'Amara', city: 'New York', face: 'face-amara.jpg', bio: 'If there’s a bridge, I’m singing it.', gift: ['Kacey Musgraves|Rainbow', 'For a bad day'], likes: pick([['Taylor Swift', [0, 1, 2, 3]], ['Kacey Musgraves', [0, 1, 3]], ['Dolly Parton', [0, 1, 3]], ['Phoebe Bridgers', [0, 1]], ['Chappell Roan', [0, 1, 3]], ['Fleetwood Mac', [0, 1, 2]], ['Mitski', [0, 1]], ['Beyoncé', [0, 1]], ['NewJeans', [0, 1]], ['BTS', [0, 1]], ['Stevie Wonder', [0, 1]]]) },
};
for (const id in PEOPLE) PEOPLE[id].id = id;
const FRIENDS = ['maya', 'jordan', 'sam'], OTHERS = ['zara', 'marcus', 'leila', 'ryan', 'amara'];

// ── What the visitor has done ──────────────────────────────────
const S = { answers: [], next: null, goal: FIRST, start: 0, rating: false, opener: 0, pair: {}, me: { name: '', bio: '', tags: [] }, note: '',
  swaps: FRIENDS.map((id, i) => ({ id: i, with: id, mine: false, song: PEOPLE[id].gift[0], note: PEOPLE[id].gift[1], reaction: null })), news: new Set(FRIENDS) };
const isLove = v => v === 'like' || v >= LOVE;
const loves = () => S.answers.filter(a => isLove(a.v)), ready = () => loves().length >= NEED;
const say = t => { $('#say').textContent = t; };

// ── Learning: plain counting, no AI ────────────────────────────
function learn() {
  const group = {}, artist = {}, add = (t, k, x) => { (t[k] ||= []).push(x); }, worth = v => v === 'no' ? -1 : v === 'unknown' ? null : v === 'like' ? 0.6 : (v - 5) / 5;
  for (const a of S.answers) { const x = worth(a.v), s = SONGS.get(a.id); if (x === null) continue; add(group, s.group, x); add(artist, s.artist, x); }
  const mean = (l, doubt) => l ? l.reduce((x, y) => x + y, 0) / (l.length + doubt) : 0;
  return { group: g => mean(group[g], 2), artist: k => mean(artist[k], 1), top: GROUPS.filter(g => mean(group[g], 2) > 0.12).sort((x, y) => mean(group[y], 2) - mean(group[x], 2)) };
}
function nextCard() {
  const n = S.answers.length, seen = new Set(S.answers.map(a => a.id)), recent = new Set(S.answers.slice(-5).map(a => SONGS.get(a.id).artist)), L = learn(), asked = {};
  for (const a of S.answers) { const g = SONGS.get(a.id).group; asked[g] = (asked[g] || 0) + 1; }
  const least = Math.min(...GROUPS.map(g => asked[g] || 0)), explore = n < GROUPS.length || n % 5 === 2, loved = new Set(FRIENDS.flatMap(f => [...PEOPLE[f].likes.keys()]));
  let best = null, top = -Infinity;
  for (const s of SONGS.values()) {
    if (seen.has(s.id) || (recent.has(s.artist) && SONGS.size - seen.size > 30)) continue; // near the end, repeat an artist rather than run out early
    const g = L.group(s.group), mine = L.artist(s.artist), fresh = (asked[s.group] || 0) === least;
    // Songs a friend loves get a small push, so there is more to find in common.
    const score = (explore ? (fresh ? 3 : 0) : 1.2 * g + 0.9 * mine) - 0.13 * Math.max(0, s.deep - (mine > 0.2 ? 3 : n / 12)) + (loved.has(s.id) ? 0.3 : 0) + 0.4 * Math.random();
    if (score > top) { top = score; best = { ...s, why: n < GROUPS.length ? '' : explore ? 'Something different' : mine > 0.25 ? `Because you like ${s.artist}` : g > 0.15 ? `Because you like ${s.group}` : '' }; }
  }
  return best;
}

// ── What two people share ──────────────────────────────────────
// Songs rated under 6 are left out, so a low rating is never shown to anyone.
function compare(person) {
  const mine = new Map(loves().map(a => [a.id, a.v])), num = v => v === 'like' ? 7 : v;
  const songs = [...mine.keys()].filter(id => person.likes.has(id)).map(id => ({ ...SONGS.get(id), you: mine.get(id), them: person.likes.get(id) }))
    .sort((x, y) => (num(y.you) + num(y.them) + y.deep) - (num(x.you) + num(x.them) + x.deep));
  const by = keys => { const m = {}; for (const id of keys) { const s = SONGS.get(id); (m[s.artist] ||= []).push(s.name); } return m; };
  const A = by(mine.keys()), B = by(person.likes.keys()), artists = Object.keys(A).filter(a => B[a]);
  const found = songs.length + artists.length, share = 0.6 * songs.length / Math.max(NEED, mine.size) + 0.4 * artists.length / Math.max(NEED, Object.keys(A).length);
  const similarity = Math.round(100 * Math.sqrt(share) * found / (found + 1));
  const both = new Set(songs.map(s => s.name));
  // With no song in common, the poster is made from one song each person loves. Never a low-rated one.
  const best = m => [...m.keys()].filter(id => !songs.length).sort((x, y) => num(m.get(y)) - num(m.get(x))).map(id => SONGS.get(id)).find(s => /^[\x20-\x7e]+$/.test(s.name));
  return { songs, similarity, mash: [best(mine), best(person.likes)], artists: artists.map(name => ({ name, you: A[name].filter(s => !both.has(s)), them: B[name].filter(s => !both.has(s)).slice(0, 3) })).filter(a => a.you.length || a.them.length) };
}
const gave = v => v === 'like' ? 'liked it' : `gave it ${v}`;
const scores = (s, name) => s.you === s.them ? `You both ${gave(s.you)}` : `You ${gave(s.you)}, ${name} ${gave(s.them)}`;

// ── The reveal: Two halves ─────────────────────────────────────
// Each person holds half a poster. Slide them together to see the song. S.pair remembers which pair is showing and which are joined.
const TEAR = Array.from({ length: 23 }, (_, i) => [50 + (i % 2 ? 1.7 : -1.7) + Math.sin(i * 2.1) * 0.7, i / 22 * 100].map(n => n.toFixed(2) + '%').join(' ')).join(',');
const CLIP = { l: `polygon(0 0,${TEAR},0 100%)`, r: `polygon(100% 0,${TEAR},100% 100%)` };
// A drawn singer, with one of three hairstyles.
function singer(h, bg, ink, hot, skin) {
  const hair = [`<g fill="${ink}"><circle cx="100" cy="52" r="42"/><circle cx="62" cy="70" r="30"/><circle cx="138" cy="70" r="30"/><circle cx="54" cy="104" r="24"/><circle cx="146" cy="104" r="24"/></g>`, `<path fill="${ink}" d="M48 160C36 60 58 22 100 22s64 38 52 138q-52 14-104 0Z"/>`, `<path fill="${ink}" d="M60 92C52 40 74 24 104 24s44 24 36 68Z"/>`][h];
  const top = [`<path fill="${ink}" d="M64 84c8-26 64-30 72 0-20-14-52-14-72 0Z"/>`, `<path fill="${ink}" d="M64 96c2-34 40-42 72 0-6-46-66-54-72 0Z"/>`, `<path fill="${hot}" d="M50 72q50-24 100 0l-6 9q-44-16-88 0Z"/><path fill="${hot}" d="M62 66q2-46 38-46t38 46q-38-14-76 0Z"/>`][h];
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="${bg}"/>${hair}<path fill="${hot}" d="M12 200q8-40 66-46l22 12 22-12q58 6 66 46Z"/><path fill="${skin}" d="M84 130h32v26l-16 14-16-14Z"/><path fill="${ink}" opacity=".25" d="M84 138q16 14 32 0v8q-16 14-32 0Z"/><path fill="${skin}" d="M64 86c0-26 16-36 36-36s36 10 36 36c0 34-18 58-36 58s-36-24-36-58Z"/>${top}<g fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"><path d="M75 96q8 7 16 0M109 96q8 7 16 0M100 98l-4 14h7"/></g><ellipse cx="101" cy="126" rx="9" ry="6.5" fill="${ink}"/><g transform="rotate(24 124 146)"><rect x="118" y="142" width="12" height="52" rx="5" fill="${ink}"/><circle cx="124" cy="138" r="14" fill="${ink}"/><path d="M112 134h24M111 141h26" stroke="${bg}" stroke-width="2"/></g></svg>`;
}
const hairOf = name => [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 3;
// Breaks a title into at most four lines, keeping short words together.
function lines(title) {
  let out = title.replace(/\s*\(.*\)$/, '').split(/\s+/);
  const limit = Math.max(6, ...out.map(w => w.length));
  for (let max = limit; out.length > 4 || max === limit; max += 2) { const next = []; for (const w of out) { const l = next.length - 1; if (l >= 0 && (next[l] + ' ' + w).length <= max) next[l] += ' ' + w; else next.push(w); } out = next; if (out.length <= 4) break; }
  return out;
}
const half = (t, side) => { const L = side === 'l'; return `<div class="half ${side}"><div style="clip-path:${CLIP[side]}"><div class="post ${side}">${L ? singer(t.h1, '#1c2a94', '#0c1454', '#ff7fae', '#ffb7d0') : singer(t.h2, '#ffd640', '#1c2a94', '#f2452f', '#fff')}<div class="ti">${t.lines.map(x => `<i style="font-size:${Math.min(27, 90 / (x.length * 0.82)).toFixed(1)}cqw">${esc(x)}</i>`).join('')}</div><div class="by">${esc(t.by)}</div></div></div></div>`; };
const pairOf = id => (S.pair[id] ||= { at: 0, joined: new Set() });

// Gets a person and compare(person), and returns the reveal's HTML. slide() makes the halves move.
function revealView(p, r) {
  const st = pairOf(p.id); if (st.at >= r.songs.length) st.at = 0;
  const s = r.songs[st.at], on = st.joined.has(s ? s.id : 'mash'), last = t => t.split(' ').pop(), [a, b] = r.mash;
  const t = s ? { h1: hairOf(s.artist), h2: hairOf(s.artist), lines: lines(s.name), by: s.artist } : a && b && { h1: hairOf(a.artist), h2: (hairOf(a.artist) + 1) % 3, lines: [...lines(a.name).slice(0, 2), last(b.name.replace(/\s*\(.*\)$/, ''))], by: `${a.artist} × ${b.artist}` };
  const more = r.songs.length - 1;
  const head = !on ? (s ? [`${p.name}’s half is here`, 'Slide it in.'] : ['No match yet', 'Slide them together anyway.']) : s ? ['You both love this', `${s.name} by ${s.artist}. ${scores(s, p.name)}.`] : ['You just made a band', `Half your ${a.name}, half ${p.name}’s ${b.name}.`];
  return `<h1 class="big" id="head">${esc(head[0])}</h1><p style="margin-top:6px">${esc(head[1])}</p>
    ${t ? `<div class="table${on ? ' done' : ''}" id="table" data-key="${esc(s ? s.id : 'mash')}">${half(t, 'l')}${half(t, 'r')}</div>` : ''}
    ${!on ? btn('join', 'Or tap to join them') : more > 0 ? btn('pair', `Next pair (${more} more)`, 'go', p.id) : ''}
    ${on && r.artists.length ? `<h2 style="margin-top:28px">Artists you share</h2>${r.artists.slice(0, 5).map(x => `<div class="item"><p>${esc(x.name)}</p>${x.you.length ? `<p class="mute">You: ${esc(x.you.join(', '))}</p>` : ''}${x.them.length ? `<p class="mute">${p.name}: ${esc(x.them.join(', '))}</p>` : ''}</div>`).join('')}` : ''}
    ${on ? `<p class="mute" style="margin-top:18px">Musical similarity: ${r.similarity}%. It measures how much your picks overlap, and nothing else about you two.</p>` : ''}`;
}
let join = () => {};
function slide(table) {
  const l = table.querySelector('.half.l'), r = table.querySelector('.half.r'), id = cur.arg; let x = 62, y = 32, from = null, done = false;
  const put = () => { const k = done ? 0 : Math.min(1, Math.hypot(x, y) / 75); l.style.transform = `translateX(${-20 * k}px) rotate(${-4 * k}deg)`; r.style.transform = done ? '' : `translate(${x}px,${y}px) rotate(${7 * k}deg)`; };
  put();
  join = () => {
    if (done) return; done = true; table.classList.remove('drag'); put(); if (navigator.vibrate) navigator.vibrate(20);
    setTimeout(() => { if (!table.isConnected) return; pairOf(id).joined.add(table.dataset.key); render(true); $('#table').classList.add('pop'); say($('#head').textContent + '. ' + $('#head').nextElementSibling.textContent); }, 330);
  };
  table.onpointerdown = e => { if (done || !e.isPrimary) return; from = [e.clientX - x, e.clientY - y]; table.setPointerCapture(e.pointerId); table.classList.add('drag'); };
  table.onpointermove = e => { if (!from || done) return; x = Math.max(-10, Math.min(90, e.clientX - from[0])); y = Math.max(-60, Math.min(70, e.clientY - from[1])); put(); if (Math.hypot(x, y) < 14) join(); };
  table.onpointerup = table.onpointercancel = () => { from = null; table.classList.remove('drag'); if (!done && Math.hypot(x, y) < 38) join(); };
}

// ── Screens ────────────────────────────────────────────────────
const btn = (act, text, kind = '', arg = '') => `<button class="btn ${kind}" data-act="${act}" data-arg="${esc(arg)}">${text}</button>`;
const link = (act, text, arg = '') => `<button class="link" data-act="${act}" data-arg="${esc(arg)}">${text}</button>`;
const back = '<button class="link back" data-act="back">← Back</button>';
const face = p => p.face ? `<img class="face" src="${p.face}" alt="">` : `<span class="face" aria-hidden="true" style="display:grid;place-items:center;font:italic 30px var(--serif);color:#fafaf7;background:${TINTS[p.name.length % 8]}">${p.name[0]}</span>`;
const REACT = [['repeat', 'On repeat'], ['like', 'I like it'], ['knew', 'Already loved it'], ['no', 'Not for me']];
const OPENERS = ['I bet we’re musical twins.', 'I bet we have nothing in common.', 'Let’s find our rarest song in common.'];
const headline = p => pairOf(p.id).joined.size ? 'See what you share' : `${p.name}’s half is waiting`; // the song itself stays a surprise

const SCREENS = {
  welcome: () => `<p class="logo">Sonar</p><div class="mid"><h1 style="font-size:56px;line-height:1">Find the songs you both love.</h1><p class="mute" style="font-size:17px;margin-top:16px">Swipe through music, compare with a friend, and see what you share.</p></div>
    ${btn('start', 'Start swiping', 'go')}<p class="mute" style="margin-top:14px;font-size:14px">This is a demo. The songs are real, the people are invented, and nothing you do here is saved.</p>`,

  deck() {
    const done = S.answers.length - S.start, n = loves().length;
    if (done < S.goal && !S.next) S.next = nextCard();
    const s = done < S.goal ? S.next : null;
    if (!s) {
      const top = learn().top.slice(0, 3), all = S.answers.length >= SONGS.size;
      return `<div class="mid"><h1 style="font-size:46px">${ready() ? `${n} songs you love.` : all ? 'That’s every song.' : 'Still getting to know you.'}</h1><p class="mute" style="font-size:17px;margin-top:12px">${all ? `You’ve been through all ${SONGS.size} songs in this demo. Reload the page to start over.` : ready() ? (top.length ? `So far you lean toward ${esc(top.join(', '))}. Every answer changes what comes next.` : 'You like a bit of everything so far.') : `Love ${NEED - n} more and you can compare with a friend.`}</p></div>
        ${ready() ? btn('tab', 'See your friends', 'go', 'friends') : ''}<div style="height:10px"></div>${all ? '' : btn('more', 'Keep swiping', ready() ? '' : 'go')}`;
    }
    const ph = s.a.photo, tint = TINTS[[...s.group].reduce((x, c) => x + c.charCodeAt(0), 0) % TINTS.length];
    return `<div class="row" style="justify-content:space-between"><h2 style="font:600 16px 'DM Sans',sans-serif">Song ${done + 1} of ${S.goal}</h2><span class="mute">${ready() ? `${n} loved` : `${n} of ${NEED} loved`}</span></div>
      <div class="bar"><i style="width:${done / S.goal * 100}%"></i></div>
      <div class="stage"><div class="under"></div><div class="song" id="song">
        <div class="art" style="background:${tint}">${ph ? `<img src="${ph.src}" alt="${esc(s.artist)}"${ph.pos ? ` style="object-position:${ph.pos}"` : ''} draggable="false">` : `<b aria-hidden="true" class="${s.artist.length > 14 ? 'long' : ''}">${esc(s.artist)}</b>`}
          ${ph ? `<a class="credit" draggable="false" href="${esc(ph.page)}" target="_blank" rel="noopener">Photo: ${esc(ph.by)}, ${esc(ph.lic)}, cropped</a>` : ''}<div class="dial" id="dial" hidden></div></div>
        <div class="name"><h2 class="${s.name.length > 30 ? 'long' : ''}">${esc(s.name)}</h2><p>${esc(s.artist)}</p>${s.why ? `<p class="why">${esc(s.why)}</p>` : ''}</div>
        <span class="flag" id="fNo" aria-hidden="true">Not me</span><span class="flag" id="fUp" aria-hidden="true">Don’t know it</span></div></div>
      ${S.rating ? `<div class="nums">${FEEL.slice(1).map((f, i) => `<button data-act="answer" data-arg="${i + 1}" aria-label="${i + 1} out of 10. ${f}">${i + 1}</button>`).join('')}</div>`
        : `<div class="keys">${btn('answer', 'Not me', '', 'no')}${btn('answer', 'Don’t know it', 'wide', 'unknown')}${btn('answer', 'Like', 'go', 'like')}</div>`}
      ${done < 3 && !S.rating ? '<p class="mute hint">Slide the card right and hold to say how much you love it. Left is not me, up is don’t know it.</p>' : ''}
      <div class="foot">${link('rating', S.rating ? 'Back to buttons' : 'Rate 1 to 10')}${done ? link('undo', 'Undo') : ''}${ready() ? link('tab', 'See friends', 'friends') : ''}</div>`;
  },

  friends: () => `<h1>${S.me.name ? `Hi, ${esc(S.me.name)}` : 'Friends'}</h1>
    ${ready() ? '<p class="mute" style="margin:8px 0 20px">See what you share, then swap a song.</p>' : `<div class="card" style="margin:18px 0 26px"><h2>Pick some music first</h2><p class="mute" style="margin:6px 0 16px">Love ${NEED - loves().length} more songs and you can compare.</p>${btn('tab', 'Swipe songs', 'go', 'deck')}</div>`}
    ${FRIENDS.map(id => { const p = PEOPLE[id], w = S.swaps.filter(x => x.with === id), wait = w.some(x => !x.mine && !x.reaction), hot = S.news.has(id); return `<button class="card tap row" style="margin-bottom:10px" data-act="person" data-arg="${id}">${face(p)}<span class="grow"><span class="row" style="gap:8px"><h2>${p.name}</h2><span class="tag">sample</span></span><span class="mute${hot ? ' gold' : ''}" style="display:block${hot ? ';color:var(--gold)' : ''}">${hot && !wait ? 'Rated your song' : wait ? 'Sent you a song' : ready() ? esc(headline(p)) : 'Waiting for your picks'}</span></span>${hot ? '<span class="dot"></span>' : ''}</button>`; }).join('')}
    <div style="height:8px"></div>${btn('go', 'Invite a friend', ready() ? 'go' : '', 'invite')}`,

  invite: () => `${back}<h1>Pick an opener</h1><div class="chips" style="margin-top:16px">${OPENERS.map((o, i) => `<button class="chip" data-act="opener" data-arg="${i}" aria-pressed="${i === S.opener}">${o}</button>`).join('')}</div>
    <div class="card" style="margin:20px 0"><p class="mute">Your friend gets</p><p style="margin-top:6px">${OPENERS[S.opener]} Pick your music and see what we share.</p></div>
    <p class="mute">In the app this comes with your link. Your friend picks music in their browser, with nothing to install, and you both see what you have in common.</p>
    <p class="mute" style="margin-top:12px">Songs you rated low stay private.</p><div style="height:20px"></div>${btn('back', 'Got it', 'go')}`,

  person(id) {
    const p = PEOPLE[id], list = S.swaps.filter(x => x.with === id).reverse(), r = ready() && compare(p);
    return `${back}${p.friend ? `<div class="row">${face(p)}<div class="grow"><h2>You + ${p.name}</h2><span class="tag">sample friend, invented</span></div></div>`
      : `<div class="row"><img class="face" style="width:92px;height:92px" src="${p.face}" alt=""><div class="grow"><h1>${p.name}</h1><p class="mute">${p.city}</p><span class="tag">sample person, invented</span></div></div><p style="margin-top:14px">${p.bio}</p>`}
      ${r ? revealView(p, r) : `<h1 style="margin-top:22px">Your turn to pick music</h1><p class="mute" style="margin:8px 0 18px">Swipe through some songs and the two of you can compare.</p>${btn('tab', 'Swipe songs', 'go', 'deck')}`}
      ${p.pics ? `<h2 style="margin:28px 0 12px">Photos</h2><div class="pics">${p.pics.map(x => `<img src="${x}" alt="" loading="lazy">`).join('')}</div>` : ''}
      <h2 style="margin:30px 0 4px">${p.friend || list.length ? 'Songs between you' : `Say hi with a song`}</h2>${p.friend || list.length ? '' : `<p class="mute">No opening line needed. Send ${p.name} something you love.</p>`}
      ${ready() ? `<div style="height:12px"></div>${btn('go', `Send ${p.name} a song`, 'go', 'swap:' + id)}` : ''}
      ${list.map(x => { const s = SONGS.get(x.song), q = encodeURIComponent(s.name + ' ' + s.artist); return `<div class="card${!x.mine && !x.reaction ? ' hot' : ''}" style="margin-top:12px"><p class="mute">${x.mine ? `You sent ${p.name}` : `${p.name} sent you`}</p><h2 style="margin-top:3px">${esc(s.name)}</h2><p class="mute">${esc(s.artist)}</p>${x.note ? `<p style="margin-top:10px">“${esc(x.note)}”</p>` : ''}
        ${x.mine ? `<p class="mute"${x.reaction ? ' style="color:var(--gold);font-weight:600;margin-top:12px"' : ' style="margin-top:12px"'}>${x.reaction ? `${p.name} gave it ${x.reaction}` : `Waiting to hear what ${p.name} thinks`}</p>`
          : `<div class="chips" style="margin-top:14px"><a class="chip" style="text-decoration:none;color:inherit" href="https://music.apple.com/us/search?term=${q}" target="_blank" rel="noopener">Apple Music</a><a class="chip" style="text-decoration:none;color:inherit" href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener">Spotify</a></div><p class="mute" style="margin:14px 0 8px">${x.reaction ? 'You said' : `Give it a listen, then tell ${p.name}`}</p><div class="chips">${REACT.map(([k, t]) => `<button class="chip" data-act="react" data-arg="${x.id}:${k}" aria-pressed="${x.reaction === k}">${t}</button>`).join('')}</div>`}</div>`; }).join('')}`;
  },

  swap(arg) {
    const [id, song] = [arg.split(':')[0], arg.split(':').slice(1).join(':')], p = PEOPLE[id];
    if (song) { const s = SONGS.get(song); return `${back}<p class="mute">You’re sending</p><h1 style="margin:4px 0">${esc(s.name)}</h1><p class="mute" style="font-size:18px">${esc(s.artist)}</p><label for="note">Why this one? (optional)</label><textarea class="field" id="note" maxlength="140"></textarea><div style="height:18px"></div>${btn('send', `Send to ${p.name}`, 'go', arg)}`; }
    const sent = new Set(S.swaps.filter(x => x.with === id).map(x => x.song)), list = loves().filter(a => !p.likes.has(a.id) && !sent.has(a.id)).reverse();
    return `${back}<h1>What should ${p.name} hear?</h1><p class="mute" style="margin:8px 0 10px">Songs you love that aren’t on ${p.name}’s list.</p>${list.map(a => { const s = SONGS.get(a.id); return `<button class="item" style="width:100%" data-act="go" data-arg="${esc(`swap:${id}:${a.id}`)}"><h3>${esc(s.name)}</h3><span class="mute">${esc(s.artist)}</span></button>`; }).join('') || `<p style="margin:14px 0 20px">Swipe a few more songs first, and they’ll show up here.</p>${btn('tab', 'Swipe songs', 'go', 'deck')}`}`;
  },

  discover: () => `<h1>New people</h1><p class="mute" style="margin:8px 0 14px">People you don’t know yet, who love what you love.</p><p style="margin-bottom:18px"><span class="tag" style="color:var(--lilac)">Preview: opens after friends</span></p>
    ${ready() ? OTHERS.map(id => ({ id, p: PEOPLE[id], r: compare(PEOPLE[id]) })).sort((x, y) => y.r.similarity - x.r.similarity).map(({ id, p, r }) => `<button class="card tap row" style="margin-bottom:10px;align-items:flex-start" data-act="person" data-arg="${id}">${face(p)}<span class="grow"><span class="row" style="gap:8px"><h2>${p.name}</h2><span class="tag">sample</span></span><span style="display:block">${r.songs.length ? `${r.songs.length} ${r.songs.length === 1 ? 'song' : 'songs'} you both love` : r.artists.length ? `You both listen to ${esc(r.artists[0].name)}` : 'Different worlds, so far'}</span><span class="mute" style="display:block">Musical similarity ${r.similarity}%</span></span></button>`).join('')
      : `<div class="card"><h2>Pick some music first</h2><p class="mute" style="margin:6px 0 16px">Love ${NEED - loves().length} more songs to see who shares them.</p>${btn('tab', 'Swipe songs', 'go', 'deck')}</div>`}`,

  you() {
    const l = loves().slice().reverse(), L = learn(), top = L.top.slice(0, 4), m = S.me;
    return `<div class="row" style="justify-content:space-between"><h1 class="grow">${esc(m.name || 'Your music')}</h1>${link('go', 'Edit profile', 'edit')}</div>
      ${m.bio ? `<p style="margin-top:8px">${esc(m.bio)}</p>` : ''}${m.tags.length ? `<div class="chips" style="margin-top:12px">${m.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
      ${top.length ? `<h2 style="margin:26px 0 4px">You lean toward</h2>${top.map(g => `<div style="margin-top:12px"><p>${esc(g)}</p><div class="taste"><i style="width:${Math.round(Math.min(1, 0.15 + L.group(g)) * 100)}%"></i></div></div>`).join('')}` : ''}
      <h2 style="margin:28px 0 4px">${l.length ? `${l.length} ${l.length === 1 ? 'song' : 'songs'} you love` : 'No songs yet'}</h2>
      ${l.slice(0, 8).map(a => { const s = SONGS.get(a.id); return `<div class="item row"><div class="grow"><p>${esc(s.name)}</p><p class="mute">${esc(s.artist)}</p></div><span class="gold">${a.v === 'like' ? 'Liked' : a.v}</span></div>`; }).join('')}
      ${l.length > 8 ? `<p class="mute" style="margin-top:10px">and ${l.length - 8} more</p>` : ''}<div style="height:16px"></div>${btn('tab', l.length ? 'Swipe more songs' : 'Start swiping', '', 'deck')}
      <h2 style="margin:34px 0 12px">Advanced</h2>
      <button class="card tap" data-act="go" data-arg="history"><span class="tag">coming later</span><h3 style="margin-top:8px">Add your Spotify history file</h3><span class="mute">For people who want to go deeper. Sonar works without it.</span></button>
      <p class="mute" style="margin-top:22px">Also planned for later: a map, listening parties and group chats.</p>`;
  },

  history: () => `${back}<span class="tag" style="align-self:flex-start">Advanced, coming later</span><h1 style="margin-top:12px">Your whole listening history, if you want it.</h1>
    <p class="mute" style="font-size:16px;margin-top:12px">Spotify will send you a copy of everything you’ve streamed if you ask for it. We’d like to let you add that file to Sonar.</p>
    <h2 style="margin:26px 0 4px">What it could add</h2>${['Songs you loved years ago and forgot', 'How your taste has changed over time', 'More to compare with a friend, without more swiping'].map(t => `<p class="item">${t}</p>`).join('')}
    <h2 style="margin:26px 0 6px">Why it isn’t here yet</h2><p class="mute">The file can take days to arrive, and we want to be sure the streaming services’ rules allow it first. It will always be optional. Your swipes are enough.</p>
    <div style="height:22px"></div>${btn('tab', 'Keep swiping instead', 'go', 'deck')}`,

  edit: () => `${back}<h1>Edit profile</h1><form id="edit" novalidate><label for="eName">Name</label><input class="field" id="eName" maxlength="40" autocomplete="off" value="${esc(S.me.name)}">
    <label for="eBio">About you</label><textarea class="field" id="eBio" maxlength="140">${esc(S.me.bio)}</textarea>
    <label for="eTags">Tags, separated by commas</label><input class="field" id="eTags" maxlength="120" autocomplete="off" placeholder="vinyl, late nights, front row" value="${esc(S.me.tags.join(', '))}"><p class="mute" style="margin-top:7px">Up to 5. This stays in the demo and is gone when you reload.</p>
    <div style="height:20px"></div><button class="btn go">Save</button><div style="height:10px"></div>${btn('back', 'Cancel').replace('<button', '<button type="button"')}</form>`,
};

// ── Moving around ──────────────────────────────────────────────
// On its own page the browser's back button works. Inside the landing page's phone it must not, or it would hijack that page's history.
const ALONE = window.top === window.self, stack = [];
let cur = { v: 'welcome', arg: '' };
const TABS = [['deck', 'Songs', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'], ['friends', 'Friends', '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 .6 4 3 4 6"/>'], ['discover', 'New people', '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'], ['you', 'You', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>']];
const tabOf = () => ({ invite: 'friends', edit: 'you', history: 'you' })[cur.v] || (cur.v === 'person' || cur.v === 'swap' ? (PEOPLE[cur.arg.split(':')[0]].friend ? 'friends' : 'discover') : cur.v);
function drawNav() { nav.hidden = cur.v === 'welcome'; nav.innerHTML = TABS.map(([v, t, d]) => `<button data-act="tab" data-arg="${v}"${tabOf() === v ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${t}${v === 'friends' && S.news.size && ready() ? '<span class="dot"></span>' : ''}</button>`).join(''); }
function render(keep) {
  const y = view.scrollTop; view.innerHTML = SCREENS[cur.v](cur.arg); view.className = cur.v === 'deck' && $('#song') ? 'fixed' : '';
  if (keep) { view.scrollTop = y; } else view.scrollTop = 0;
  if ($('#song')) hold($('#song')); if ($('#table:not(.done)')) slide($('#table'));
  $('.phone').classList.toggle('halves', cur.v === 'person' || cur.v === 'swap'); drawNav();
}
function open(v, arg = '') { if (ALONE) { cur = { v, arg }; history.pushState(cur, ''); } else { stack.push(cur); cur = { v, arg }; } arrive(); }
function arrive() { if (cur.v === 'person') S.news.delete(cur.arg); render(); const h = view.querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
// The browser goes back a moment after it's asked, so a double tap would go back twice.
let leaving = 0;
const rewind = n => { if (Date.now() - leaving < 500) return; leaving = Date.now(); history.go(-n); };
const goBack = () => { if (ALONE) rewind(1); else { cur = stack.pop() || cur; arrive(); } };
if (ALONE) { history.replaceState(cur, ''); addEventListener('popstate', e => { if (e.state && SCREENS[e.state.v]) { cur = e.state; arrive(); } }); }

// ── Taps ───────────────────────────────────────────────────────
function answer(v) { if (!S.next) return; S.answers.push({ id: S.next.id, v }); S.next = null; S.rating = false; render(); if (S.next) { say(`${S.next.name} by ${S.next.artist}`); const n = ARTISTS[(S.answers.length * 7) % ARTISTS.length]; if (n.photo) new Image().src = n.photo.src; } }
const ACT = {
  start: () => open('deck'), tab: v => { if (cur.v !== v) open(v); }, back: goBack, person: id => open('person', id),
  go: a => { const i = a.indexOf(':'); i < 0 ? open(a) : open(a.slice(0, i), a.slice(i + 1)); },
  answer: v => answer(/^\d+$/.test(v) ? +v : v), rating: () => { S.rating = !S.rating; render(); ($('.nums button') || $('[data-act=rating]')).focus(); },
  undo: () => { const a = S.answers.pop(); if (a) { S.next = { ...SONGS.get(a.id), why: '' }; if (S.answers.length < S.start) S.start = S.answers.length; render(); } },
  more: () => { S.start = S.answers.length; S.goal = MORE; render(); },
  join: () => join(), pair: id => { const st = pairOf(id), n = compare(PEOPLE[id]).songs.length; st.at = (st.at + 1) % n; render(); $('#head').tabIndex = -1; $('#head').focus({ preventScroll: true }); },
  opener: i => { S.opener = +i; render(true); $(`[data-act=opener][data-arg="${i}"]`).focus(); },
  react: a => { const [id, k] = a.split(':'); S.swaps.find(x => x.id === +id).reaction = k; render(true); $(`[data-arg="${a}"]`).focus(); },
  send: a => {
    if (Date.now() - leaving < 500) return;
    const i = a.indexOf(':'), id = a.slice(0, i), song = a.slice(i + 1), x = { id: S.swaps.length, with: id, mine: true, song, note: $('#note').value.trim(), reaction: null }, p = PEOPLE[id];
    S.swaps.push(x);
    if (ALONE) { rewind(2); } else { stack.pop(); cur = stack.pop(); arrive(); }
    say(`Sent to ${p.name}`);
    // Sample people answer after a few seconds, to show what a reply feels like.
    setTimeout(() => {
      x.reaction = x.id % 2 ? 9 : 8; say(`${p.name} rated your song`);
      if (!p.friend && !S.swaps.some(y => y.with === id && !y.mine)) S.swaps.push({ id: S.swaps.length, with: id, mine: false, song: p.gift[0], note: p.gift[1], reaction: null });
      if (cur.v === 'person' && cur.arg === id) render(true); else { if (p.friend) S.news.add(id); drawNav(); if (cur.v === 'friends') render(true); }
    }, 4000);
  },
};
// While a swiped card is still leaving, its buttons wait, so the next song isn't answered unseen.
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && $('.song.fly') && /^(answer|undo|rating)$/.test(b.dataset.act)) return; if (b) ACT[b.dataset.act](b.dataset.arg); });
document.addEventListener('submit', e => { e.preventDefault(); S.me = { name: $('#eName').value.trim(), bio: $('#eBio').value.trim(), tags: [...new Set($('#eTags').value.split(',').map(t => t.trim()).filter(Boolean))].slice(0, 5) }; goBack(); });

// ── The song card and its love dial ────────────────────────────
// Left: not me. Up: don't know it. A quick flick right: like. Slide right and hold: 1 to 10.
function hold(card) {
  let from = null, level = 0, seen = [], dx = 0, dy = 0;
  const dial = $('#dial'), no = $('#fNo'), up = $('#fUp');
  const setLevel = n => {
    if (n === level) return; level = n; dial.hidden = !n; card.style.borderColor = n ? 'var(--gold)' : ''; if (!n) return;
    if (navigator.vibrate) navigator.vibrate(n === 10 ? 20 : 6);
    const dots = Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (1 - i / 9), on = i < n; return `<circle cx="${131 + Math.cos(a) * 116}" cy="${131 - Math.sin(a) * 116}" r="${on ? 8.5 + i * 0.45 : 5.5}" fill="${on ? '#d3a946' : '#4a4a5e'}"/>`; }).join('');
    dial.innerHTML = `<svg viewBox="0 0 262 152">${dots}<text x="131" y="140" text-anchor="middle" fill="#fafaf7" font-size="94" style="font-family:var(--serif)">${n}</text></svg><p>${FEEL[n]}</p>`;
  };
  const place = (x, y, r) => { card.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; };
  const settle = () => { from = null; card.classList.add('home'); place(0, 0, 0); no.style.opacity = up.style.opacity = 0; setLevel(0); };
  const leave = (v, x, y) => { from = null; card.onpointerdown = null; card.classList.remove('home'); card.classList.add('fly'); place(x, y, x / 30); setTimeout(() => answer(v), 210); };
  card.onpointerdown = e => { if (e.button || !e.isPrimary) return; const credit = e.target.closest('a'); const box = view.getBoundingClientRect(); from = { credit, x: e.clientX, y: e.clientY, room: Math.max(110, box.right - e.clientX - 14) }; dx = dy = 0; seen = [[e.timeStamp, e.clientX, e.clientY]]; card.classList.remove('home'); card.setPointerCapture(e.pointerId); };
  card.onpointermove = e => {
    if (!from) return; dx = e.clientX - from.x; dy = Math.min(0, e.clientY - from.y); seen.push([e.timeStamp, e.clientX, e.clientY]); seen = seen.filter(p => e.timeStamp - p[0] < 90);
    const right = dx > -dy; setLevel(right && dx > 32 ? Math.min(10, 1 + Math.floor((dx - 32) / (from.room - 32) * 9.99)) : 0);
    const sx = dx > 0 ? dx * 0.3 : dx; place(sx, right ? 0 : dy, sx / 30); // drifts slowly to the right, so the dial stays in view
    no.style.opacity = dx < 0 && -dx > -dy ? Math.min(1, -dx / 90) : 0; up.style.opacity = -dy > Math.abs(dx) ? Math.min(1, -dy / 80) : 0;
  };
  card.onpointerup = e => {
    if (!from) return; const a = seen[0], t = Math.max(16, e.timeStamp - a[0]), vx = (e.clientX - a[1]) / t * 1000, vy = (e.clientY - a[2]) / t * 1000, right = dx > 0 && dx > -dy, high = !right && -dy > Math.abs(dx);
    if (right && dx > 32) return leave(vx > 450 ? 'like' : level || 'like', 460, 0);
    if (high && (dy < -100 || (dy < -30 && vy < -700))) return leave('unknown', 0, -720);
    if (!right && !high && (dx < -95 || (dx < -30 && vx < -700))) return leave('no', -520, 0);
    // The card holds on to the pointer, so a plain tap on the photo credit opens it from here.
    if (from.credit && Math.hypot(dx, dy) < 6) from.credit.click();
    settle();
  };
  card.onpointercancel = settle;
}
render();
})();
