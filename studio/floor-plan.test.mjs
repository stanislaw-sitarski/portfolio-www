import test from 'node:test';
import assert from 'node:assert/strict';
import {floorPlanSource} from '../_studio-private/architecture-content.js';
const {readFloorPlan}=await import('data:text/javascript;base64,'+Buffer.from(floorPlanSource).toString('base64'));

test('restores allowed floor plan blocks, rejecting oversized and malformed saved plans',()=>{
 const cells=Array(80).fill(null),title='Pokój próbny';
 cells[2]={type:'window',rotation:1,ignoredField:'not retained'};
 const restored=readFloorPlan(JSON.stringify({title,cells}));
 assert.deepEqual(restored.cells[2],{type:'window',rotation:1});
 assert.equal(restored.title,title);
 for(const cell of [{type:'constructor',rotation:0},{type:'wall',rotation:5},false,[],1]){
  cells[2]=cell;assert.equal(readFloorPlan(JSON.stringify({title,cells})),null);
 }
 assert.equal(readFloorPlan(JSON.stringify({title,cells:[]})),null);
 assert.equal(readFloorPlan(JSON.stringify({title:'x'.repeat(81),cells:Array(80).fill(null)})),null);
});

test('migrates 10 by 8 plans and validates sparse panned coordinates',()=>{
 const legacy=Array(80).fill(null);legacy[79]={type:'wall',rotation:0};
 assert.equal(readFloorPlan(JSON.stringify({title:'Poprzedni',cells:legacy})).cells.length,100);
 assert.deepEqual(readFloorPlan(JSON.stringify({title:'Północ',tiles:[[-15,26,{type:'doorDouble',rotation:2}]],view:[-20,20]})).tiles,[[-15,26,{type:'doorDouble',rotation:2}]]);
 assert.equal(readFloorPlan(JSON.stringify({title:'Błędny',tiles:[[1.2,0,{type:'wall',rotation:0}]]})),null);
});
