const chapters = [
  { title: 'Foundations', sub: 'simplicial sets', idea: 'Start from objects, arrows, and diagrams. We will connect familiar category language to simplicial sets only when the basics feel steady.' },
  { title: 'Building ∞-categories', sub: 'higher morphisms', idea: 'First learn what changes when arrows have homotopies between them, and those homotopies can themselves relate.' },
  { title: 'Functors & constructions', sub: 'moving between worlds', idea: 'Track how categories relate through functors, natural transformations, and constructions that preserve structure.' },
  { title: 'Limits & colimits', sub: 'universal patterns', idea: 'Build the idea of a universal object from ordinary examples before moving to the ∞-categorical version.' },
  { title: 'Higher categorical tools', sub: 'fibrations & friends', idea: 'Take technical constructions in small pieces. We will pause for set theory, algebra, or logic whenever it becomes a hidden prerequisite.' },
  { title: 'Higher topoi', sub: 'the central theory', idea: 'Use familiar sheaves and gluing as a bridge toward ∞-topoi, and keep the difference between an analogy and a theorem visible.' },
  { title: 'Applications', sub: 'topology & descent', idea: 'Return to classical topology and ask what the higher-topos viewpoint lets us express or prove.' }
];
const lessons = [
  { title: 'What is a category?', intro: 'Before the “higher” part, let’s make sure the ordinary version feels familiar: objects, arrows, and a way to compose arrows.', tags: ['objects','arrows','composition'], prompt: 'Let’s begin with the ordinary idea of a category. Start from everyday maps or routes, and check my understanding one small step at a time.' },
  { title: 'What is a simplicial set?', intro: 'A simplicial set is built from points, edges, triangles, and their higher-dimensional cousins, with rules that remember how faces fit together.', tags: ['vertices','edges','simplices'], prompt: 'Explain a simplicial set from the beginning, using points, edges, and filled triangles. Ask me one gentle question.' },
  { title: 'What makes a category “∞”?', intro: 'The first step is ordinary objects and arrows. The next is allowing paths between arrows, and coherent paths between those paths.', tags: ['objects','morphisms','homotopies'], prompt: 'Explain the idea of an ∞-category carefully. Begin with the ordinary category version, then add only one new layer.' },
  { title: 'A functor as a structure-preserving map', intro: 'A functor sends objects to objects and arrows to arrows while respecting identity arrows and composition.', tags: ['objects','arrows','structure'], prompt: 'Give me a simple example of a functor between small categories. First check I understand what a function is.' },
  { title: 'A limit as a universal solution', intro: 'Before formulas, think of a limit as the most general way to make several constraints fit together at once.', tags: ['constraints','universal','diagram'], prompt: 'Build the idea of a limit from an easy concrete example. If needed, step back to equations and sets.' },
  { title: 'Why sheaves glue local data', intro: 'A sheaf keeps track of information on small regions and a rule for making compatible local pieces into global information.', tags: ['local data','compatibility','gluing'], prompt: 'Explain what a sheaf is using a familiar picture of local information being glued together. Start at school level.' },
  { title: 'What is an ∞-topos?', intro: 'An ∞-topos is a higher-categorical setting that behaves in key ways like a category of spaces or sheaves.', tags: ['spaces','sheaves','descent'], prompt: 'Give me an intuitive first picture of an ∞-topos, then carefully distinguish the picture from the formal definition.' }
];
const STORE = 'mathStudyRoom.v1';
const IAS_PDF_URL = 'https://www.math.ias.edu/~lurie/papers/HTT.pdf';
const IAS_PDF_PAGES = 949;
const initial = { page: 1, totalPages: 735, chapter: 0, readPages: [], notes: [], pdfName: '', pdfSource: '', level: 'school', accessCode: '' };
let state = { ...initial, ...safeRead() };
let importedPdfUrl = null;
let selectedArrows = [];
const $ = id => document.getElementById(id);

function safeRead() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
function persist() { localStorage.setItem(STORE, JSON.stringify(state)); updateProgress(); }
function openBookDb() {
  return new Promise((resolve,reject)=>{const req=indexedDB.open('mathStudyRoomBooks',1);req.onupgradeneeded=()=>req.result.createObjectStore('pdfs');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
}
async function savePdfBlob(blob) { const db=await openBookDb(); return new Promise((resolve,reject)=>{const tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').put(blob,'current');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)}); }
async function readPdfBlob() { const db=await openBookDb(); return new Promise((resolve,reject)=>{const req=db.transaction('pdfs','readonly').objectStore('pdfs').get('current');req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error)}); }
function toast(message) { const box = $('toast'); box.textContent = message; box.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => box.classList.remove('show'), 2100); }
function currentLesson() { return lessons[state.chapter] || lessons[0]; }
function updateProgress() {
  const percent = Math.min(100, Math.round(state.readPages.length / state.totalPages * 100));
  $('bookProgress').textContent = `${percent}%`;
  $('progressBar').style.width = `${percent}%`;
  $('pageNumber').value = state.page;
  $('mobilePage').textContent = `Page ${state.page} / ${state.totalPages}`;
  $('pageTotal').textContent = `/ ${state.totalPages}`;
  $('editionLabel').textContent = state.pdfSource==='ias' ? `· IAS PDF · ${state.totalPages} pages` : `· ${state.totalPages}-page version`;
  renderChapters();
}
function renderChapters() {
  $('chapterList').innerHTML = chapters.map((c,i) => `<button class="chapter-button ${i===state.chapter?'active':''}" data-chapter="${i}"><span class="chapter-no">${String(i+1).padStart(2,'0')}</span><span>${c.title}<small style="display:block;font-size:9px;font-weight:400;opacity:.72;margin-top:2px">${c.sub}</small></span><span class="chapter-state">${i===state.chapter?'•':''}</span></button>`).join('');
  document.querySelectorAll('.chapter-button').forEach(btn => btn.addEventListener('click', () => selectChapter(Number(btn.dataset.chapter))));
}
function selectChapter(index) {
  state.chapter = Math.max(0, Math.min(chapters.length-1,index));
  const lesson = currentLesson();
  $('chapterHeading').textContent = chapters[index].title;
  $('lessonTitle').textContent = lesson.title;
  $('lessonIntro').textContent = chapters[index].idea;
  $('conceptPills').innerHTML = lesson.tags.map(tag=>`<span>${tag}</span>`).join('');
  document.querySelector('.context-chip span').textContent = `Using today’s idea: ${lesson.title.toLowerCase()}`;
  persist(); closeSidebar();
}
function setPage(value) {
  const page = Math.min(state.totalPages, Math.max(1, Number(value)||1));
  state.page = page;
  $('pageNumber').value = page;
  if (importedPdfUrl) $('pdfFrame').src = `${importedPdfUrl}#page=${page}`;
  else if (state.pdfSource==='ias') $('pdfFrame').src = `${IAS_PDF_URL}#page=${page}`;
  persist();
}
function markRead() {
  if (!state.readPages.includes(state.page)) state.readPages.push(state.page);
  state.readPages.sort((a,b)=>a-b);
  persist();
  $('markRead').classList.add('done'); $('markRead').innerHTML = '✓ <span>Understood</span>';
  toast(`Page ${state.page} saved to your progress`);
}
function closeSidebar() { $('sidebar').classList.remove('open'); $('scrim').classList.remove('show'); }
function addMessage(text, who='user') {
  const row=document.createElement('div'); row.className=`message ${who==='user'?'user-message':''}`;
  const avatar=document.createElement('div'); avatar.className='avatar'; avatar.textContent=who==='user'?'Y':'∿';
  const bubble=document.createElement('div'); bubble.className='bubble';
  const p=document.createElement('p'); p.textContent=text; bubble.appendChild(p);
  if(who==='tutor'){const meta=document.createElement('span');meta.className='message-meta';meta.textContent='STUDY COMPANION · NOW';bubble.appendChild(meta)}
  row.append(avatar,bubble); $('chatLog').appendChild(row); $('chatLog').scrollTop=$('chatLog').scrollHeight;
}
function simpleTutorReply(question) {
  const q=question.toLowerCase();
  if(/back up|simpler|school|algebra|lost|confus/.test(q)) return 'Absolutely. Let’s rewind. No special algebra needed for this step: imagine places A, B, and C, with a one-way route from A to B and another from B to C. We are just asking how to describe the whole trip. What would you call it?';
  if(/easier|practice|question/.test(q)) return 'Tiny practice question: you walk from your home to a shop, then from the shop to a park. What is the start, what is the end, and what single journey combines those two trips? No symbols needed yet.';
  if(/picture|visual|diagram/.test(q)) return 'Look at the three circles below: A, B, and C are objects. The arrows f and g are morphisms. Traveling along f and then g is the combined arrow g ∘ f. Tap f, then g to animate the composition.';
  if(/what is a category|category/.test(q)) return 'At the simplest level, a category is a collection of things (objects), arrows between them (morphisms), and a rule for joining arrows when the end of one matches the start of another. There is also a “do nothing” arrow at each object. For now, think of cities and routes. Can you name a route that does nothing?';
  if(/limit/.test(q)) return 'Let’s hold off on the formal definition. Suppose two plans must satisfy the same condition. A limit is a kind of most-general solution that records how all those constraints fit together. First, tell me: in ordinary algebra, what does it mean for one pair (x,y) to satisfy both x=2 and y=3?';
  if(state.level==='school') return 'Good question. Let’s make the words concrete first, then we can connect them to the book’s notation. In this chapter, we are studying: '+chapters[state.chapter].idea+' What part should we unpack first?';
  return 'I can work through that with you. First, let’s identify the objects in the statement and the relationship it asks us to understand. Which symbol or phrase feels least familiar?';
}
async function send() {
  const input=$('chatInput'); const text=input.value.trim(); if(!text)return;
  addMessage(text,'user'); input.value='';
  const history=[...$('chatLog').querySelectorAll('.message')].slice(-8).map(row=>({role:row.classList.contains('user-message')?'user':'assistant',content:row.querySelector('p').textContent}));
  const thinking=document.createElement('div'); thinking.className='message'; thinking.id='thinking'; thinking.innerHTML='<div class="avatar">∿</div><div class="bubble"><p>Let me work through that with you…</p></div>'; $('chatLog').appendChild(thinking); $('chatLog').scrollTop=$('chatLog').scrollHeight;
  try {
    const response=await fetch('./api/tutor',{method:'POST',headers:{'content-type':'application/json','x-study-access-code':state.accessCode||''},body:JSON.stringify({messages:history,level:$('levelSelect').value,page:state.page,chapter:chapters[state.chapter].title,topic:currentLesson().title})});
    if(!response.ok)throw new Error('Tutor endpoint not configured');
    const data=await response.json(); $('thinking')?.remove(); addMessage(data.reply||data.output_text||simpleTutorReply(text),'tutor'); $('apiHint').textContent='Live tutor · grounded in your study level and current section.';
  } catch { $('thinking')?.remove(); addMessage(simpleTutorReply(text),'tutor'); }
}
async function attachPdf(file) {
  if(!file)return;
  if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){toast('Please choose a PDF file');return;}
  if(importedPdfUrl) URL.revokeObjectURL(importedPdfUrl);
  try { await savePdfBlob(file); } catch { toast('This browser could not save the PDF for next time'); }
  showPdf(file,file.name);
}
function showPdf(file,name) {
  if(importedPdfUrl) URL.revokeObjectURL(importedPdfUrl);
  importedPdfUrl=URL.createObjectURL(file); state.pdfName=name; state.pdfSource='local'; persist();
  $('bookEmpty').hidden=true; $('pdfFrame').hidden=false; $('pdfFrame').src=`${importedPdfUrl}#page=${state.page}`; $('hidePdf').hidden=false; $('readerLabel').textContent=name.toUpperCase().slice(0,32); $('pageTotal').textContent=`/ ${state.totalPages}`; toast('Your book is open on this device');
}
function showIasPdf() {
  if(importedPdfUrl){URL.revokeObjectURL(importedPdfUrl);importedPdfUrl=null;}
  state.pdfName='Higher Topos Theory · IAS PDF'; state.pdfSource='ias'; state.totalPages=IAS_PDF_PAGES; persist();
  $('bookEmpty').hidden=true; $('pdfFrame').hidden=false; $('pdfFrame').src=`${IAS_PDF_URL}#page=${state.page}`; $('hidePdf').hidden=false; $('readerLabel').textContent='HIGHER TOPOS THEORY · IAS PDF'; $('pageTotal').textContent=`/ ${state.totalPages}`;
}
function hidePdf() { if(importedPdfUrl)URL.revokeObjectURL(importedPdfUrl); importedPdfUrl=null; $('pdfFrame').src=''; $('pdfFrame').hidden=true; $('bookEmpty').hidden=false; $('hidePdf').hidden=true; $('readerLabel').textContent='YOUR BOOK'; }

renderChapters();
if(state.chapter) selectChapter(state.chapter); else $('conceptPills').innerHTML=currentLesson().tags.map(tag=>`<span>${tag}</span>`).join('');
updateProgress(); $('levelSelect').value=state.level||'school';
$('levelSelect').addEventListener('change',()=>{state.level=$('levelSelect').value;persist()});
$('pageNumber').addEventListener('change',e=>setPage(e.target.value));
$('prevPage').addEventListener('click',()=>setPage(state.page-1)); $('nextPage').addEventListener('click',()=>setPage(state.page+1));
$('markRead').addEventListener('click',markRead);
$('uploadBook').addEventListener('click',()=>$('pdfInput').click()); $('loadPdfCta').addEventListener('click',()=>$('pdfInput').click()); $('pdfInput').addEventListener('change',e=>attachPdf(e.target.files[0])); $('hidePdf').addEventListener('click',hidePdf);
$('openIasPdf').addEventListener('click',showIasPdf);
$('menuButton').addEventListener('click',()=>{$('sidebar').classList.add('open');$('scrim').classList.add('show')}); $('closeSidebar').addEventListener('click',closeSidebar); $('scrim').addEventListener('click',closeSidebar);
$('sendMessage').addEventListener('click',send); $('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}});
document.querySelectorAll('.quick-prompts button').forEach(button=>button.addEventListener('click',()=>{$('chatInput').value=button.dataset.prompt;send()}));
$('openLesson').addEventListener('click',()=>{$('chatInput').value=currentLesson().prompt;$('tutorPanel').classList.add('open');send()});
$('closeTutor').addEventListener('click',()=>{$('tutorPanel').classList.remove('open');$('openTutor').setAttribute('aria-expanded','false')});
$('openTutor').addEventListener('click',()=>{const panel=$('tutorPanel');panel.classList.add('open');$('openTutor').setAttribute('aria-expanded','true');$('chatInput').focus()});
if(window.matchMedia('(min-width: 971px)').matches)$('openTutor').setAttribute('aria-expanded','true');
$('checkAnswer').addEventListener('click',()=>{const answer=$('answerInput').value.trim();const fb=$('answerFeedback');if(!answer){fb.textContent='Take a moment and try saying it in ordinary words.';return}fb.textContent=/compos|g\s*∘\s*f|whole trip|combined|route|journey/i.test(answer)?'Yes — exactly. The combined arrow is g ∘ f: first f, then g. In the usual notation, the right-hand arrow happens first.':'You’re thinking in the right direction. The key is to describe one combined route from A all the way to C. Try naming it g ∘ f. You can ask me to unpack that notation.';});
document.querySelectorAll('.arrow').forEach(el=>el.addEventListener('click',()=>{el.classList.add('active');if(!selectedArrows.includes(el.dataset.name))selectedArrows.push(el.dataset.name);if(selectedArrows.includes('f')&&selectedArrows.includes('g')){$('composePath').classList.add('visible');document.querySelector('.path-label').classList.add('visible');document.querySelectorAll('.object').forEach(x=>x.classList.add('active'));$('diagramToast').textContent='Composition: g ∘ f goes from A to C';}else{$('diagramToast').textContent=`Arrow ${el.dataset.name}: one step along the route`}}));
$('resetDiagram').addEventListener('click',()=>{selectedArrows=[];document.querySelectorAll('.arrow,.object').forEach(x=>x.classList.remove('active'));$('composePath').classList.remove('visible');document.querySelector('.path-label').classList.remove('visible');$('diagramToast').textContent='Try the route A → B → C'});
$('addNote').addEventListener('click',()=>{$('noteText').value='';$('noteDialog').showModal()});
$('saveNote').addEventListener('click',()=>{const note=$('noteText').value.trim();if(note){state.notes.push({page:state.page,chapter:chapters[state.chapter].title,text:note,createdAt:new Date().toISOString()});persist();toast(`Note saved on page ${state.page}`)}});
$('settingsButton').addEventListener('click',()=>{$('settingsPage').value=state.page;$('settingsTotal').value=state.totalPages;$('accessCode').value=state.accessCode||'';$('settingsDialog').showModal()}); $('settingsPage').addEventListener('change',e=>setPage(e.target.value)); $('settingsTotal').addEventListener('change',e=>{state.totalPages=Math.max(1,Math.min(20000,Number(e.target.value)||735));if(state.page>state.totalPages)state.page=state.totalPages;persist()}); $('accessCode').addEventListener('change',e=>{state.accessCode=e.target.value.trim();persist()});

if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});
if(state.pdfSource==='ias') showIasPdf();
else if(state.pdfName) readPdfBlob().then(blob=>{if(blob)showPdf(blob,state.pdfName)}).catch(()=>{});
