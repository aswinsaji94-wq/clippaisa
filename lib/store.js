import {get, put} from '@vercel/blob';
const path = 'pilot/workspace-v1.json';
export async function read(){
  const item = await get(path, {access:'private',useCache:false});
  if (!item || item.statusCode === 404) return {state:{users:[],campaigns:[],clips:[],sessions:[]},etag:null};
  if (!item.stream || !item.blob.etag) throw Error('Storage read failed');
  return {state:await new Response(item.stream).json(),etag:item.blob.etag};
}
export async function save(state,etag){
  await put(path,JSON.stringify(state),{access:'private',addRandomSuffix:false,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{}),contentType:'application/json'});
}
