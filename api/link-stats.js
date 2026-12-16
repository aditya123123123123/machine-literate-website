import {authorized,send} from '../lib/learn.js';
import {aggregateLinks,readClicks} from '../lib/links.js';

export function createHandler({read=readClicks,env=process.env}={}){return async function handler(req,res){
 if(!authorized(req.headers.authorization,env.ANALYTICS_TOKEN))return send(res,401);
 if(req.method!=='GET'){res.setHeader('Allow','GET');return send(res,405);}
 if(env.VERCEL_ENV!=='production')return send(res,200,{dryRun:true,links:[]});
 if(!env.DATABASE_URL)return send(res,503);
 try{return send(res,200,{dryRun:false,links:aggregateLinks(await read())});}catch{return send(res,503);}
};}
export default createHandler();
