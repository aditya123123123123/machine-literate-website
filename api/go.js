import {send} from '../lib/learn.js';
import {normalizeLink,parseLinkPath,clickKind,logClick} from '../lib/links.js';

export function createHandler({log=logClick,env=process.env}={}){return async function handler(req,res){
 res.setHeader('Referrer-Policy','no-referrer');
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return send(res,405);}
 try{
  const params=new URL(req.url,'http://localhost').searchParams;
  const param=key=>req.query&&Object.hasOwn(req.query,key)?req.query[key]:params.getAll(key).length>1?null:params.has(key)?params.get(key):undefined;
  const path=new URL(req.url,'http://localhost').pathname;
  const link=path.startsWith('/go/')?parseLinkPath(path):normalizeLink(param('person'),param('slug'));
  const nolog=params.has('nolog')||!!req.query&&Object.hasOwn(req.query,'nolog');
  if(link&&env.VERCEL_ENV==='production'&&env.DATABASE_URL&&!nolog&&req.headers['sec-gpc']!=='1'&&req.headers.dnt!=='1')await log(link.person,link.slug,clickKind(req.method,req.headers['user-agent']));
 }catch{ /* A malformed link or storage failure must never block the lesson. */ }
 res.setHeader('Location','/lesson/?from=email');return send(res,302);
};}
export default createHandler();
