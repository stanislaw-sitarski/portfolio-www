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

import {checkArchitectureAnswer,hasClosedEnvelope} from './architecture-validate.js';
import {normalizeProposedFloorPlan} from './worker.js';
const inspect=(r,p)=>checkArchitectureAnswer(r,p,normalizeProposedFloorPlan);

test('connected outlines stay closed at real doors and windows',()=>{
 for(let center=3;center<=9;center++)for(let arm=2;arm<center;arm++){
  const plan=crossTiles({center,arm,layout:'rotated',stairsTop:true,stairsLeft:true,windowRight:true,doorBottom:true,doubleDoor:true});
  const result=inspect({cross:{center,arm,layout:'rotated',stairsTop:true,stairsLeft:true,windowRight:true,doorBottom:true,doubleDoor:true}},'Obrys '+(2*center+arm)+'×'+(2*center+arm)+' m');
  assert.ok(result.plan,JSON.stringify(result));
  assert.equal(hasClosedEnvelope(plan.tiles.filter(t=>!['stairs','table'].includes(t[2]))),true);
 }
});
test('reject the reported false corners and an open outline',()=>{
 const shape=crossTiles({center:4,arm:2,layout:'rotated'});
 const closed=shape.tiles.map(t=>[...t]);
 assert.ok(inspect({plan:{title:'Plus',tiles:closed}},'Pełny obrys 10×10 m').plan);
 const wrong=closed.find(t=>t[0]===4&&t[1]===2);
 wrong[2]='corner';wrong[3]=0;
 assert.match(inspect({plan:{title:'Plus',tiles:closed}},'Pełny obrys 10×10 m').error,/zamkniętego obrysu/);
});
test('catch conflicting dimensions, duplicates, malformed output, while keeping clarifications',()=>{
 assert.match(inspect({cross:{center:4,arm:2}},'Cały pokój ma mieć 10×10 m').error,/8 × 8/);
 assert.ok(inspect({cross:{center:4,arm:2}},'Widok planszy 10×10.').plan);
 assert.ok(inspect({room:{width:4.3,depth:3.8,door:null}},'Obrys 4,3×3,8 m').plan);
 assert.match(inspect({plan:{title:'Powtórka',tiles:[[1,1,'wall',0],[1,1,'door',0]]}},'Szkic').error,/jeden element na pole/);
 assert.match(inspect('{nie ma końca','Szkic').error,/JSON/);
 assert.deepEqual(inspect({message:'Który wymiar mam zachować?'},'Wymiary są sprzeczne.'),{message:'Który wymiar mam zachować?'});
});
