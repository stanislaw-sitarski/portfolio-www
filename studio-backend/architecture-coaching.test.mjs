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

test('compact L and U outlines close, and derive each opening’s orientation',()=>{
 const l={title:'L',corners:[[0,0],[5,0],[5,2],[8,2],[8,7],[0,7]],openings:[[4,7,'doorDouble'],[8,4,'window']]};
 const u={title:'U',corners:[[0,0],[3,0],[3,3],[6,3],[6,0],[9,0],[9,8],[0,8]],openings:[[4,8,'door'],[0,5,'window'],[9,5,'window']]};
 for(const [outline,prompt,coords] of [[l,'Obrys 8×7 m',[[4,7,'doorDouble',0],[8,4,'window',1]]],[u,'Obrys 9×8 m',[[4,8,'door',0],[0,5,'window',1],[9,5,'window',1]]]]){
  const r=inspect({outline},prompt);
  assert.ok(r.plan,JSON.stringify(r));
  coords.forEach(([x,y,type,rotation])=>assert.deepEqual(r.plan.cells[y*10+x],{type,rotation}));
 }
 for(const corners of [[[0,0],[5,0],[3,3],[0,3]],[[0,0],[5,0],[5,4],[2,4],[2,0],[0,0]]]){
  assert.ok(inspect({outline:{...l,corners}},'Obrys 8×7 m').error);
 }
 assert.ok(inspect({outline:{...l,openings:[[5,2,'door']]}},'Obrys 8×7 m').error);
});

test('editOpenings patches just the holes and orients a double door on a vertical wall',()=>{
 const prior=rectangleTiles({width:9,depth:6,door:{wall:'left',offset:2}});
 const r=checkArchitectureAnswer({editOpenings:{remove:[[0,3]],add:[[9,5,'doorDouble']]}},'Zachowaj obrys.',normalizeProposedFloorPlan,prior);
 assert.ok(r.plan,JSON.stringify(r));
 assert.deepEqual(r.plan.cells[30],{type:'wall',rotation:1});
 assert.deepEqual(r.plan.cells[59],{type:'doorDouble',rotation:1});
 assert.equal(r.plan.cells.filter(x=>x?.type==='wall').length,prior.tiles.filter(t=>t[2]==='wall').length);
 assert.ok(checkArchitectureAnswer({editOpenings:{remove:[],add:[[3,3,'door']]}},'Zachowaj obrys.',normalizeProposedFloorPlan,prior).error);
 const wronglyRotated={title:'raw',tiles:prior.tiles.map(t=>t[2]==='door'?[t[0],t[1],t[2],0]:t)};
 const fixed=inspect({plan:wronglyRotated},'Obrys 9×6 m');
 assert.deepEqual(fixed.plan.cells[30],{type:'door',rotation:1});
});

import {architecturePriorContext} from './architecture-validate.js';
test('Qwen receives a compact factual description of a previous rectangle',()=>{
 const prior=rectangleTiles({width:8,depth:5,door:{wall:'bottom',offset:3}});
 assert.deepEqual(architecturePriorContext(prior),{
  title:'Rzut pokoju',shape:'rectangle',width:8,depth:5,origin:[0,2],
  openings:[{wall:'bottom',from:'left',offset:3,type:'door'}],objects:[]
 });
 const cross=crossTiles({center:5,arm:2});
 assert.equal(architecturePriorContext(cross),cross);
});
test('new opening positions may reference either endpoint without asking Qwen to subtract',()=>{
 const prior=rectangleTiles({width:9,depth:7,door:{wall:'top',offset:1}});
 const u={editOpenings:{clear:['door'],add:[
  {wall:'right',from:'bottom',offset:2,type:'doorDouble'},
  {wall:'bottom',from:'right',offset:4,type:'window'}
 ]}};
 const r=checkArchitectureAnswer(u,'Zachowaj obrys.',normalizeProposedFloorPlan,prior);
 assert.equal(r.plan.cells[6*10+9].type,'doorDouble');
 assert.equal(r.plan.cells[6*10+9].rotation,1);
 assert.equal(r.plan.cells[8*10+5].type,'window');
 assert.equal(r.plan.cells[11].type,'wall');
 for(const bad of [{from:'right',offset:2},{from:'bottom',offset:0},{from:'bottom',offset:7}]){
  const u={editOpenings:{add:[{wall:'right',type:'window',...bad}]}};
  assert.ok(checkArchitectureAnswer(u,'Zachowaj obrys.',normalizeProposedFloorPlan,prior).error);
 }
});
