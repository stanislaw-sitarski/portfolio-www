const flag='s8-portfolio-tour-v1';
const base=new URL('./',import.meta.url);
const host=document.querySelector('[data-portfolio-tour]');
if(host&&typeof HTMLDialogElement!=='undefined'){
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
 const open=make('button','▶ Jak korzystać','s8-tour-trigger');open.type='button';
 const dialog=make('dialog',null,'s8-tour-dialog');dialog.setAttribute('aria-labelledby','s8TourHeading');
 const bar=make('div',null,'s8-tour-title');
 const title=make('h2','Jak korzystać z portfolio');title.id='s8TourHeading';
 const close=make('button','Pomiń / zamknij','s8-tour-trigger');close.type='button';close.autofocus=true;
 bar.append(title,close);
 const video=make('video');video.controls=true;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='none';
 video.poster=new URL('portfolio-tour-poster.jpg',base);
 const source=make('source');source.src=new URL('portfolio-tour-courses.mp4',base);source.type='video/mp4';
 const captions=make('track');captions.kind='captions';captions.label='Polski';captions.srclang='pl';captions.src=new URL('portfolio-tour-courses.vtt',base);
 video.append(source,captions);
 const note=make('p','Film ma napisy i nie wymaga dźwięku. Możesz go obejrzeć ponownie przyciskiem „Jak korzystać”.','s8-tour-note');
 const text=make('details');text.append(make('summary','Instrukcja w formie tekstowej'));
 const items=make('ol');
 for(const line of [
  'Home: punktem startowym jest górne menu z projektami i narzędziami.',
  'HTML: otwórz wybraną kartę, żeby obejrzeć gotową stronę.',
  'C++: wybierz projekt, wpisz dane wejściowe dla cin i sprawdź wynik w konsoli.',
  'Studio HTML: edytuj HTML i CSS, oglądaj podgląd, zapisuj lokalne szkice i pobieraj pliki. AI wymaga zaakceptowanego konta.',
  'Studio C++: wybierz moduły w Marketplace, wygeneruj kod i skompiluj, albo wpisz program w edytorze. Eksport zapisuje plik .cpp.',
  'Database Studio: twórz tabele, otwórz widok SQL i uruchom kwerendę, żeby zobaczyć wyniki.',
  'Słownik wyjaśnia pojęcia, a Archiwum przechowuje starsze projekty.',
  'Na lekcję: wybierz HTML/CSS, C++, SQL lub „Technik programista”. Każdy kurs ma 100 lekcji dostępnych od razu. Postęp jest zapisywany w przeglądarce.',
  'Najpierw przeczytaj przykład, potem wykonaj zadanie. Możesz zachować szkic w polu pod zadaniem. W pierwszej lekcji HTML zobaczysz podgląd wpisanych akapitów.',
  'Sprawdź poprawną odpowiedź w quizie, zaznacz wykonanie zadania i wybierz „Zakończ lekcję”. Jeśli zmienisz odpowiedź, sprawdź ją ponownie.'
 ])items.append(make('li',line));
 text.append(items);dialog.append(bar,video,note,text);document.body.append(dialog);host.append(open);
 let seen=true;
 try{seen=localStorage.getItem(flag)==='seen'||sessionStorage.getItem(flag)==='seen';}catch{}
 function launch(auto){
  dialog.showModal();
  try{localStorage.setItem(flag,'seen');}catch{try{sessionStorage.setItem(flag,'seen');}catch{}}
  video.currentTime=0;
  if(!auto||!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});
 }
 dialog.addEventListener('close',()=>{video.pause();open.focus({preventScroll:true});});
 close.onclick=()=>dialog.close();open.onclick=()=>launch(false);
 // A direct lesson link should open the requested exercise, not cover it with a tour.
 const directLesson=/(?:^|\/)nauka\.html$/.test(location.pathname)&&/^#lekcja-[a-z0-9-]+:[a-z0-9-]+$/.test(location.hash);
 if(!seen&&!directLesson)requestAnimationFrame(()=>{if(!dialog.open)launch(true);});
}
