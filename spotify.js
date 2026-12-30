// Real Spotify sign-in for the onboarding in demo.html.
// Authorization Code with PKCE: no client secret and no server.
//
// The access token and the listening data live only in this page's memory.
// Nothing is saved, so reloading or closing the page forgets both.
(function(){
  var AUTHORIZE_URL='https://accounts.spotify.com/authorize';
  var TOKEN_URL='https://accounts.spotify.com/api/token';
  var API='https://api.spotify.com/v1';
  var SCOPES='user-top-read user-read-recently-played';
  var PENDING_KEY='sonar_spotify_pending';
  var TIMEOUT_MS=15000;

  var run=0; // bumped whenever the person leaves the flow, so late replies are dropped

  function $(id){ return document.getElementById(id); }

  // ── WHERE SIGN-IN MAY RUN ──
  // Resolving against the page turns Netlify's /demo into /demo.html too.
  function redirectUri(){
    return new URL('demo.html',location.href.split(/[?#]/)[0]).href;
  }
  function inForeignFrame(){
    try{ return window.top.location.origin!==location.origin; }catch(e){ return true; }
  }
  function isAvailable(){
    return !!(window.SONAR_SPOTIFY_CLIENT_ID &&
      window.crypto && crypto.subtle &&
      (window.SONAR_SPOTIFY_REDIRECT_URIS||[]).indexOf(redirectUri())!==-1 &&
      !inForeignFrame());
  }

  // ── PKCE ──
  function base64url(bytes){
    return btoa(String.fromCharCode.apply(null,bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function randomString(byteCount){
    return base64url(crypto.getRandomValues(new Uint8Array(byteCount)));
  }

  async function signIn(){
    var verifier=randomString(48); // 64 characters
    var state=randomString(16);
    var digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
    sessionStorage.setItem(PENDING_KEY,JSON.stringify({verifier:verifier,state:state}));
    // Spotify's sign-in page can't be shown inside the landing page's phone
    // frame, so the whole tab goes there and comes back to demo.html.
    window.top.location.assign(AUTHORIZE_URL+'?'+new URLSearchParams({
      client_id:window.SONAR_SPOTIFY_CLIENT_ID,
      response_type:'code',
      redirect_uri:redirectUri(),
      scope:SCOPES,
      state:state,
      code_challenge_method:'S256',
      code_challenge:base64url(new Uint8Array(digest))
    }));
  }

  // ── REQUESTS ──
  function fail(kind){ var e=new Error(kind); e.kind=kind; return e; }

  async function request(url,options){
    var res;
    try{ res=await fetch(url,Object.assign({signal:AbortSignal.timeout(TIMEOUT_MS)},options)); }
    catch(e){ throw fail('network'); }
    if(res.status===403) throw fail('not_allowed');
    if(res.status===429) throw fail('busy');
    if(!res.ok) throw fail('spotify');
    try{ return await res.json(); }catch(e){ throw fail('spotify'); }
  }

  async function exchangeCode(code,verifier){
    var body=await request(TOKEN_URL,{method:'POST',body:new URLSearchParams({
      grant_type:'authorization_code',
      code:code,
      redirect_uri:redirectUri(),
      client_id:window.SONAR_SPOTIFY_CLIENT_ID,
      code_verifier:verifier
    })});
    if(!body.access_token) throw fail('spotify');
    return body.access_token;
  }

  // One failed list shouldn't hide the other two: it comes back as null.
  async function loadListening(token){
    var results=await Promise.allSettled([
      '/me/top/artists?time_range=medium_term&limit=5',
      '/me/top/tracks?time_range=medium_term&limit=5',
      '/me/player/recently-played?limit=5'
    ].map(async function(path){
      var body=await request(API+path,{headers:{Authorization:'Bearer '+token}});
      return body.items||[];
    }));
    if(results.every(function(r){return r.status==='rejected';})) throw results[0].reason;
    var lists=results.map(function(r){ return r.status==='fulfilled'?r.value:null; });
    return {artists:lists[0],tracks:lists[1],recent:lists[2]};
  }

  // ── DISPLAY ──
  // Names come from Spotify, so they are always set as text, never as HTML.
  function el(tag,className,text){
    var node=document.createElement(tag);
    if(className) node.className=className;
    if(text!=null) node.textContent=text;
    return node;
  }
  function httpsUrl(url){ return /^https:\/\//.test(url||'')?url:null; }

  function row(item,images,sub){
    var href=httpsUrl(item.external_urls&&item.external_urls.spotify); // local files have none
    var node=el(href?'a':'div','sp-row');
    if(href){ node.href=href; node.target='_blank'; node.rel='noopener'; }
    var image=(images||[]).filter(function(i){return httpsUrl(i.url);}).pop(); // smallest is last
    if(image){
      var img=el('img','sp-art'); img.src=image.url; img.alt='';
      node.appendChild(img);
    } else node.appendChild(el('div','sp-art'));
    var text=el('div','sp-text');
    text.appendChild(el('div','sp-name',item.name));
    if(sub) text.appendChild(el('div','sp-sub',sub));
    node.appendChild(text);
    return node;
  }
  function artistNames(track){
    return (track.artists||[]).map(function(a){return a.name;}).join(', ');
  }
  function playedAt(iso){
    var d=new Date(iso);
    return isNaN(d)?'':d.toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'});
  }

  function fillList(id,items,emptyText,toRow){
    var box=$(id);
    box.textContent='';
    if(!items){ box.appendChild(el('div','sp-note',"Spotify didn't send this list. try again later.")); return; }
    if(!items.length){ box.appendChild(el('div','sp-note',emptyText)); return; }
    items.forEach(function(item){ box.appendChild(toRow(item)); });
  }
  function showListening(data){
    fillList('sp-artists',data.artists,'not enough listening yet',function(a){ return row(a,a.images); });
    fillList('sp-tracks',data.tracks,'not enough listening yet',function(t){
      return row(t,t.album&&t.album.images,artistNames(t));
    });
    fillList('sp-recent',(data.recent)&&data.recent.filter(function(p){return p.track;}),'nothing played recently',function(p){
      return row(p.track,p.track.album&&p.track.album.images,[artistNames(p.track),playedAt(p.played_at)].filter(Boolean).join(' · '));
    });
    showState('results');
  }

  var MESSAGES={
    not_allowed:"Spotify didn't let Sonar read this account. While Sonar is in testing, only accounts its owner has added can connect.",
    busy:'Spotify is getting too many requests right now. try again in a minute.',
    network:"we couldn't reach Spotify. check your connection and try again.",
    state:"that sign-in didn't match the one started here, so we stopped it. try again.",
    spotify:"Spotify couldn't finish the sign-in. try again."
  };

  function showState(name){
    ['loading','results','error'].forEach(function(s){ $('sp-'+s).style.display=s===name?'block':'none'; });
    $('sc-splash').scrollTop=0;
  }
  function showError(kind){
    $('sp-error-text').textContent=MESSAGES[kind]||MESSAGES.spotify;
    showState('error');
  }
  function clearLists(){
    ['sp-artists','sp-tracks','sp-recent'].forEach(function(id){ $(id).textContent=''; });
  }

  // ── BUTTONS ──
  window.connectSpotify=function(){
    if(!isAvailable()){ playSpotifySample(); return; }
    signIn().catch(function(){ obNext('ob-spotify-real'); showError('spotify'); });
  };
  window.playSpotifySample=function(){
    run++; clearLists();
    obNext('ob-spotify');
  };
  window.disconnectSpotify=function(){
    run++; clearLists();
    resetOnboardingPanels();
    showToast('👋','disconnected','your Spotify data is cleared from this page');
  };

  // ── COMING BACK FROM SPOTIFY ──
  async function handleReturn(){
    var params=new URLSearchParams(location.search);
    var code=params.get('code'), error=params.get('error');
    if(!code&&!error) return;

    // Take the one-time code out of the address bar and history straight away.
    history.replaceState(null,'',location.pathname);
    var pending=null;
    try{ pending=JSON.parse(sessionStorage.getItem(PENDING_KEY)); }catch(e){}
    sessionStorage.removeItem(PENDING_KEY);
    if(!pending||!isAvailable()) return; // no sign-in was started here

    if(params.get('state')!==pending.state){ obNext('ob-spotify-real'); showError('state'); return; }
    if(error==='access_denied'){
      playSpotifySample();
      showToast('🎬','Spotify not connected','playing the sample version instead');
      return;
    }
    obNext('ob-spotify-real');
    if(error){ showError('spotify'); return; }

    var mine=++run;
    showState('loading');
    try{
      var data=await loadListening(await exchangeCode(code,pending.verifier));
      if(mine===run) showListening(data);
    }catch(e){
      if(mine===run) showError(e.kind);
    }
  }
  handleReturn();
})();
