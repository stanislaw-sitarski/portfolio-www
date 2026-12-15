const result = (title, detail, status='info') => ({title, detail, status});
const count = (title, n, detail, good) => n ? result(title, detail(n), 'warn') : result(title, good, 'ok');

function htmlReview({html='',css=''}, filename) {
  // Template content belongs to an inert document. It is never attached or executed.
  const template = document.createElement('template');
  template.innerHTML = html;
  const root = template.content;
  const nodes = selector => [...root.querySelectorAll(selector)];
  const out = [];
  if (!html.trim()) out.push(result('Treść HTML', 'Dodaj treść strony.', 'warn'));
  out.push(count('Tekst alternatywny', nodes('img').filter(img => !img.hasAttribute('alt')).length,
    n => 'Obrazy bez atrybutu alt: '+n+'. Opisz znaczące obrazy; dla dekoracji użyj alt="".',
    'Każdy obraz ma atrybut alt lub nie ma obrazów.'));
  const labels = new Set(nodes('label[for]').map(n=>n.getAttribute('for')).filter(Boolean));
  const ids = nodes('[id]').map(n=>n.id).filter(Boolean);
  const knownIds = new Set(ids);
  const unlabelled = nodes('input,select,textarea').filter(n => {
    if (n.tagName==='INPUT' && ['hidden','submit','button','reset','image'].includes(n.type)) return false;
    return !n.closest('label') && !labels.has(n.id) && !n.getAttribute('aria-label')?.trim() &&
      !(n.getAttribute('aria-labelledby')||'').trim().split(/\s+/).some(id=>knownIds.has(id));
  });
  out.push(count('Etykiety formularza', unlabelled.length,
    n => 'Pola bez wykrytej etykiety: '+n+'. Powiąż je przez label i id lub użyj odpowiedniej nazwy dostępności.',
    'Pola formularzy mają wykryte etykiety lub ich nie ma.'));
  out.push(count('Unikalne identyfikatory', ids.length-knownIds.size,
    n => 'Dodatkowe wystąpienia tego samego id: '+n+'. Każdy identyfikator powinien być unikalny.',
    'Nie znaleziono powtórzonych id.'));
  const localLinks = nodes('a[href^="#"]').filter(a=>{
    const ref=a.getAttribute('href').slice(1);
    if(!ref) return false;
    try{return !knownIds.has(decodeURIComponent(ref));}catch{return true;}
  });
  out.push(count('Odnośniki na stronie', localLinks.length,
    n => 'Odnośniki bez wykrytego celu id: '+n+'. Sprawdź ich działanie w przeglądarce.',
    'Wszystkie wykryte linki do fragmentów wskazują istniejące id.'));
  const heads=nodes('h1,h2,h3,h4,h5,h6').map(h => Number(h.tagName.slice(1)));
  out.push(heads[0]===1 && heads.every((n,i)=>i===0||n<=heads[i-1]+1)
    ? result('Układ nagłówków','Nie wykryto pominiętych poziomów nagłówków.', 'ok')
    : result('Układ nagłówków','Jeśli to cała strona, zacznij od h1 i nie pomijaj poziomów.',heads.length?'warn':'info'));
  out.push(result('Próba ręczna', 'Otwórz '+(filename || 'wyeksportowany plik')+' na telefonie i przejdź po stronie klawiszem Tab. Sprawdź kontrast, widoczność fokusu i ewentualne wymagania dotyczące metadanych.'+
    (css.trim() ? '' : ' W edytorze nie ma osobnego CSS.')));
  return out;
}

function cppReview({code=''}, filename) {
  if(!code.trim()) return [result('Kod C++', 'Wpisz kod programu lub otwórz plik .cpp.', 'warn')];
  // Ignore comments and literals, but preserve directive positions at the start of lines.
  const pattern=/((?:u8|u|U|L)?R)"([^\s()\\]{0,16})\([\s\S]*?\)\2"|\/\*[\s\S]*?(?:\*\/|$)|\/\/(?:\\\r?\n|[^\r\n])*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g;
  const source=code.replace(pattern, chunk=>chunk.replace(/[^\r\n]/g,' '));
  const out=[];
  out.push(/\bmain\s*\(/.test(source)
    ? result('Punkt wejścia','Wykryto zapis main(...). Kompilator zweryfikuje jego definicję.','ok')
    : result('Punkt wejścia','Nie znaleziono main(...). Samodzielny program go potrzebuje; sam fragment może go nie mieć.'));
  if (/\b(?:cin|cout|cerr|clog)\b/.test(source)) {
    const hasHeader=/^\s*#\s*include\s*<\s*(?:iostream|bits\/stdc\+\+\.h)\s*>/m.test(source);
    out.push(hasHeader ? result('Wczytywanie i wypisywanie','Wykryto nagłówek dla standardowych strumieni.','ok')
      : result('Wczytywanie i wypisywanie','Jeśli używasz standardowego cin lub cout, sprawdź, czy projekt dołącza <iostream>.'));
  }
  out.push(result('Dane testowe','Zapisz oczekiwany wynik dla typowych danych i przynajmniej jednej wartości brzegowej.'));
  out.push(result('Próba kompilacji','Ten przegląd nie kompiluje ani nie uruchamia kodu. Przed oddaniem sprawdź '+(filename || 'program')+' w kompilatorze i porównaj wynik z oczekiwanym.'));
  return out;
}

export function reviewProject(lang, payload={}, filename='') {
  if(lang==='html')return htmlReview(payload||{},filename);
  if(lang==='cpp')return cppReview(payload||{},filename);
  return [result('Przegląd projektu','Wybierz edytor HTML lub C++.')];
}
