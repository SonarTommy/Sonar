// ═══════════════════════════════════════════════════════════════
//  SPOTIFY SETTING — paste your app's Client ID between the quotes.
//
//  Empty = the demo plays its scripted animation, as it always has.
//
//  The Client ID is public and safe to commit. The Client SECRET is
//  not: never put it here or anywhere in this repo. Sonar doesn't
//  need it.
// ═══════════════════════════════════════════════════════════════
window.SONAR_SPOTIFY_CLIENT_ID = '';

// Addresses where real sign-in may run. Each one must also be listed,
// character for character, under "Redirect URIs" in the Spotify
// dashboard. On any other address the demo stays scripted.
window.SONAR_SPOTIFY_REDIRECT_URIS = [
  'https://sonarconnect.netlify.app/demo.html',
  'http://127.0.0.1:8000/demo.html'
];
