import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewProject} from './project-review.mjs';

test('C++ checks avoid treating comments and quoted literals as entry points or streams',()=>{
 for(const code of ['// int main() { std::cout; }\nint counter;', 'const auto s=R"delimiter(main() std::cout)delimiter";', 'const auto s="main() std::cout";', '/* main() std::cin */\nint x;']){
   const rows=reviewProject('cpp',{code},'prog.cpp');
   assert.equal(rows[0].status,'info');
   assert.ok(!rows.some(row=>row.title==='Wczytywanie i wypisywanie'));
 }
});
test('C++ reports recognizable entry point and standard header, without running anything',()=>{
 const rows=reviewProject('cpp',{code:'#include <iostream>\nint main() {std::cout << 1;}'},'prog.cpp');
 assert.deepEqual(rows.map(row=>row.status),['ok','ok','info','info']);
 assert.ok(rows.at(-1).detail.includes('prog.cpp'));
 assert.equal(reviewProject('cpp',{code:'  '})[0].status,'warn');
});
