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
  const ortho=new Image();ortho.decoding='async';ortho.src='./epwa-geoportal-hd.webp';
  ortho.addEventListener('error',()=>{if(!ortho.src.endsWith('/epwa-geoportal.webp'))ortho.src='./epwa-geoportal.webp';});
  const overview=new Image();overview.decoding='async';overview.src='./epwa-overview-hd.webp';
  overview.addEventListener('error',()=>{if(!overview.src.endsWith('/epwa-overview.webp'))overview.src='./epwa-overview.webp';});
  for(const image of [ortho,overview])image.addEventListener('load',()=>{if(mode!=='running') draw();});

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
    show('Doprowadź samolot do środka pasa 33.');
    raf = requestAnimationFrame(frame);
  }
  function togglePause(force = false) {
    if (mode === 'running') {
      mode = 'paused'; cancelAnimationFrame(raf); stopInput(); draw();
      show('Pauza. Naciśnij „Wznów”, by lecieć dalej.');
    } else if (mode === 'paused' && !force) {
      mode = 'running'; last = 0;
      show('Doprowadź samolot do środka pasa 33.');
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
      show(landed ? 'Udane lądowanie bez podwozia na pasie 33. Wynik: ' + s.score + ' pkt.' :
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
  let runwayGrain;
  function grain(){
    const c=document.createElement('canvas');c.width=c.height=160;
    const a=c.getContext('2d');const pixels=a.createImageData(160,160);
    let r=323;
    for(let i=0;i<pixels.data.length;i+=4){
      r=(Math.imul(r,1664525)+1013904223)>>>0;
      const gray=r&0x01000000?255:0;
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=gray;pixels.data[i+3]=(r>>>26);
    }
    a.putImageData(pixels,0,0);return g.createPattern(c,'repeat');
  }
  function draw() {
    const photo=ortho.complete&&ortho.naturalWidth>0;
    const half=.22*249, cx=W/2, y=259+s.height*1.13;
    if(photo){
      const scale=half/30, forward=1040-s.height/120*1140;
      // Real ground advances under the model. This is purely visual:
      // game speeds, steering and touchdown criteria are unchanged.
      const offsetX=cx-260*scale, offsetY=y-(1490-forward)*scale;
      g.drawImage(ortho,offsetX,offsetY,520*scale,1960*scale);
      const threshold=y+forward*scale;
      const bottom=Math.min(H,threshold+25*scale);
      if(bottom>0){
        // Painted details stay locked to the actual runway on the orthoimage.
        const asym=g.createLinearGradient(cx-half,0,cx+half,0);
        asym.addColorStop(0,'#2d333440');asym.addColorStop(.21,'#63645d74');asym.addColorStop(.52,'#45494599');asym.addColorStop(.82,'#61615b68');asym.addColorStop(1,'#2c31333e');
        g.fillStyle=asym;g.fillRect(cx-half,0,2*half,bottom);
        runwayGrain??=grain();g.save();g.beginPath();g.rect(cx-half,0,2*half,bottom);g.clip();
        g.translate(0,threshold%160);g.fillStyle=runwayGrain;g.fillRect(cx-half,-160,2*half,H+320);g.restore();
        g.fillStyle='#deded2c0';
        for(let distance=0;distance<1520;distance+=45){
          const yy=threshold-distance*scale;
          if(yy<-45||yy>H+45||distance<56)continue;
          g.fillRect(cx-1.6,yy,3.2,17*scale);
        }
        if(threshold>10&&threshold<H+45){
          g.fillStyle='#f0eee3de';
          for(const d of [-1,1])for(let i=0;i<6;i++)g.fillRect(cx+d*(7+i*6)-1.4,threshold-35,3.2,27);
          g.font='800 16px system-ui';g.textAlign='center';g.fillText('33',cx,threshold-46);
        }
      }
      const shade=g.createLinearGradient(0,0,0,H);

      shade.addColorStop(0,'#1c2a3950');shade.addColorStop(.33,'#2028200a');shade.addColorStop(.73,'#161c1d16');shade.addColorStop(1,'#0e182bc9');
      g.fillStyle=shade;g.fillRect(0,0,W,H);
      // Subtle lane guides supplement the actual pavement markings.
      g.strokeStyle='#edeee08c';g.lineWidth=1.1;
      for(const side of [-1,1]){
        g.beginPath();g.moveTo(cx+side*half,0);g.lineTo(cx+side*half,Math.min(threshold,H));g.stroke();
      }
      g.fillStyle='#0d1d2bde';g.beginPath();g.roundRect(11,10,148,34,8);g.fill();
      g.fillStyle='#eef1e6';g.font='800 14px system-ui';g.textAlign='left';g.fillText('EPWA · PAS 33',22,32);
    }else{
    // Stylized EPWA: grass, intersecting 11/29, apron and terminal. Not a chart.
    g.fillStyle='#25443f';g.fillRect(0,0,W,H);
    for(let i=0;i<38;i++) {
      const x=(i*173+39)%720,y=(i*97+21)%420;
      g.fillStyle=i%2?'#294942':'#203d36';g.fillRect(x,y,14+(i%6)*5,3);
    }
    g.save();g.translate(W/2,196);g.rotate(-.65);
    g.fillStyle='#445158';g.fillRect(-28,-410,56,820);
    g.strokeStyle='#93aab0';g.lineWidth=1;g.strokeRect(-27,-410,54,820);
    g.fillStyle='#9daeb3';for(let j=-380;j<412;j+=31)g.fillRect(-1,j,2,14);
    g.restore();
    g.fillStyle='#53646d';g.fillRect(517,35,162,100);
    g.strokeStyle='#ccae6b';g.lineWidth=3;g.beginPath();g.moveTo(500,145);g.lineTo(500,87);g.lineTo(665,87);g.stroke();
    g.fillStyle='#8cabb6';g.fillRect(548,39,113,15);g.fillRect(651,48,13,57);
    g.fillStyle='#c1d6dc';g.font='600 12px system-ui';g.textAlign='left';g.fillText('TERMINAL',541,120);
    // Width matches the game’s horizontal landing zone.
    // Fallback when imagery cannot load.
    g.fillStyle = '#304252'; g.fillRect(W/2-half, 76, half*2, 295);
    // Prepared touchdown area is a visual cue in this arcade map.
    g.fillStyle='#bbd8db36';g.fillRect(W/2-29,237,58,87);
    g.strokeStyle = '#a4e7e5';g.lineWidth = 1.5;g.strokeRect(W/2-half,76,half*2,295);
    g.fillStyle = '#b7d5d9';
    for (let y=97;y<335;y+=25) g.fillRect(W/2-1,y,2,12);
    for (let i=0;i<5;i++) {let x=W/2-half+9+i*19;g.fillRect(x,80,6,12);g.fillRect(x,350,6,13);}
    for (let y=76;y<=371;y+=18) for (const side of [-1,1]) {
      g.fillStyle = '#86eed7';g.beginPath(); g.arc(W/2+side*(half+5),y,2,0,Math.PI*2);g.fill();
    }
    g.fillStyle = '#b4d7e8';g.font = '700 14px system-ui';g.textAlign = 'center';g.fillText('EPWA · OKĘCIE',W/2,58);g.font='750 20px system-ui';g.fillText('33',W/2,344);
    }
    const x=cx+s.x*249, angle=s.v*.44;
    const wing=[[-3,-7],[-31,5],[-31,8],[-11,7],[-5,12],[5,12],[11,7],[31,8],[31,5],[3,-7]];
    const tail=[[-3,14],[-13,21],[-13,24],[-3,22],[3,22],[13,24],[13,21],[3,14]];
    g.save();g.translate(x+4+s.height*.045,y+4+s.height*.045);g.rotate(angle);g.scale(1.05,1.05);
    polygon('#17222066',wing);polygon('#17222066',tail);g.fillStyle='#17222066';g.fillRect(-5,-19,10,43);g.restore();
    g.strokeStyle=Math.abs(s.x)<=.22?'#dfedaaac':'#f6d184bb';g.lineWidth=1.1;g.setLineDash([5,8]);
    g.beginPath();g.moveTo(x,y-23);g.lineTo(x,Math.max(54,y-108));g.stroke();g.setLineDash([]);
    g.save();g.translate(x,y);g.rotate(angle);
    polygon('#cdd4d6',wing);polygon('#dbe0de',tail);
    for(const side of [-1,1]){
      const ex=side*12;g.fillStyle='#44545c';g.beginPath();g.ellipse(ex,0,3.8,7.5,0,0,Math.PI*2);g.fill();
      g.fillStyle='#a8b8bf';g.beginPath();g.ellipse(ex,1,3.2,6.6,0,0,Math.PI*2);g.fill();g.fillStyle='#344a56';g.fillRect(ex-2,-6,4,2);
      g.fillStyle=side<0?'#ab343c':'#45965d';g.fillRect(side*30-1,5,2,2);
    }
    g.fillStyle='#e6f8fa';g.beginPath();g.moveTo(0,-24);g.bezierCurveTo(5,-23,5,-12,5,-8);g.lineTo(4,17);g.quadraticCurveTo(3,24,0,26);g.quadraticCurveTo(-3,24,-4,17);g.lineTo(-5,-8);g.bezierCurveTo(-5,-12,-5,-23,0,-24);g.fill();
    polygon('#304c63',[[-3,-18],[0,-19],[3,-18],[3,-15],[0,-16],[-3,-15]]);
    for(let i=0;i<8;i++)for(const d of [-1,1]){g.fillStyle='#6c8390';g.fillRect(d*3-.45,-11+i*2.7,.9,1.1);}
    polygon('#294e75',[[-1,13],[1,13],[2,22],[1,26],[-1,26],[-2,22]]);
    g.restore();
    if(mode==='finished'&&s.score>0){g.fillStyle='#e3ab6e';for(let k=0;k<8;k++)g.fillRect(x-11+(k*7)%23,y+16+k*1.5,1.4,1.4);}
    // Separate north-up overview, distinct from the moving landing view.
    const mw=152,mh=156,mx=W-mw-16,my=14;
    const gx=e=>mx+(e-632600)/3900*mw,gy=n=>my+(481400-n)/4000*mh;
    g.save();g.beginPath();g.roundRect(mx-5,my-5,mw+10,mh+26,8);g.fillStyle='#102236ee';g.fill();
    if(overview.complete&&overview.naturalWidth)g.drawImage(overview,mx,my,mw,mh);
    else{g.fillStyle='#425649';g.fillRect(mx,my,mw,mh);}
    g.fillStyle='#0d1d2b63';g.fillRect(mx,my,mw,mh);
    const strip=(a,b,color)=>{
      g.lineWidth=7;g.strokeStyle='#141b20';g.lineCap='round';g.beginPath();g.moveTo(gx(a[0]),gy(a[1]));g.lineTo(gx(b[0]),gy(b[1]));g.stroke();
      g.lineWidth=3.5;g.strokeStyle=color;g.stroke();
      g.font='800 16px system-ui';g.textAlign='center';g.textBaseline='middle';
      for(const [e,n,text,dx,dy] of [a,b]){
       const x=gx(e)+dx,y=gy(n)+dy;
       g.fillStyle='#0d1b25f3';g.beginPath();g.roundRect(x-13,y-10,26,20,4);g.fill();
       g.fillStyle=color;g.fillText(text,x,y);
      }
    };
    strip([633085,480162,'11',-4,-14],[635662,479069,'29',7,-15],'#f0e5c7');
    strip([633692,480968,'15',15,2],[635199,478340,'33',-15,13],'#a0f1df');
    g.font='700 11px system-ui';g.fillStyle='#e7f2ef';g.textAlign='center';g.fillText('OKĘCIE · 2 PASY · N ↑',mx+mw/2,my+mh+11);g.restore();
    if (mode === 'paused') {

      g.fillStyle='#061322b8';g.fillRect(0,0,W,H);
      g.fillStyle='#f0fbff';g.font='700 36px system-ui';g.textAlign='center';g.fillText('Pauza',W/2,H/2+10);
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
