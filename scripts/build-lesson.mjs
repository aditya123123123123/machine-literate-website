import {createHash} from 'node:crypto';
import {patchLessonSources} from './lesson-sources.mjs';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, writeFile, readdir, access, rename } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = resolve(process.env.LESSON_SOURCE || join(root, '../../prototypes/lesson-1-katie'));
const git = (...args) => execFileSync('git', ['-C', source, ...args], {encoding:'utf8'}).trim();
if (git('status','--porcelain','--untracked-files=no')) throw new Error('Lesson source must have no tracked changes');
const sha = git('rev-parse','HEAD');
const out = join(root,'public/lesson');
// Root asset aliases are generated copies, identical in static hosting and local preview.
const dirs = ['art','creatures','fonts','models'];
let previous;
try { previous=JSON.parse(await readFile(join(out,'build-info.json'),'utf8')); } catch {}
for (const dir of dirs) {
  try { await access(join(root,'public',dir)); if (!previous?.rootAssetCopies?.includes(dir)) throw new Error(`Root asset collision: ${dir}`); }
  catch(e) { if (e.code !== 'ENOENT') throw e; }
}
execFileSync(process.execPath,[join(source,'node_modules/vite/bin/vite.js'),'build','--base','/lesson/','--outDir',out,'--emptyOutDir','--minify','false'],{cwd:source,stdio:'inherit',env:{...process.env,VITE_LESSON_BUILD:sha.slice(0,12)}});
// The source's facilitator recorder is for private testing, not public learners.
// Patch only generated output; fail closed if the source shape changes.
let disabled=0;
for(const name of await readdir(join(out,'assets'))) if(name.endsWith('.js')) {
 const path=join(out,'assets',name);let code=await readFile(path,'utf8');
 const pattern=/const noLog = new URLSearchParams\(location.search\).has\(["']nolog["']\);/g;
 code=code.replace(pattern,()=>{disabled++;return 'const noLog = true; // Public build: facilitator telemetry disabled.';});
 if(code.includes('class LessonAnalytics {')) {
  code=patchLessonSources(code);
  const next=`index-${createHash('sha256').update(code).digest('hex').slice(0,12)}.js`;
  const html=join(out,'index.html');
  await writeFile(html,(await readFile(html,'utf8')).replaceAll(name,next));
  await writeFile(path,code);await rename(path,join(out,'assets',next));
 } else await writeFile(path,code);
}
if(disabled!==1) throw new Error(`Expected one telemetry gate; found ${disabled}. Do not serve this build.`);
for(const dir of dirs) await cp(join(out,dir),join(root,'public',dir),{recursive:true,force:true});
await mkdir(join(root,'public/assets/fonts'),{recursive:true});
for(const name of ['nunito-latin-variable.woff2','OFL.txt']) await cp(join(out,'fonts',name),join(root,'public/assets/fonts',name));
await writeFile(join(out,'build-info.json'),JSON.stringify({sourceCommit:sha,base:'/lesson/',localTelemetry:false,anonymousAnalyticsVersion:3,sourcePatch:'scripts/lesson-sources.mjs',rootAssetCopies:dirs},null,2)+'\n');
if(git('status','--porcelain','--untracked-files=no')) throw new Error('Source changed during build');
console.log(`Lesson built from ${sha}; local telemetry disabled; source untouched.`);
