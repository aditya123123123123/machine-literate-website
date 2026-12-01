import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderCatalog(lessons){
 const ids=new Set(), tracks=new Map();
 for(const l of lessons){
  if(ids.has(l.id)||!['live','soon'].includes(l.status)||!l.title||!l.track||!/^#[0-9a-f]{6}$/i.test(l.color)||!['sort','source','judgment'].includes(l.motif))throw Error('Invalid lesson entry');ids.add(l.id);
  if(l.status==='live'&&(!l.href?.startsWith('/')||l.href.startsWith('//')||!l.steps||!l.minutes))throw Error('Live lessons need a local destination and duration');
  const key=l.track+'|'+l.grades;
  if(!tracks.has(key))tracks.set(key,[]);tracks.get(key).push(l);
 }
 const card=l=>`<article class="lesson-card" data-lesson-id="${escape(l.id)}" data-status="${l.status}" style="--lesson-color:${l.color}"><div class="lesson-motif motif-${l.motif}" aria-hidden="true"><i></i><i></i><i></i><span>${String(l.number).padStart(2,'0')}</span></div><div class="lesson-copy"><p class="lesson-state">Lesson ${escape(l.number)}${l.status==='live'?' · Ready to try':''}</p><h3>${escape(l.title)}</h3><p>${escape(l.takeaway)}</p>${l.status==='live'?`<p class="lesson-meta">${escape(l.steps)} short steps · about ${escape(l.minutes)} min · no sign-up</p><a class="btn btn-dark" href="${escape(l.href)}">Start Lesson ${escape(l.number)} <span aria-hidden="true">→</span></a>`:''}</div>${l.status==='soon'?'<span class="soon-tag">Soon</span>':''}</article>`;
 return '<div class="lesson-grid">'+[...tracks.values()].map(group=>`<section class="lesson-track" aria-label="${escape(group[0].track)}"><div class="track-label"><h2>${escape(group[0].track)}</h2><span>Grades ${escape(group[0].grades)} · No coding needed</span></div>${group.filter(l=>l.status==='live').map(card).join('')}${group.some(l=>l.status==='soon')?'<p class="up-next-label">Up next</p>':''}<div class="up-next">${group.filter(l=>l.status==='soon').map(card).join('')}</div></section>`).join('')+'</div>';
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
