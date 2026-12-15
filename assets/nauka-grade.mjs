export const WEEK = 7*24*60*60*1000;
export const availableAt = (start,weekIndex) => start === null ? null : start+weekIndex*WEEK;
export function isAvailable(start,weekIndex,now) {return weekIndex===0||(start!==null&&now>=availableAt(start,weekIndex));}

function balanced(s) {
  const close={')':'(',']':'[','}':'{'}, stack=[];
  let quote=null,escape=false;
  for(const c of s){
    if(quote){
      if(escape){escape=false;continue;}
      if(c==='\\'){escape=true;continue;}
      if(c===quote)quote=null;
      continue;
    }
    if(c==='"'||c==="'"){quote=c;continue;}
    if('([{'.includes(c))stack.push(c);
    if(Object.hasOwn(close,c)&&stack.pop()!==close[c])return false;
  }
  return !quote&&!stack.length;
}
function canonical(s,subject,sample) {
  const value=s.trim();
  if(subject==='sql'){
    return value.replace(/'(?:''|[^'])*'|\w+/g,word=>word.startsWith("'")?word:word.toLowerCase()).replace(/\s*([(),=<>;])\s*/g,'$1').replace(/;+$/,'').replace(/\s+/g,' ');
  }
  if(subject==='html'){
    if(sample.startsWith('<'))return value.replace(/\s*\/?>/g,'>').replace(/<'/g,'<').replace(/'([^']*)'/g,'"$1"').replace(/\s*=\s*/g,'=');
    return value.replace(/\s*([:;,()])\s*/g,'$1').replace(/;+$/,'').replace(/\s+/g,' ');
  }
  return value.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g).map((part,i)=>i%2?part:part.replace(/\s*([<>:=+*\/;{}(),-])\s*/g,'$1').replace(/\s+/g,' ')).join('');
}
function markupShape(s){
  const tags=/<\/?([A-Za-z][\w-]*)(?:\s+[^<>]*?)?\s*\/?>/g;
  const voids=new Set(['input','img','br','hr','meta','link','wbr','area','base','col','embed','param','source','track']);
  const stack=[];
  let pos=0,found=false;
  for(const m of s.matchAll(tags)){
    if(/[<>]/.test(s.slice(pos,m.index)))return false;
    const tag=m[1].toLowerCase();
    if(m[0].startsWith('</')){if(stack.pop()!==tag)return false;}
    else if(!voids.has(tag)&&!m[0].endsWith('/>'))stack.push(tag);
    pos=m.index+m[0].length;found=true;
  }
  return found&&!stack.length&&!/[<>]/.test(s.slice(pos));
}
function syntaxOK(s,subject,sample) {
  if(subject==='html'){
    if(sample.startsWith('<'))return balanced(s)&&markupShape(s);
    if(sample.includes(':'))return balanced(s)&&/^[-\w]+\s*:\s*[^;{}]+;?$/.test(s);
    return true;
  }
  if(!balanced(s))return false;
  if(subject==='cpp')return /[;}]$/.test(s)&&!/\breturn\s*[,=]|=\s*[;}]|\bif\s*\(\s*\)/.test(s);
  if(!/^(select|insert|where|limit|group\s+by|order\s+by|on)\b/i.test(sample))return true;
  if(!/^(select|insert|update|delete|where|limit|group\s+by|order\s+by|on|join)\b/i.test(s))return false;
  return !/^(?:SELECT\s*(?:FROM\b|;?$)|INSERT\s+INTO\s*;?$)|\b(?:WHERE|ON|FROM|LIMIT|BY|VALUES)\s*;?$|[=<>+-]\s*;?$/i.test(s);
}
export function grade(input,q,subject) {
  const value=input.trim(), sample=q.accepted[0];
  if(q.accepted.some(answer=>canonical(value,subject,sample)===canonical(answer,subject,sample)))return 'correct';
  return syntaxOK(value,subject,sample)?'different':'syntax';
}
