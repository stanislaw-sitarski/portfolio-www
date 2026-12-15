(() => {
 'use strict';
 const root = document.documentElement;
 const scope = root.dataset.themeScope;
 if (!['portfolio','studio'].includes(scope)) return;
 if (scope === 'studio' && ['code','visual'].includes(new URLSearchParams(location.search).get('lesson'))) return;
 const themes = [
  ['default', scope === 'studio' ? 'Studio Pro' : 'Spectrum', 'Oryginalny wygląd.'],
  ['ocean','Głęboki ocean','Granatowe tło i turkusowe akcenty.'],
  ['paper','Jasny papier','Jasne tło i ciemne, czytelne litery.'],
  ['contrast','Wysoki kontrast','Czarne tło, biały tekst i żółte akcenty.'],
 ];
 const key = 's8-theme:'+scope;
 const valid = id => themes.some(([value]) => value === id) ? id : 'default';
 let saved = 'default';
 try { saved = valid(localStorage.getItem(key)); } catch {}
 const show = id => { if(id==='default')delete root.dataset.theme;else root.dataset.theme=id; };
 show(saved);
 document.addEventListener('DOMContentLoaded', () => {
  const triggers = document.querySelectorAll('[data-theme-market]');
  if (!triggers.length || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'theme-market';
  dialog.setAttribute('aria-labelledby','theme-market-title');
  dialog.setAttribute('aria-describedby','theme-market-intro');
  dialog.innerHTML = '<header class="theme-market-head"><div><p class="theme-market-kicker">MARKETPLACE · WYGLĄD</p><h2 id="theme-market-title">Motywy</h2></div><button type="button" class="theme-market-close" aria-label="Zamknij wybór motywu">×</button></header><form><p id="theme-market-intro"></p><fieldset><legend>Motyw</legend><div class="theme-options"></div></fieldset><div class="theme-market-actions"><button type="button" class="theme-market-cancel">Anuluj</button><button type="submit" class="theme-market-apply">Zastosuj motyw</button></div></form>';
  dialog.querySelector('#theme-market-intro').textContent = (scope === 'studio' ? 'Motyw wspólny dla Studia HTML i C++. ' : 'Motyw portfolio, niezależny od Studia. ')+'Wybierz, żeby zobaczyć podgląd. Zastosuj, żeby zapamiętać wybór w tej przeglądarce.';
  const group = dialog.querySelector('.theme-options');
  const controls = new Map();
  for (const [id,name,description] of themes) {
   const row = document.createElement('label');
   row.className = 'theme-option';
   row.dataset.palette = id;
   row.innerHTML = '<input type="radio" name="theme"><span class="theme-option-card"><span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span><strong></strong><small></small></span>';
   const radio = row.querySelector('input');
   radio.value = id;controls.set(id,radio);
   row.querySelector('strong').textContent = name;
   row.querySelector('small').textContent = description;
   radio.addEventListener('change',() => show(id));
   group.append(row);
  }
  const status = document.createElement('p');
  status.className = 'theme-market-status';
  status.setAttribute('role','status');
  document.body.append(dialog,status);
  let opener;
  for (const trigger of triggers) {
   trigger.hidden = false;
   trigger.addEventListener('click', () => {
    opener = trigger;
    controls.get(saved).checked = true;
    dialog.showModal();
    controls.get(saved).focus();
   });
  }
  const cancel = () => { show(saved);dialog.close(); };
  dialog.querySelector('.theme-market-close').onclick = cancel;
  dialog.querySelector('.theme-market-cancel').onclick = cancel;
  dialog.addEventListener('cancel', () => show(saved));
  dialog.addEventListener('close', () => { show(saved);opener?.focus(); });
  dialog.querySelector('form').addEventListener('submit', event => {
   event.preventDefault();
   const selected = dialog.querySelector('input:checked');
   if (!selected) return;
   saved = valid(selected.value);
   let durable = true;
   try { localStorage.setItem(key,saved); } catch { durable = false; }
   show(saved);
   dialog.close();
   status.textContent = 'Zastosowano motyw '+themes.find(([id]) => id===saved)[1]+(durable ? '.' : ' tylko do odświeżenia strony.');
  });
  window.addEventListener('storage', event => {
   if (event.key!==key && event.key!==null) return;
   saved=valid(event.newValue);
   if (!dialog.open) show(saved);
  });
 });
})();
