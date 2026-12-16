import {authorized,body,send} from '../lib/learn.js';
import {normalizeSlug,logSends,undoSends} from '../lib/links.js';

export function createHandler({add=logSends,undo=undoSends,env=process.env}={}){return async function handler(req,res){
 if(!authorized(req.headers.authorization,env.ANALYTICS_TOKEN))return send(res,401);
 if(!['POST','DELETE'].includes(req.method)){res.setHeader('Allow','POST, DELETE');return send(res,405);}
 let person,emails;
 try{const value=await body(req);person=normalizeSlug(value?.person,24);emails=value?.emails;if(!person||req.method==='POST'&&(!Number.isInteger(emails)||emails<1||emails>500))throw Error('input');}catch{return send(res,400);}
 if(env.VERCEL_ENV!=='production')return send(res,200,{dryRun:true});
 if(!env.DATABASE_URL)return send(res,503);
 try{if(req.method==='POST')await add(person,emails);else await undo(person);return send(res,200,{dryRun:false});}catch{return send(res,503);}
};}
export default createHandler();
