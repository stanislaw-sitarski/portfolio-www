import {tracks} from './nauka-data.mjs';
import {isAvailable,grade} from './nauka-grade.mjs';

export const keyFor=(track,i)=>track.id+':'+track.levels[i].id;
const locations=new Map(tracks.flatMap(track=>track.levels.map((level,i)=>[keyFor(track,i),{track,level,i}])));
export const empty=()=>({started:null,done:[],drafts:{}});
const format='s8t1a3-nauka';
const validDate=(value,now)=>Number.isSafeInteger(value)&&value>=1&&value<=now;
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export function normalize(raw,now=Date.now()){
 const result=empty();
 if(Array.isArray(raw))raw={done:raw};
 if(!record(raw))return result;
 result.started=validDate(raw.started,now)?raw.started:null;
 const wanted=new Set(Array.isArray(raw.done)?raw.done.filter(id=>locations.has(id)):[]);
 for(const track of tracks)for(let i=0;i<track.levels.length;i++){
  const id=keyFor(track,i);
  if(!wanted.has(id)||!isAvailable(result.started,i,now))break;
  result.done.push(id);
 }
 if(!record(raw.drafts)||result.started===null)return result;
 for(const [id,value] of Object.entries(raw.drafts)){
  const location=locations.get(id);
  if(!location||!record(value)||result.done.includes(id))continue;
  const {track,level,i}=location;
  if(!isAvailable(result.started,i,now)||!track.levels.slice(0,i).every((_,j)=>result.done.includes(keyFor(track,j))))continue;
  const index=value.index;
  if(!Number.isSafeInteger(index)||index<0||index>=level.questions.length||!validDate(value.updated,now))continue;
  const question=level.questions[index];
  const answer=question.accepted?(typeof value.answer==='string'?value.answer.slice(0,1200):''):(Number.isInteger(value.answer)&&value.answer>=0&&value.answer<question.choices.length?value.answer:null);
  result.drafts[id]={index,answer,correct:value.correct===true&&(question.accepted?grade(answer,question,question.subject||track.id)==='correct':answer===question.answer),updated:value.updated};
 }
 return result;
}
export function merge(a,b,now=Date.now()){
 const ta=validDate(a.started,now)?a.started:null,tb=validDate(b.started,now)?b.started:null;
 const started=ta===null?tb:tb===null?ta:Math.min(ta,tb);
 const drafts={...a.drafts};
 for(const [id,value] of Object.entries(b.drafts)){
  const prev=drafts[id];
  const rank=d=>d.index*2+Number(d.correct);
  if(!prev||rank(value)>rank(prev)||(rank(value)===rank(prev)&&value.updated>prev.updated))drafts[id]=value;
 }
 return normalize({started,done:[...a.done,...b.done],drafts},now);
}
export function backup(progress){return JSON.stringify({format,version:1,progress},null,2)+'\n';}
export function parseBackup(text,now=Date.now()){
 if(typeof text!=='string'||text.length>100000)throw Error('Kopia jest za duża.');
 const raw=JSON.parse(text);
 if(!record(raw)||raw.format!==format||raw.version!==1||!record(raw.progress)||!Array.isArray(raw.progress.done)||!record(raw.progress.drafts))throw Error('To nie jest obsługiwana kopia „Na lekcję”.');
 const normalized=normalize(raw.progress,now);
 if(normalized.done.length!==new Set(raw.progress.done).size||Object.keys(normalized.drafts).length!==Object.keys(raw.progress.drafts).length||(raw.progress.started!==null&&normalized.started===null)){
  throw Error('Kopia zawiera niezgodny postęp lub datę. Sprawdź zegar urządzenia.');
 }
 return normalized;
}

// Only course dates and solved-question checkpoints leave the browser.
export function forSync(raw,now=Date.now()){
 const p=normalize(raw,now);
 for(const draft of Object.values(p.drafts)){draft.answer=null;draft.correct=false;}
 return p;
}
