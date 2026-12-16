import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareCode} from './workshop.mjs';
test('comparison is read-only and reports first changed line',()=>{
 assert.equal(compareCode('a\nb','a\nb'),null);
 const diff=compareCode('a\n<div>x</div>\nc','a\n<div>y</div>\nc');
 assert.equal(diff.line,2);
 assert.equal(diff.current.changed,'x');
 assert.equal(diff.saved.changed,'y');
 assert.equal(diff.current.after,'</div>\nc');
});
test('comparison handles insertion and limits the excerpt',()=>{
 const inOnly=compareCode('hello','hello world');
 assert.equal(inOnly.current.changed,'');
 assert.equal(inOnly.saved.changed,' world');
 const long=compareCode('a'.repeat(8000)+'c'.repeat(1500),'a'.repeat(8000)+'d'.repeat(1500));
 assert.ok(long.current.omittedBefore);
 assert.ok(long.current.truncated);
 assert.equal(long.current.changed.length,1200);
 assert.equal(long.current.before.length,120);
});
