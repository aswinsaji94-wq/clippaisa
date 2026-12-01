import {get,put} from '@vercel/blob';
import {randomUUID} from 'node:crypto';
import {Readable} from 'node:stream';

const signatures=[
 {kind:'source',ext:'mp4',type:'video/mp4',valid:b=>b.length>12&&b.toString('ascii',4,8)==='ftyp'},
 {kind:'thumbnail',ext:'png',type:'image/png',valid:b=>b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))},
 {kind:'thumbnail',ext:'jpg',type:'image/jpeg',valid:b=>b[0]===255&&b[1]===216&&b[2]===255},
 {kind:'thumbnail',ext:'webp',type:'image/webp',valid:b=>b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'},
 {kind:'evidence',ext:'png',type:'image/png',valid:b=>b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))},
 {kind:'evidence',ext:'jpg',type:'image/jpeg',valid:b=>b[0]===255&&b[1]===216&&b[2]===255},
 {kind:'evidence',ext:'webp',type:'image/webp',valid:b=>b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'}
];
export default async function handler(req,res){
 try{
  if(req.method==='POST'){
   if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:'Invalid request origin.'});
   const kind=String(req.query.kind||'');
   if(!['source','thumbnail','evidence'].includes(kind))return res.status(400).json({error:'Choose a valid upload type.'});
   const encoded=req.body?.file;
   if(typeof encoded!=='string'||encoded.length>4.2*1024*1024||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return res.status(413).json({error:'Select a file of up to 3 MB.'});
   const data=Buffer.from(encoded,'base64');
   if(data.length>3*1024*1024||data.length<12)return res.status(413).json({error:'Select a file of up to 3 MB.'});
   const format=signatures.find(x=>x.kind===kind&&x.valid(data));
   if(!format)return res.status(415).json({error:'Unsupported file format.'});
   const key=randomUUID()+'.'+format.ext;
   await put('pilot/media/'+key,data,{access:'private',addRandomSuffix:false,contentType:format.type});
   return res.status(200).json({path:'/api/media?key='+key});
  }
  if(req.method==='GET'){
   const key=String(req.query.key||'');
   if(!/^[0-9a-f-]{36}\.(mp4|png|jpg|webp)$/.test(key))return res.status(404).end();
   const item=await get('pilot/media/'+key,{access:'private'});
   if(!item?.stream)return res.status(404).end();
   res.setHeader('Content-Type',({mp4:'video/mp4',png:'image/png',jpg:'image/jpeg',webp:'image/webp'})[key.split('.').pop()]);
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Cache-Control','public, max-age=3600');
   return Readable.fromWeb(item.stream).pipe(res);
  }
  res.setHeader('Allow','GET, POST');return res.status(405).end();
 }catch(e){console.error('Media request failed:',e.name);return res.status(503).json({error:'Media is temporarily unavailable. Please try again.'})}
}

