const $ = id => document.getElementById(id);
const form = $('settings'), svg = $('drawing'), result = $('result');
const scale = $('scale'), custom = $('custom-scale'), customField = $('custom-scale-field');
const nf = new Intl.NumberFormat('pl-PL', {maximumFractionDigits: 2});
const n = v => nf.format(v);
const number = el => {
  const value = el.value.trim();
  return /^\d+(?:[,.]\d+)?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
};
const good = v => Number.isFinite(v) && v >= 0.1 && v <= 1000;
const el = (name, attributes, children = []) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [k,v] of Object.entries(attributes)) element.setAttribute(k, v);
  element.append(...children);
  return element;
};
function render(){
  const w = number($('w')), h = number($('h'));
  const isCustom = scale.value === 'custom';
  const customValue = custom.value.trim();
  const customNumber = /^\d+$/.test(customValue) ? Number(customValue) : NaN;
  const customOk = Number.isInteger(customNumber) && customNumber >= 1 && customNumber <= 10000;
  customField.hidden = !isCustom;
  custom.disabled = !isCustom;
  custom.required = isCustom;
  if (isCustom) custom.setAttribute('aria-invalid', String(!customOk));
  else custom.removeAttribute('aria-invalid');
  $('w').setAttribute('aria-invalid', String(!good(w)));
  $('h').setAttribute('aria-invalid', String(!good(h)));
  if (!good(w) || !good(h)) {
    result.textContent = 'Wpisz oba wymiary od 0,1 do 1000 m. Możesz użyć przecinka lub kropki.';
    result.classList.add('bad');

    svg.setAttribute('hidden','');
    return;
  }
  if (isCustom && !customOk) {
    result.textContent = 'Wpisz mianownik skali od 1 do 10 000, np. 75 dla skali 1:75.';
    result.classList.add('bad');
    svg.setAttribute('hidden','');
    return;
  }
  const denominator = isCustom ? customNumber : Number(scale.value);
  svg.removeAttribute('hidden');
  const format = $('size').value;
  const [short,long] = format === 'A3' ? [297,420] : [210,297];
  const [pw,ph] = $('orientation').value === 'portrait' ? [short,long] : [long,short];
  const margin = 10, aw = pw - 2*margin, ah = ph - 2*margin;
  const rw = w * 1000 / denominator, rh = h * 1000 / denominator;
  const fw = Math.min(rw, aw), fh = Math.min(rh, ah);
  const x = (pw - rw)/2, y = (ph - rh)/2;
  const fits = rw <= aw + 1e-8 && rh <= ah + 1e-8;
  const footprint = `${n(rw)} × ${n(rh)} mm`;
  result.textContent = fits
    ? `${footprint}. Mieści się na ${format} (pole ${aw} × ${ah} mm).`
    : `${footprint}. Nie mieści się na ${format} (pole ${aw} × ${ah} mm). Zmień skalę lub arkusz.`;
  result.classList.toggle('bad', !fits);
  svg.setAttribute('viewBox', `-1 -1 ${pw+2} ${ph+2}`);
  const color = fits ? '#78e1dd' : '#ffc782';
  const page = el('rect',{x:0,y:0,width:pw,height:ph,rx:2,fill:'#091b32',stroke:'#9bcced','stroke-width':0.9});
  const grid = el('pattern',{id:'sheetGrid',width:10,height:10,patternUnits:'userSpaceOnUse'},[
    el('path',{d:'M10 0H0V10',fill:'none',stroke:'#254764','stroke-width':0.55})
  ]);
  const clip = el('clipPath',{id:'sheetClip'},[el('rect',{x:margin,y:margin,width:aw,height:ah})]);
  const paper = el('rect',{x:1,y:1,width:pw-2,height:ph-2,fill:'url(#sheetGrid)'});
  const limit = el('rect',{x:margin,y:margin,width:aw,height:ah,fill:'none',stroke:'#90b2d2','stroke-width':0.8,'stroke-dasharray':'3 2'});
  const drawing = el('g',{'clip-path':'url(#sheetClip)'},[
    el('rect',{id:'outline',x,y,width:rw,height:rh,fill:color,'fill-opacity':0.22,stroke:color,'stroke-width':1.4})
  ]);
  const dimText = el('text',{x:pw/2,y:ph/2,'text-anchor':'middle','dominant-baseline':'central','font-size':Math.max(4,Math.min(11,fw/8,fh/4)),fill:'#edf7ff'});
  dimText.textContent = footprint;
  const title = el('title',{id:'drawing-title'});
  title.textContent = `${format}, skala 1:${denominator}. Obrys ${footprint}${fits ? '' : ', ucięty przy marginesach'}.`;
  svg.replaceChildren(title,el('defs',{},[grid,clip]),page,paper,drawing,limit,...(fw >= 32 && fh >= 13 ? [dimText] : []));
}
form.addEventListener('input',render);
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('reset',()=>requestAnimationFrame(render));
render();
