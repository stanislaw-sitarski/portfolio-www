(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const c = by('board'), g = c.getContext('2d');
  if (!g) {
    by('status').textContent = 'Ta przeglądarka nie obsługuje planszy gry.';
    by('start').disabled = true;
    return;
  }
  const W = c.width, H = c.height;
  const keys = new Map([['ArrowLeft','left'],['a','left'],['ArrowRight','right'],['d','right'],['ArrowUp','slow'],['w','slow']]);
  const controls = [...document.querySelectorAll('[data-control]')];
  const down = new Map(), taps = new Map();
  const status = by('status'), start = by('start'), pause = by('pause');
  let s, mode, last = 0, raf = 0;
  const limit = (x, a, b) => Math.min(b, Math.max(a, x));
  const held = k => [...down.values()].includes(k) || (taps.get(k) || 0) > s.time;
  function refreshControls() {
    for (const b of controls) {
      b.disabled = mode !== 'running';
      b.setAttribute('aria-pressed', String(mode === 'running' && held(b.dataset.control)));
    }
  }
  function show(msg) {
    status.textContent = msg;
    start.disabled = mode === 'running' || mode === 'paused';
    start.textContent = mode === 'finished' ? 'Zagraj ponownie' : 'Start';
    pause.disabled = mode === 'ready' || mode === 'finished';
    pause.textContent = mode === 'paused' ? 'Wznów' : 'Pauza';
    refreshControls();
  }
  function stopInput() { down.clear(); taps.clear(); refreshControls(); }
  function hud() {
    by('height').textContent = Math.ceil(s.height);
    by('energy').textContent = Math.ceil(s.energy) + '%';
    by('score').textContent = s.score === null ? '—' : s.score + ' pkt';
  }
  function reset() {
    cancelAnimationFrame(raf);
    mode = 'ready';
    s = {x:-.56, v:0, height:120, energy:100, time:0, score:null};
    stopInput();
    hud(); draw();
    show('Gotowy? Naciśnij „Start”.');
  }
  function begin() {
    reset(); mode = 'running'; last = 0;
    show('Szybuj w stronę środka pasa.');
    raf = requestAnimationFrame(frame);
  }
  function togglePause(force = false) {
    if (mode === 'running') {
      mode = 'paused'; cancelAnimationFrame(raf); stopInput(); draw();
      show('Pauza. Naciśnij „Wznów”, by lecieć dalej.');
    } else if (mode === 'paused' && !force) {
      mode = 'running'; last = 0;
      show('Szybuj w stronę środka pasa.');
      raf = requestAnimationFrame(frame);
    }
  }
  function frame(t) {
    if (mode !== 'running') return;
    const dt = last ? Math.min((t - last) / 1000, .05) : 0;
    last = t; s.time += dt;
    const steer = Number(held('right')) - Number(held('left'));
    const slow = held('slow') && s.energy > 0;
    const wind = .26 * Math.sin(s.time * .86) + .09 * Math.cos(s.time * 2.95);
    s.v = (s.v + (steer * 1.65 + wind) * dt) * Math.exp(-2.2 * dt);
    s.x = limit(s.x + s.v * dt, -1.08, 1.08);
    if (Math.abs(s.x) === 1.08) s.v = 0;
    if (slow) s.energy = Math.max(0, s.energy - 24 * dt);
    s.height = Math.max(0, s.height - (slow ? 4.7 : 12.8) * dt);
    if (s.height <= 0) {
      mode = 'finished'; stopInput();
      const landed = Math.abs(s.x) <= .22 && Math.abs(s.v) <= .30;
      s.score = landed ? Math.max(100, Math.round(1000 - 1650 * Math.abs(s.x) - 460 * Math.abs(s.v) - 2 * (100 - s.energy))) : 0;
      show(landed ? 'Miękkie lądowanie! Wynik: ' + s.score + ' pkt.' :
        Math.abs(s.x) > .22 ? 'Przyziemienie poza pasem. Spróbuj jeszcze raz i celuj w linię środkową.' :
        'Za duże wychylenie przy przyziemieniu. Spróbuj odpuścić zakręt wcześniej.');
    }
    hud(); refreshControls(); draw();
    if (mode === 'running') raf = requestAnimationFrame(frame);
  }
  function polygon(fill, points) {
    g.fillStyle = fill; g.beginPath();
    points.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    g.closePath(); g.fill();
  }
  function draw() {
    const sky = g.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#1c344b'); sky.addColorStop(1,'#0c1826');
    g.fillStyle = sky; g.fillRect(0,0,W,H);
    g.strokeStyle = '#29485c'; g.lineWidth = 1;
    for (let x=0;x<W;x+=36) {g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}
    for (let y=0;y<H;y+=35) {g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
    polygon('#183045',[[0,0],[94,55],[62,123],[170,181],[126,231],[187,263],[150,334],[205,420],[0,420]]);
    polygon('#203d52',[[0,40],[48,86],[23,154],[108,219],[47,285],[112,355],[95,420],[0,420]]);
    polygon('#16313f',[[720,0],[600,49],[642,146],[549,204],[591,252],[541,313],[579,352],[508,420],[720,420]]);
    polygon('#234857',[[720,13],[659,74],[687,183],[621,242],[660,307],[612,399],[597,420],[720,420]]);
    // Width matches the game’s horizontal landing zone.
    const half = .22 * 249;
    g.fillStyle = '#304252'; g.fillRect(W/2-half, 119, half*2, 252);
    g.strokeStyle = '#a4e7e5';g.lineWidth = 1.5;g.strokeRect(W/2-half,119,half*2,252);
    g.fillStyle = '#b7d5d9';
    for (let y=128;y<363;y+=25) g.fillRect(W/2-1,y,2,12);
    for (let i=0;i<5;i++) {let x=W/2-half+9+i*19;g.fillRect(x,128,6,13);g.fillRect(x,350,6,13);}
    for (let y=120;y<=371;y+=18) for (const side of [-1,1]) {
      g.fillStyle = '#86eed7';g.beginPath(); g.arc(W/2+side*(half+5),y,2,0,Math.PI*2);g.fill();
    }
    g.fillStyle = '#b4d7e8';g.font = '700 14px system-ui';g.textAlign = 'center';g.fillText('PAS AWARYJNY',W/2,104);
    const x = W/2 + s.x*249, y = 309 - s.height*1.73;
    g.strokeStyle = Math.abs(s.x)<=.22 ? '#a9f3c9' : '#f9c87d';
    g.lineWidth=1.5;g.setLineDash([6,8]);g.beginPath();g.moveTo(x,y+21);g.lineTo(x,309);g.stroke();g.setLineDash([]);
    g.save();g.translate(x,y);g.rotate(s.v*.44);
    polygon('#e6f8fa',[[0,-22],[5,-9],[6,-4],[25,5],[25,11],[6,7],[4,16],[11,22],[-11,22],[-4,16],[-6,7],[-25,11],[-25,5],[-6,-4],[-5,-9]]);
    polygon('#59c5d6',[[0,-17],[3,-7],[3,12],[-3,12],[-3,-7]]);
    g.restore();
    g.fillStyle='#bad0e4';g.font='600 13px system-ui';
    g.fillText('←  LINIA ŚRODKOWA  →',W/2,398);
    if (mode === 'paused') {
      g.fillStyle='#061322b8';g.fillRect(0,0,W,H);
      g.fillStyle='#f0fbff';g.font='700 36px system-ui';g.fillText('Pauza',W/2,H/2+10);
    }
  }
  start.addEventListener('click',begin);
  pause.addEventListener('click',() => togglePause());
  by('reset').addEventListener('click',reset);
  controls.forEach(b => {
    b.addEventListener('pointerdown', e => {
      if (mode!=='running' || e.button !== 0) return;
      e.preventDefault(); b.setPointerCapture(e.pointerId);
      down.set('p'+e.pointerId,b.dataset.control); refreshControls();
    });
    function release(e) {down.delete('p'+e.pointerId);refreshControls();}
    for (const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event,release);
    b.addEventListener('click', e => {if (e.detail === 0 && mode === 'running') taps.set(b.dataset.control,s.time + .32);});
  });
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || mode !== 'running') return;
    const key = e.key.toLowerCase(), control = keys.get(e.key) || keys.get(key);
    if (!control) return;
    e.preventDefault();down.set(key,control);refreshControls();
  });
  document.addEventListener('keyup', e => {down.delete(e.key.toLowerCase());refreshControls();});
  window.addEventListener('blur', () => togglePause(true));
  document.addEventListener('visibilitychange', () => {if (document.hidden) togglePause(true);});
  reset();
})();
