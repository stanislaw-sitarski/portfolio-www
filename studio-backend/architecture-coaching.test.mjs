import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureInstructions,crossTiles,rectangleTiles,specifiedCross} from './architecture-chat.js';

test('model can return the rotated cross compactly for different measurements',()=>{
 const plan=crossTiles({center:5,arm:3,layout:'rotated',stairsTop:true,stairsLeft:true,windowRight:true,doorBottom:true,doubleDoor:true});
 assert.match(plan.caption,/Obrys 13 × 13 m/);
 const at=(x,y)=>plan.tiles.find(t=>t[0]===x&&t[1]===y)?.slice(2);
 assert.deepEqual(at(5,3),['wall',1]);
 assert.equal(plan.tiles.filter(t=>t[2]==='stairs').length,2);
 assert.equal(plan.tiles.filter(t=>t[2]==='window').length,4);
 assert.equal(plan.tiles.filter(t=>t[2]==='doorDouble').length,1);
 assert.equal(crossTiles({center:5,arm:3,layout:'rotated'}).tiles.some(t=>['stairs','window','door'].includes(t[2])),false);
 assert.equal(crossTiles({center:5,arm:3,layout:'invented'}),null);
 assert.match(architectureInstructions,/"layout":"rotated"/);
});
test('a standard room can explicitly have no doors',()=>{
 const room=rectangleTiles({width:6,depth:4,door:null});
 assert.match(room.caption,/6 × 4 m. Bez drzwi/);
 assert.equal(room.tiles.filter(t=>t[2]==='door').length,0);
 assert.equal(rectangleTiles({width:6,depth:4}),null);
});
