import {send} from '../lib/learn.js';
import {normalizeSlug,clickKind,logClick} from '../lib/links.js';

export function createHandler({log=logClick,env=process.env}={}){return async function handler(req,res){
 res.setHeader('Referrer-Policy','no-referrer');
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return send(res,405);}
 try{
  const params=new URL(req.url,'http://localhost').searchParams;
  const slug=normalizeSlug(req.query&&Object.hasOwn(req.query,'slug')?req.query.slug:params.getAll('slug').length===1?params.get('slug'):null);
  const nolog=params.has('nolog')||!!req.query&&Object.hasOwn(req.query,'nolog');
  if(slug&&env.VERCEL_ENV==='production'&&env.DATABASE_URL&&!nolog&&req.headers['sec-gpc']!=='1'&&req.headers.dnt!=='1')await log(slug,clickKind(req.method,req.headers['user-agent']));
 }catch{ /* A malformed link or storage failure must never block the lesson. */ }
 res.setHeader('Location','/lesson/?from=email');return send(res,302);
};}
export default createHandler();
