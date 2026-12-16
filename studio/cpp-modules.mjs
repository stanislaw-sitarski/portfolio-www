const text = value => '"' + Array.from(String(value)).slice(0,200).join('').replace(/\x00/g, '\uFFFD').replace(/[\\"]/g, '\\$&').replace(/[\x00-\x1f\x7f]/g, c => '\\' + c.charCodeAt(0).toString(8).padStart(3,'0')) + '"';
const integer = (value, fallback, min, max) => {
  const n = Number(value);
  return String(value ?? '').trim() && Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback;
};
const mod = (id, name, category, description, headers, fields, sample, lines) => ({id,name,category,description,headers,fields,sample,lines});
export const catalog = [
  mod('hello','Napis na ekranie','Start','Wypisuje dowolny tekst przez std::cout.',['iostream'],[['Tekst','Cześć, świecie!']],[], a => ['std::cout << '+text(a[0])+" << '\\n';"]),
  mod('profile','Wizytówka','Start','Wyświetla imię i zainteresowanie.',['iostream'],[['Imię','Stanisław'],['Zainteresowanie','Programowanie']], [], a => ['std::cout << '+text('Imię: '+a[0])+" << '\\n';",'std::cout << '+text('Zainteresowanie: '+a[1])+" << '\\n';"]),
  mod('greeter','Powitanie z cin','Wejście','Czyta imię i wypisuje powitanie.',['iostream','string'],[['Powitanie','Hej']],['Ola'], a => ['std::string name;','if (!(std::cin >> name)) return 1;', 'std::cout << '+text(a[0]+', ')+' << name << "!\\n";' ]),
  mod('sum','Suma dwóch liczb','Wejście','Czyta przez cin dwie liczby i dodaje je.',['iostream'],[],['8 5'], () => ['double a{}, b{};','if (!(std::cin >> a >> b)) return 1;', 'std::cout << "Suma: " << a + b << \'\\n\';']),
  mod('grades','Średnia ocen','Wejście','Czyta wybraną liczbę ocen i liczy średnią.',['iostream'],[['Liczba ocen (1–50)','3']],a=>Array.from({length:integer(a[0],3,1,50)},(_,i)=>String(3+i%3)), a => ['constexpr int count = '+integer(a[0],3,1,50)+';','double total = 0.0;', 'for (int i = 0; i < count; ++i) {','    double grade{};', '    if (!(std::cin >> grade) || grade < 1 || grade > 6) return 1;', '    total += grade;', '}', 'std::cout << "Średnia: " << total / count << \'\\n\';']),
  mod('parity','Parzysta czy nie?','Warunki','Przykład if/else z operatorem modulo.',['iostream'],[],['12'], () => ['long long n{};','if (!(std::cin >> n)) return 1;','if (n % 2 == 0) std::cout << "Parzysta\\n";','else std::cout << "Nieparzysta\\n";']),
  mod('menu','Menu switch','Warunki','Program wybiera odpowiedź na podstawie liczby.',['iostream'],[['Opcja 1','Start'],['Opcja 2','Pomoc']],['1'], a => ['std::cout << '+text('1. '+a[0]+' | 2. '+a[1])+" << '\\n';",'int option{};','if (!(std::cin >> option)) return 1;', 'switch (option) {','case 1: std::cout << '+text(a[0])+" << '\\n'; break;",'case 2: std::cout << '+text(a[1])+" << '\\n'; break;",'default: std::cout << "Nieznana opcja\\n";','}']),
  mod('loop','Odliczanie','Pętle','Pętla for i liczby od N do zera.',['iostream'],[['Początek (0–1000)','5']],[], a => ['for (int i = '+integer(a[0],5,0,1000)+'; i >= 0; --i) {',"    std::cout << i << '\\n';",'}']),
  mod('table','Tabliczka mnożenia','Pętle','Pętla for wyświetla iloczyny od 1 do 10.',['iostream'],[['Mnożona liczba (−1000–1000)','7']],[], a => ['constexpr int n = '+integer(a[0],7,-1000,1000)+';', 'for (int i = 1; i <= 10; ++i) {', '    std::cout << n << " × " << i << " = " << n * i << \'\\n\';','}']),
  mod('sort','Sortowanie liczb','Kolekcje','Sortuje wektor od najmniejszej do największej.',['algorithm','iostream','vector'],[],[], () => ['std::vector<int> numbers{42, 3, 17, -2, 8};','std::sort(numbers.begin(), numbers.end());',"for (int n : numbers) std::cout << n << ' ';","std::cout << '\\n';"]),
  mod('function','Funkcja lambda','Funkcje','Wywołuje funkcję, która liczy kwadrat liczby.',['iostream'],[['Liczba (−1000–1000)','6']],[], a => ['const auto square = [](int x) { return x * x; };','std::cout << "Kwadrat: " << square('+integer(a[0],6,-1000,1000)+') << \'\\n\';']),
  mod('record','Struktura danych','Kolekcje','Tworzy prostą strukturę z tekstem i punktami.',['iostream','string'],[['Gracz','Ola'],['Punkty (0–10000)','100']],[], a => ['struct Player { std::string name; int points; };','Player player{'+text(a[0])+', '+integer(a[1],100,0,10000)+'};','std::cout << player.name << ": " << player.points << \'\\n\';']),
];
export const presets = [
  {name:'Kalkulator',description:'Dane wejściowe, dodawanie i wynik.',ids:['sum','function']},
  {name:'Dziennik ocen',description:'Powitanie ucznia i średnia z ocen.',ids:['greeter','grades']},
  {name:'Wizytówka z menu',description:'Krótka wizytówka i wybór opcji.',ids:['profile','menu']},
];
const byId = new Map(catalog.map(m => [m.id,m]));
export const defaults = m => m.fields.map(field => field[1]);
export const moduleById = id => byId.get(id);
export const parameterTypes = ['int','long long','double','bool','char','std::string'];
export const returnTypes = ['void', ...parameterTypes];
const reserved = new Set(('alignas alignof and and_eq asm auto bitand bitor bool break case catch char char16_t char32_t class compl const constexpr const_cast continue decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while xor xor_eq std main').split(' '));
const identifier = s => /^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(s) && !s.includes('__') && !reserved.has(s);
const field = (s,max) => typeof s === 'string' ? s.slice(0,max) : '';
export function safeFunctions(input) {
  return (Array.isArray(input) ? input : []).slice(0,12).map(f=>({
    name:field(f?.name,48), type:returnTypes.includes(f?.type)?f.type:'int',
    body:field(f?.body,3000), call:f?.call===true,
    params:(Array.isArray(f?.params)?f.params:[]).slice(0,10).map(p=>({
      name:field(p?.name,48),type:parameterTypes.includes(p?.type)?p.type:'int',arg:field(p?.arg,200)
    }))
  }));
}
function customCode(input) {
  const functions=safeFunctions(input), names=new Set(), declarations=[], definitions=[], calls=[];
  for(const f of functions) {
    const name=f.name.trim();
    if(!identifier(name)||names.has(name))throw Error('Podaj poprawną i niepowtarzalną nazwę funkcji: '+(name||'(brak)')+'.');
    names.add(name);
    const params=new Set(), typed=[], args=[];
    for(const p of f.params) {
      const pname=p.name.trim();
      if(!identifier(pname)||params.has(pname))throw Error('Sprawdź nazwy parametrów funkcji '+name+'.');
      params.add(pname);typed.push(p.type+' '+pname);
      if(f.call&&!p.arg.trim())throw Error('Wpisz argument dla parametru '+pname+' w funkcji '+name+'.');
      args.push(p.arg.trim());
    }
    const signature=f.type+' '+name+'('+typed.join(', ')+')';
    declarations.push(signature+';');
    definitions.push([signature+' {',...f.body.split(/\r?\n/).filter((line,i,lines)=>line||i<lines.length-1).map(line=>'    '+line),'}'].join('\n'));
    if(f.call){
      const expression=name+'('+args.join(', ')+')';
      calls.push(f.type==='void'?'    '+expression+';':'    std::cout << '+expression+" << '\\n';");
    }
  }
  return {prefix:[declarations.join('\n'),...definitions].filter(Boolean).join('\n\n'),calls};
}
export function generate(blocks, functions=[], advanced={}) {
  const custom=customCode(functions);
  const headers = new Set(), body = [], stdin = [];
  for (const {id,args=[]} of blocks) {
    const m = byId.get(id);
    if (!m) continue;
    const values = defaults(m).map((v,i) => typeof args[i] === 'string' ? args[i] : v);
    for (const h of m.headers) headers.add(h);
    body.push('    // '+m.name,'    {',...m.lines(values).map(line=>'        '+line),'    }','');
    stdin.push(...(typeof m.sample === 'function' ? m.sample(values) : m.sample));
  }
  if(custom.prefix){headers.add('iostream');headers.add('string');}
  const include = [...headers].sort().map(h=>'#include <'+h+'>').join('\n');
  const beforeMain=field(advanced?.beforeMain,40000), insideMain=field(advanced?.insideMain,16000);
  const prefix=[include,beforeMain,custom.prefix].filter(text=>text.trim()).join('\n\n');
  return {code:(prefix?prefix+'\n\n':'')+'int main() {\n'+[...body,...custom.calls,...(insideMain.trim()?[insideMain]:[]),'    return 0;','}',''].join('\n'), stdin:stdin.length ? stdin.join('\n')+'\n' : ''};
}
