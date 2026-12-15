const widget = (id, name, description, markup, behavior) => ({
 id, name, description,
 html: '<div data-studio-widget="'+id+'">\n'+markup+'\n</div>\n<script>\n(()=>{\n const widget = document.currentScript.previousElementSibling;\n'+behavior+'\n})();\n</script>',
});

export const scriptModules = [
 widget('counter','Licznik kliknięć','Liczy kliknięcia i pozwala wyzerować wynik.',
 `  <p>Wynik: <output aria-live="polite">0</output></p>
  <button type="button" data-add>Dodaj 1</button>
  <button type="button" data-reset>Wyzeruj</button>`,
 ` const output = widget.querySelector('output');
 let count = 0;
 widget.querySelector('[data-add]').addEventListener('click', () => { output.textContent = ++count; });
 widget.querySelector('[data-reset]').addEventListener('click', () => { output.textContent = count = 0; });`),
 widget('toggle','Pokaż i ukryj treść','Przycisk rozwija treść i informuje czytnik ekranu o jej stanie.',
 `  <button type="button" aria-expanded="false">Pokaż treść</button>
  <p hidden>Wpisz tutaj treść do rozwinięcia.</p>`,
 ` const button = widget.querySelector('button');
 const content = widget.querySelector('p');
 button.addEventListener('click', () => {
  content.hidden = !content.hidden;
  button.setAttribute('aria-expanded', String(!content.hidden));
  button.textContent = content.hidden ? 'Pokaż treść' : 'Ukryj treść';
 });`),
 widget('filter','Filtrowanie listy','Wyszukiwanie na żywo po nazwach, bez wysyłania danych.',
 `  <label>Szukaj na liście <input type="search"></label>
  <ul><li>HTML</li><li>CSS</li><li>JavaScript</li></ul>
  <p role="status" hidden>Brak wyników.</p>`,
 ` const input = widget.querySelector('input');
 const items = [...widget.querySelectorAll('li')];
 input.addEventListener('input', () => {
  const query = input.value.trim().toLocaleLowerCase('pl');
  for (const item of items) item.hidden = !item.textContent.toLocaleLowerCase('pl').includes(query);
  widget.querySelector('[role=status]').hidden = items.some(item => !item.hidden);
 });`),
 widget('characters','Licznik znaków','Pokazuje liczbę znaków w polu z limitem 200.',
 `  <label>Wiadomość <textarea maxlength="200"></textarea></label>
  <p><output>0</output> / 200 znaków</p>`,
 ` const input = widget.querySelector('textarea');
 const output = widget.querySelector('output');
 input.addEventListener('input', () => { output.textContent = input.value.length; });`),
];
