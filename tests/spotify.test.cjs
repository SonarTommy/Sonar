// Runs demo.html in Chromium with Spotify replaced by mocked responses.
// Needs Node 22+ and Playwright. Run from the repo root:
//   NODE_PATH="$(npm root -g)" node --test tests/spotify.test.cjs
const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'http://127.0.0.1:8000';
const DEMO = ORIGIN + '/demo.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };

const link = (kind, id) => ({ spotify: `https://open.spotify.com/${kind}/${id}` });
const art = [{ url: 'https://i.scdn.co/image/big' }, { url: 'https://i.scdn.co/image/small' }];
const track = (id, name) => ({ name, artists: [{ name: 'Artist A' }, { name: 'Artist B' }], album: { images: art }, external_urls: link('track', id) });
const ARTISTS = { items: [{ name: 'Real Artist', images: art, external_urls: link('artist', '1') }, { name: '<img src=x onerror="window.hacked=1">', images: [], external_urls: link('artist', '2') }] };
const TRACKS = { items: [track('t1', 'Real Track')] };
const RECENT = { items: [{ track: track('t2', 'Recent Track'), played_at: '2026-12-29T22:15:00Z' }, { track: { name: 'Local File', is_local: true, artists: [], album: { images: [] }, external_urls: {} }, played_at: '2026-12-29T22:00:00Z' }] };

let server, browser, context, page, mock, seen, pageErrors;

before(async () => {
  server = http.createServer((req, res) => {
    let name = new URL(req.url, ORIGIN).pathname;
    if (name === '/') name = '/index.html';
    if (name === '/demo') name = '/demo.html'; // Netlify serves both
    const file = path.join(ROOT, path.normalize(name));
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise((ok, no) => server.once('error', no).listen(8000, '127.0.0.1', ok));
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

beforeEach(async () => {
  mock = { clientId: 'test-client', answer: 'approve', token: [200, { access_token: 'mock-token' }], artists: [200, ARTISTS], tracks: [200, TRACKS], recent: [200, RECENT] };
  seen = { authorize: [], token: [], api: [], other: [] };
  pageErrors = [];
  context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization' };
  const json = (route, [status, body]) => status === 0 ? route.abort() : route.fulfill({ status, headers: cors, json: body });

  // Playwright uses the last matching route, so the catch-all comes first.
  await context.route(u => u.origin !== ORIGIN, route => {
    const url = route.request().url();
    if (url.includes('spotify')) seen.other.push(url);
    return route.fulfill({ status: 200, body: '' });
  });
  await context.route('**/spotify-config.js', async route => {
    const real = fs.readFileSync(path.join(ROOT, 'spotify-config.js'), 'utf8');
    const extra = mock.clientId === null ? '' : `\nwindow.SONAR_SPOTIFY_CLIENT_ID=${JSON.stringify(mock.clientId)};`;
    return route.fulfill({ contentType: 'text/javascript', body: real + extra });
  });
  await context.route('https://accounts.spotify.com/authorize?**', route => {
    const q = Object.fromEntries(new URL(route.request().url()).searchParams);
    seen.authorize.push(q);
    const back = new URLSearchParams(mock.answer === 'approve' ? { code: 'mock-code' } : { error: mock.answer });
    back.set('state', mock.state ?? q.state);
    return route.fulfill({ status: 302, headers: { location: `${q.redirect_uri}?${back}` } });
  });
  await context.route('https://accounts.spotify.com/api/token', route => {
    seen.token.push(Object.fromEntries(new URLSearchParams(route.request().postData())));
    return json(route, mock.token);
  });
  await context.route('https://api.spotify.com/v1/**', route => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    seen.api.push({ path: url.pathname, auth: request.headers().authorization });
    return json(route, url.pathname.endsWith('/artists') ? mock.artists : url.pathname.endsWith('/tracks') ? mock.tracks : mock.recent);
  });
  page = await context.newPage();
  page.on('pageerror', e => pageErrors.push(e.message));
});
afterEach(async () => {
  await context.close();
  assert.deepEqual(pageErrors, []);
});

const clickSpotify = async (target = page) => target.getByRole('button', { name: 'continue with Spotify' }).click();
const visible = selector => page.locator(selector).waitFor({ state: 'visible' });
const noSpotifyCalls = () => assert.deepEqual(seen, { authorize: [], token: [], api: [], other: [] });

test('shipped settings hold no Client ID, so the scripted demo runs to its end', async () => {
  mock.clientId = null;
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#ob-spotify');
  await visible('#ob-perms');
  await page.locator('#ob-perms button').click();
  await visible('#ob-building');
  await visible('#sc-card');
  noSpotifyCalls();
});

test('Apple Music stays scripted even with a Client ID', async () => {
  await page.goto(DEMO);
  await page.getByRole('button', { name: 'continue with Apple Music' }).click();
  await visible('#ob-spotify');
  noSpotifyCalls();
});

test('an address that is not listed stays scripted', async () => {
  await context.addInitScript(() => Object.defineProperty(window, 'SONAR_SPOTIFY_REDIRECT_URIS', { get: () => [], set() {} }));
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#ob-spotify');
  noSpotifyCalls();
});

test('sign-in uses PKCE and shows the person\'s own listening', async () => {
  await page.goto(ORIGIN + '/demo');
  await clickSpotify();
  await visible('#sp-results');

  const [auth] = seen.authorize, [token] = seen.token;
  assert.equal(auth.client_id, 'test-client');
  assert.equal(auth.response_type, 'code');
  assert.equal(auth.redirect_uri, DEMO);
  assert.equal(auth.scope, 'user-top-read user-read-recently-played');
  assert.equal(auth.code_challenge_method, 'S256');
  assert.match(token.code_verifier, /^[A-Za-z0-9_-]{43,128}$/);
  assert.equal(createHash('sha256').update(token.code_verifier).digest('base64url'), auth.code_challenge);
  assert.deepEqual({ ...token, code_verifier: '' }, { grant_type: 'authorization_code', code: 'mock-code', redirect_uri: DEMO, client_id: 'test-client', code_verifier: '' });
  assert.deepEqual(seen.api.map(c => c.path).sort(), ['/v1/me/player/recently-played', '/v1/me/top/artists', '/v1/me/top/tracks']);
  assert.ok(seen.api.every(c => c.auth === 'Bearer mock-token'));

  assert.match(await page.locator('#sp-artists').innerText(), /Real Artist/);
  assert.match(await page.locator('#sp-tracks').innerText(), /Real Track\s+Artist A, Artist B/);
  assert.match(await page.locator('#sp-recent').innerText(), /Recent Track[\s\S]*Local File/);
  assert.equal(await page.locator('#sp-tracks a').getAttribute('href'), 'https://open.spotify.com/track/t1');
  assert.equal(await page.locator('#sp-recent a').count(), 1);
  assert.equal(await page.evaluate(() => window.hacked), undefined);

  assert.equal(page.url(), DEMO);
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }])), /mock-|verifier|Real/);

  await page.getByRole('button', { name: 'continue', exact: true }).click();
  await visible('#ob-perms');
});

test('from the landing page the whole tab goes to Spotify and comes back', async () => {
  await page.goto(ORIGIN + '/');
  await page.locator('.phone:has(#demoFrame)').scrollIntoViewIfNeeded();
  await clickSpotify(page.frameLocator('#demoFrame'));
  await visible('#sp-results');
  assert.equal(page.url(), DEMO);
});

test('declining plays the scripted demo', async () => {
  mock.answer = 'access_denied';
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#ob-spotify');
  await visible('#ob-perms');
  assert.equal(seen.token.length, 0);
  assert.equal(page.url(), DEMO);
});

test('a reply with the wrong state is refused before the code is used', async () => {
  mock.state = 'forged';
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#sp-error');
  assert.equal(seen.token.length, 0);
});

test('a code that arrives without a sign-in is ignored', async () => {
  await page.goto(DEMO + '?code=stray&state=x');
  await visible('#ob-logo');
  assert.equal(seen.token.length, 0);
  assert.equal(page.url(), DEMO);
});

test('an account that was not added gets a clear message and the sample', async () => {
  mock.artists = mock.tracks = mock.recent = [403, {}];
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#sp-error');
  assert.match(await page.locator('#sp-error-text').innerText(), /only accounts its owner has added/);
  await page.getByRole('button', { name: 'play the sample version' }).click();
  await visible('#ob-spotify');
});

for (const [name, change, message] of [
  ['rejected code', { token: [400, { error: 'invalid_grant' }] }, /couldn't finish/],
  ['no connection', { token: [0] }, /couldn't reach/],
  ['rate limit', { artists: [429, {}], tracks: [429, {}], recent: [429, {}] }, /too many requests/],
]) test(`${name}: explains, and trying again works`, async () => {
  const good = { ...mock };
  Object.assign(mock, change);
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#sp-error');
  assert.match(await page.locator('#sp-error-text').innerText(), message);
  Object.assign(mock, good);
  await page.getByRole('button', { name: 'try again' }).click();
  await visible('#sp-results');
});

test('one failed list and one empty list do not hide the rest', async () => {
  mock.artists = [500, {}];
  mock.recent = [200, { items: [] }];
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#sp-results');
  assert.match(await page.locator('#sp-artists').innerText(), /didn't send this list/);
  assert.match(await page.locator('#sp-recent').innerText(), /nothing played recently/);
  assert.match(await page.locator('#sp-tracks').innerText(), /Real Track/);
});

test('disconnect clears the data and returns to the start', async () => {
  await page.goto(DEMO);
  await clickSpotify();
  await visible('#sp-results');
  await page.getByRole('button', { name: 'disconnect Spotify' }).click();
  await visible('#ob-logo');
  assert.equal(await page.locator('.sp-row').count(), 0);
});
