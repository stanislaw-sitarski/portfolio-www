import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {catalog,presets,generate} from './cpp-modules.mjs';
function compileRun(blocks,functions,advanced) {
 const temp=mkdtempSync(join(tmpdir(),'studio-cpp-'));
 try{
   const {code,stdin}=generate(blocks,functions,advanced), exe=join(temp,'app');
   const compiled=spawnSync('g++',['-std=c++17','-Wall','-Wextra','-Werror','-pedantic','-x','c++','-','-o',exe],{input:code,encoding:'utf8',timeout:12000});
   assert.equal(compiled.status,0,compiled.stderr||compiled.error?.message);
   const result=spawnSync(exe,[],{input:stdin,encoding:'utf8',timeout:3000});
   assert.equal(result.status,0,result.stderr||result.error?.message);
   return result.stdout;
 }finally{rmSync(temp,{recursive:true,force:true});}
}
test('all 12 modules compile together as C++17 and run on generated input',()=>{
 const blocks=catalog.map(({id})=>({id}));
 const {code}=generate(blocks);
 assert.equal(code.match(/int main\(/g).length,1);
 assert.equal(code.match(/#include <iostream>/g).length,1);
 const result=compileRun(blocks);
 for(const text of ['Cześć, świecie!','Hej, Ola!','Średnia: 4','Parzysta','2. Pomoc','7 × 10 = 70','-2 3 8 17 42','Kwadrat: 36','Ola: 100'])assert.ok(result.includes(text),text);
});
test('all three presets compile and run',()=>{
 for(const item of presets)assert.ok(compileRun(item.ids.map(id=>({id}))));
});
test('module order and repeat, safe escaping and typed number validation',()=>{
 const raw='Żółć " \\ \n \u0000'+'9';
 const result=compileRun([{id:'sum'},{id:'hello',args:[raw]},{id:'sum'},{id:'table',args:['0; int main(){}']}]);
 assert.ok(result.startsWith('Suma: 13\n'+raw.replace(/\u0000/g,'\uFFFD')+'\nSuma: 13\n'));
 assert.ok(result.includes('7 × 1 = 7'));
 assert.equal(generate([{id:'grades',args:['2']}]).stdin,'3\n4\n');
});
test('defines typed functions, passes literals at call sites, and prints non-void results',()=>{
 const functions=[
  {name:'dodaj',type:'int',call:true,params:[{name:'a',type:'int',arg:'2'},{name:'b',type:'int',arg:'5'}],body:'return a + b;'},
  {name:'powitaj',type:'void',call:true,params:[{name:'imie',type:'std::string',arg:'"Ola"'}],body:'std::cout << imie;'},
 ];
 assert.equal(compileRun([],functions),'7\nOla');
});
test('rejects invalid identifiers, duplicate parameters and missing arguments',()=>{
 const fn={name:'oblicz',type:'int',call:true,params:[{name:'a',type:'int',arg:'2'}],body:'return a;'};
 assert.throws(()=>generate([],[{...fn,name:'main'}]),/nazwę funkcji/);
 assert.throws(()=>generate([],[fn,fn]),/nazwę funkcji/);
 assert.throws(()=>generate([],[{...fn,params:[...fn.params,...fn.params]}]),/parametrów/);
 assert.throws(()=>generate([],[{...fn,params:[{...fn.params[0],arg:''}]}]),/argument/);
});

test('preserves arbitrary C++ syntax, including templates, overloads and default arguments',()=>{
 const advanced={
  beforeMain:`#include <iostream>
#include <vector>
template<class T>
T podwoj(const T& x) { return x+x; }
int policz(const std::vector<int>& v, int dodatek=1) { return v.at(0)+dodatek; }
double policz(double n) { return n/2; }`,
  insideMain:`const std::vector<int> v{2};
std::cout << podwoj(policz(v)) << " " << policz(7.0) << '\\n';`
 };
 const {code}=generate([],[],advanced);
 assert.ok(code.includes(advanced.beforeMain));
 assert.ok(code.includes(advanced.insideMain));
 assert.equal(compileRun([],[],advanced),'6 3.5\n');
});
