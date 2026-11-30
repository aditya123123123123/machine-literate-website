import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderCatalog(lessons){
 const ids=new Set();
 return '<div class="lesson-grid">'+lessons.map(l=>{
  if(ids.has(l.id)||!['live','soon'].includes(l.status)||!l.title||!l.track)throw Error('Invalid lesson entry');ids.add(l.id);
  if(l.status==='live'&&(!l.href?.startsWith('/')||l.href.startsWith('//')||!l.steps||!l.minutes))throw Error('Live lessons need a local destination and duration');
  const live=l.status==='live';
  return `<article class="lesson-card" data-lesson-id="${escape(l.id)}" data-status="${l.status}"><div><p class="lesson-state">LESSON ${escape(l.number)} · ${live?'READY TO TRY':'COMING SOON'}</p><h3>${escape(l.title)}</h3><p>${escape(l.takeaway)}</p>${live?`<p class="lesson-meta">${escape(l.steps)} short steps · about ${escape(l.minutes)} min · no sign-up</p><a class="btn btn-dark" href="${escape(l.href)}">Start Lesson ${escape(l.number)} <span aria-hidden="true">↗</span></a>`:'<p class="coming-note">Coming soon</p>'}</div>${l.thumbnail?`<img class="lesson-thumbnail" src="${escape(l.thumbnail)}" alt="" loading="lazy">`:live&&l.id==='how-ai-learns'?'<div class="lesson-specimen" aria-label="Lesson preview: examples teach the AI what to look for"><span class="specimen-label">YOU CHOOSE THE EXAMPLES</span><div class="specimen-rule">What did the<br>AI learn?</div><div class="specimen-examples"><span>The right clue?</span><span>A shortcut?</span></div><span class="specimen-caption">Try it. Change it. Try again.</span></div>':''}</article>`;
 }).join('')+'</div>';
}
export function buildCatalog(){
 const lessons=JSON.parse(readFileSync(resolve(root,'public/assets/lessons.json'),'utf8'));
 const html=renderCatalog(lessons);
 for(const name of ['index','lessons']){
  const file=resolve(root,`public/${name}.html`),text=readFileSync(file,'utf8');
  if(!text.includes('<!-- LESSON_CATALOG_START -->'))throw Error(`Missing catalog markers in ${name}`);
  const next=text.replace(/<!-- LESSON_CATALOG_START -->[\s\S]*?<!-- LESSON_CATALOG_END -->/,`<!-- LESSON_CATALOG_START -->${html}<!-- LESSON_CATALOG_END -->`);
  if(next!==text)writeFileSync(file,next);
 }
 return lessons.length;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(`Built ${buildCatalog()} catalog entries into home and /lessons.`);
