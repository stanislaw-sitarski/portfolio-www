const ids=new Set(['owner-bluef15','owner-blueb52','owner-blue747','owner-bluef14','owner-blueconcorde','owner-bluerally','owner-bluepikes','owner-bluewheel','owner-bluerunway']);
const limit=700000;
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const result=(data,status)=>Response.json(data,{status,headers:noStore});
const key=id=>'owner-blueprint-v1:'+id;
function validWebp(data){
 if(data.length<32)return false;
 const a=(i,j)=>String.fromCharCode(...data.slice(i,j));
 return a(0,4)==='RIFF'&&a(8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(a(12,16))&&new DataView(data.buffer,data.byteOffset,data.byteLength).getUint32(4,true)===data.length-8;
}
export async function readPrivateBlueprint(env,id){
 if(!ids.has(id))return result({error:'Nieznana plansza.'},404);
 const file=await env.SESSIONS.get(key(id),'arrayBuffer');
 if(!file?.byteLength)return result({error:'Plansza nie została jeszcze wgrana.'},404);
 return new Response(file,{headers:{...noStore,'Content-Type':'image/webp','Content-Security-Policy':"sandbox; default-src 'none'",'X-Robots-Tag':'noindex, noarchive'}});
}
export async function privateBlueprintEndpoint(req,env,owner,url){
 if(!owner)return result({error:'Plansze są dostępne tylko dla właściciela.'},403);
 const id=url.searchParams.get('id');
 if(req.method==='GET'){
  if(!id)return result({items:[...ids]},200);
  return readPrivateBlueprint(env,id);
 }
 if(req.method!=='PUT'||req.headers.get('Origin')!==url.origin)return result({error:'Niedozwolone żądanie.'},403);
 if(!ids.has(id)||req.headers.get('Content-Type')!=='image/webp'||!req.body)return result({error:'Wybierz prawidłową planszę WebP.'},400);
 const rd=req.body.getReader(), chunks=[];
 let size=0;
 for(;;){
  const next=await rd.read();if(next.done)break;
  size+=next.value.byteLength;
  if(size>limit){await rd.cancel();return result({error:'Plansza jest za duża.'},413);}
  chunks.push(next.value);
 }
 const bytes=new Uint8Array(size);
 let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 if(!validWebp(bytes))return result({error:'Niepoprawny plik WebP.'},400);
 await env.SESSIONS.put(key(id),bytes.buffer);
 return result({ok:true,id},200);
}
