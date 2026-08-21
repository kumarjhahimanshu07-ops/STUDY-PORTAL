import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, deleteDoc, doc,
  query, where, orderBy, limit, updateDoc, increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getStorage, ref, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const isConfigured = !Object.values(firebaseConfig).some(v => String(v).startsWith("PASTE_"));
let app, db, auth, storage;
if (isConfigured) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
  storage = getStorage(app);
}

const statusPill = document.getElementById('statusPill');
statusPill.className = 'status-pill ' + (isConfigured ? 'ok' : 'bad');
statusPill.innerHTML = `<span class="status-dot"></span> ${isConfigured ? 'Connected' : 'Not connected'}`;

const ICONS = {
  university: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10.5V16c0 1 2.5 3 6 3s6-2 6-3v-5.5"/></svg>',
  course: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  branch: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M6 9v6"/><path d="M20 6h-6a4 4 0 0 0-4 4v0"/></svg>',
  sem: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  link: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.5 4.5"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07l1.36-1.36"/></svg>',
  warn: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  flame: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 3-3 4.5-3 8a3 3 0 0 0 6 0c1.5 1 2 2.8 2 4.5A5.5 5.5 0 0 1 6 14.5C6 9 12 8 12 2Z"/></svg>'
};

const UNIVERSITIES = [
  {id:'ipu', name:'GGSIPU', full:'Guru Gobind Singh Indraprastha University', active:true},
  {id:'du', name:'DU', full:'Delhi University', active:false},
  {id:'mdu', name:'MDU', full:'Maharshi Dayanand University', active:false},
];
const COURSES = {
  ipu: [
    {id:'btech', name:'B.Tech', branches:['CSE','IT','Mechanical','ECE','Civil','Electrical'], sems:8},
    {id:'bca', name:'BCA', branches:null, sems:6},
    {id:'mca', name:'MCA', branches:null, sems:4},
    {id:'bba', name:'BBA', branches:null, sems:6},
    {id:'bcom', name:'B.Com', branches:null, sems:6},
  ]
};

let state = { screen:'uni', university:null, course:null, branch:null, sem:null, adminUser:null };

const app_ = document.getElementById('app');
const navHome = document.getElementById('navHome');
const navAdmin = document.getElementById('navAdmin');
navHome.onclick = () => { resetPath(); render(); };
navAdmin.onclick = () => { state.screen='admin'; render(); };
function resetPath(){ state.screen='uni'; state.university=null; state.course=null; state.branch=null; state.sem=null; }
function setNavActive(w){ navHome.classList.toggle('active', w!=='admin'); navAdmin.classList.toggle('active', w==='admin'); }
function escapeHtml(s){ const d=document.createElement('div'); d.innerText=s==null?'':s; return d.innerHTML; }

function configNotice(){
  return `<div class="config-warning">
    <h3>⚙️ One-time setup needed</h3>
    <p>This copy isn't connected to a database yet. Open <code>js/firebase-config.js</code> and paste your Firebase project's keys in.</p>
    <p>Once connected, all content is stored centrally — any number of students can browse it at once, and it stays saved permanently.</p>
  </div>`;
}

function stepperHtml(){
  const nodes = [];
  nodes.push(stepNode('university', ICONS.university, 'University', state.university?state.university.name:'Select', !!state.university, state.screen==='uni'));
  if(state.university) nodes.push(stepNode('course', ICONS.course, 'Course', state.course?state.course.name:'Select', !!state.course, state.screen==='course'));
  if(state.course && state.course.branches) nodes.push(stepNode('branch', ICONS.branch, 'Branch', state.branch||'Select', !!state.branch, state.screen==='branch'));
  if(state.course) nodes.push(stepNode('sem', ICONS.sem, 'Semester', state.sem?'Sem '+state.sem:'Select', !!state.sem, state.screen==='sem'));
  return `<div class="stepper">${nodes.join('<div class="step-connector"></div>')}</div>`;
}
function stepNode(go, icon, label, value, done, current){
  let cls='step-node'; if(current) cls+=' current'; else if(done) cls+=' done';
  return `<div class="${cls}" data-go="${go}"><div class="step-num">${done&&!current?'✓':icon}</div><div class="step-text"><span class="step-label">${label}</span><span class="step-value">${value}</span></div></div>`;
}
function attachStepperHandlers(){
  document.querySelectorAll('.step-node').forEach(el=>{
    el.onclick=()=>{
      const go=el.dataset.go;
      if(go==='university'){ state.course=null; state.branch=null; state.sem=null; state.screen='uni'; }
      if(go==='course'){ if(!state.university) return; state.branch=null; state.sem=null; state.screen='course'; }
      if(go==='branch'){ if(!state.course||!state.course.branches) return; state.sem=null; state.screen='branch'; }
      if(go==='sem'){ if(!state.course) return; state.screen='sem'; }
      render();
    };
  });
}

function render(){
  setNavActive(state.screen==='admin'?'admin':'home');
  if(state.screen==='admin'){ renderAdmin(); return; }

  let html = !isConfigured ? configNotice() : '';
  html += stepperHtml();

  if(state.screen==='uni'){
    html += `<div class="eyebrow">Step 1 of 4</div><h2 class="step-title">Choose your university</h2>`;
    html += `<div class="grid">` + UNIVERSITIES.map(u=>`
      <div class="card ${u.active?'':'disabled'}" data-uni="${u.id}">
        ${u.active?'':`<div class="tag">Coming soon</div>`}
        <div class="card-icon">${ICONS.university}</div><h3>${u.name}</h3><p>${u.full}</p>
      </div>`).join('') + `</div>`;
    html += `<div class="trending-wrap">
      <div class="eyebrow">Right now</div>
      <h3 class="trending-title">🔥 Most trending downloads</h3>
      <div class="trending-sub" style="margin-bottom:16px;">The material students are opening the most, across all courses.</div>
      <div id="trendingList" class="trend-list">Loading…</div>
    </div>`;
  }
  else if(state.screen==='course'){
    const list = COURSES[state.university.id]||[];
    html += `<div class="eyebrow">Step 2 of 4</div><h2 class="step-title">Choose your course</h2>`;
    html += `<div class="grid">` + list.map(c=>`
      <div class="card" data-course="${c.id}"><div class="card-icon">${ICONS.course}</div><h3>${c.name}</h3>
      <p>${c.branches?c.branches.length+' branches · '+c.sems+' semesters':c.sems+' semesters'}</p></div>`).join('') + `</div>`;
  }
  else if(state.screen==='branch'){
    html += `<div class="eyebrow">Step 3 of 4</div><h2 class="step-title">Choose your branch</h2>`;
    html += `<div class="grid">` + state.course.branches.map(b=>`
      <div class="card" data-branch="${b}"><div class="card-icon">${ICONS.branch}</div><h3>${b}</h3><p>${state.course.name} · ${state.university.name}</p></div>`).join('') + `</div>`;
  }
  else if(state.screen==='sem'){
    html += `<div class="eyebrow">Step ${state.course.branches?4:3} of ${state.course.branches?4:3}</div><h2 class="step-title">Choose your semester</h2>`;
    let sems=[]; for(let i=1;i<=state.course.sems;i++) sems.push(i);
    html += `<div class="grid">` + sems.map(s=>`
      <div class="card" data-sem="${s}"><div class="card-icon">${ICONS.sem}</div><h3>Semester ${s}</h3><p>${state.branch?state.branch+' · ':''}${state.course.name}</p></div>`).join('') + `</div>`;
  }
  else if(state.screen==='materials'){
    html += `<div class="eyebrow">Study material</div><h2 class="step-title">${state.branch?state.branch+' · ':''}${state.course.name} — Semester ${state.sem}</h2>`;
    html += `<div id="materialsList">Loading…</div>`;
  }

  app_.innerHTML = html;
  attachStepperHandlers();

  document.querySelectorAll('[data-uni]').forEach(el=>{ el.onclick=()=>{ const u=UNIVERSITIES.find(x=>x.id===el.dataset.uni); if(!u.active)return; state.university=u; state.screen='course'; render(); }; });
  document.querySelectorAll('[data-course]').forEach(el=>{ el.onclick=()=>{ const list=COURSES[state.university.id]; state.course=list.find(x=>x.id===el.dataset.course); state.branch=null; state.screen=state.course.branches?'branch':'sem'; render(); }; });
  document.querySelectorAll('[data-branch]').forEach(el=>{ el.onclick=()=>{ state.branch=el.dataset.branch; state.screen='sem'; render(); }; });
  document.querySelectorAll('[data-sem]').forEach(el=>{ el.onclick=()=>{ state.sem=parseInt(el.dataset.sem); state.screen='materials'; render(); loadMaterials(); }; });

  if(state.screen==='uni' && isConfigured) loadTrending();
}

async function loadMaterials(){
  const container = document.getElementById('materialsList');
  if(!isConfigured){ container.innerHTML = `<div class="empty">Connect Firebase first (see notice above) to load real material.</div>`; return; }
  try{
    let q;
    if(state.course.branches){
      q = query(collection(db,'materials'),
        where('university','==',state.university.id), where('course','==',state.course.id),
        where('branch','==',state.branch), where('sem','==',state.sem));
    } else {
      q = query(collection(db,'materials'),
        where('university','==',state.university.id), where('course','==',state.course.id),
        where('sem','==',state.sem));
    }
    const snap = await getDocs(q);
    if(snap.empty){ container.innerHTML = `<div class="empty">No material uploaded here yet.<b>Check back later, or ask your admin to add it.</b></div>`; return; }
    const items = snap.docs.map(d=>({id:d.id, ...d.data()}));
    container.innerHTML = items.map(m=>`
      <div class="mat-card">
        <div class="mat-top">
          <div><h4>${escapeHtml(m.title)}</h4><span class="mat-meta">${escapeHtml(m.subject)}</span></div>
          <span class="mat-type ${m.type}">${m.type}</span>
        </div>
        ${m.body?`<div class="mat-body">${escapeHtml(m.body)}</div>`:''}
        ${m.link?`<a class="mat-link" data-open-id="${m.id}" data-open-link="${escapeHtml(m.link)}">${ICONS.link} Open resource</a>`:''}
      </div>`).join('');
    container.querySelectorAll('[data-open-id]').forEach(a=>{
      a.onclick=(e)=>{ e.preventDefault(); window.open(a.dataset.openLink,'_blank','noopener'); trackDownload(a.dataset.openId); };
    });
  }catch(e){
    container.innerHTML = `<div class="empty">Couldn't load material. ${e.code==='failed-precondition' ? 'Firestore needs an index — check the browser console for a link to create it automatically.' : 'Try refreshing.'}</div>`;
    console.error(e);
  }
}

async function trackDownload(id){
  try{ await updateDoc(doc(db,'materials',id), { downloads: increment(1) }); }catch(e){ console.error(e); }
}

async function loadTrending(){
  const container = document.getElementById('trendingList');
  if(!container) return;
  try{
    const q = query(collection(db,'materials'), orderBy('downloads','desc'), limit(5));
    const snap = await getDocs(q);
    const top = snap.docs.map(d=>({id:d.id, ...d.data()})).filter(m=>(m.downloads||0)>0);
    if(top.length===0){ container.innerHTML = `<div class="empty">Nothing trending yet.<b>Once students start opening material, the most popular ones show up here.</b></div>`; return; }
    container.innerHTML = top.map((m,i)=>{
      const uni = UNIVERSITIES.find(u=>u.id===m.university);
      const course = (COURSES[m.university]||[]).find(c=>c.id===m.course);
      const path = `${uni?uni.name:m.university} · ${course?course.name:m.course} ${m.branch?'· '+m.branch:''} · Sem ${m.sem}`;
      return `<div class="trend-item" data-trend-id="${m.id}">
        <div class="trend-rank">${i+1}</div>
        <div class="trend-body"><h4>${escapeHtml(m.title)}</h4><span class="trend-path">${path} · ${escapeHtml(m.subject)}</span></div>
        <span class="mat-type ${m.type}">${m.type}</span>
        <div class="trend-count">${ICONS.flame} ${m.downloads}</div>
      </div>`;
    }).join('');
    container.querySelectorAll('[data-trend-id]').forEach(el=>{
      el.onclick=()=>{
        const m = top.find(x=>x.id===el.dataset.trendId);
        const uni = UNIVERSITIES.find(u=>u.id===m.university);
        const course = (COURSES[m.university]||[]).find(c=>c.id===m.course);
        if(!uni||!course) return;
        state.university=uni; state.course=course; state.branch=m.branch||null; state.sem=m.sem; state.screen='materials';
        render(); loadMaterials();
      };
    });
  }catch(e){ container.innerHTML = `<div class="empty">Couldn't load trending material.</div>`; console.error(e); }
}

/* ---------------- ADMIN ---------------- */
if(isConfigured){
  onAuthStateChanged(auth, user=>{ state.adminUser = user; if(state.screen==='admin') renderAdmin(); });
}

function renderAdmin(){
  if(!isConfigured){ app_.innerHTML = configNotice() + `<div class="panel"><p class="subtle">Admin tools need Firebase connected first.</p></div>`; return; }

  if(!state.adminUser){
    app_.innerHTML = `<div class="panel">
      <div class="eyebrow">Admin</div>
      <h2 class="step-title" style="margin-bottom:6px; font-size:24px;">Sign in</h2>
      <p class="subtle">Use the admin account you created in Firebase Authentication.</p>
      <label>Email</label><input type="email" id="adminEmail" placeholder="admin@yoursite.com">
      <label>Password</label><input type="password" id="adminPass" placeholder="••••••••">
      <button class="btn" id="adminLoginBtn">Sign in</button>
      <div id="adminMsg" class="msg"></div>
    </div>`;
    document.getElementById('adminLoginBtn').onclick = async ()=>{
      const msg = document.getElementById('adminMsg');
      const email = document.getElementById('adminEmail').value.trim();
      const pass = document.getElementById('adminPass').value;
      try{ await signInWithEmailAndPassword(auth, email, pass); }
      catch(e){ msg.className='msg err'; msg.innerHTML = 'Sign-in failed — check the email and password.'; }
    };
    return;
  }

  const uniOpts = UNIVERSITIES.filter(u=>u.active).map(u=>`<option value="${u.id}">${u.name}</option>`).join('');
  app_.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <div class="eyebrow" style="margin-bottom:0;">Admin panel · ${escapeHtml(state.adminUser.email)}</div>
      <button class="btn secondary" id="logoutBtn" style="margin-top:0;">Sign out</button>
    </div>
    <h2 class="step-title" style="margin-bottom:10px; font-size:26px;">Add study material</h2>
    <div class="shared-note">${ICONS.warn} Everything added here is visible to every student instantly, and stays saved permanently.</div>
    <div class="panel">
      <label>University</label><select id="fUni">${uniOpts}</select>
      <div class="row2">
        <div><label>Course</label><select id="fCourse"></select></div>
        <div><label>Branch</label><select id="fBranch"></select></div>
      </div>
      <div class="row2">
        <div><label>Semester</label><select id="fSem"></select></div>
        <div><label>Type</label><select id="fType">
          <option value="Notes">Notes</option><option value="Link">Link / PDF URL</option>
          <option value="Assignment">Assignment</option><option value="PYQ">Previous Year Paper</option>
        </select></div>
      </div>
      <label>Subject</label><input type="text" id="fSubject" placeholder="e.g. Data Structures">
      <label>Title</label><input type="text" id="fTitle" placeholder="e.g. Unit 3 — Trees &amp; Graphs">
      <label>Upload a file (PDF, image, doc — stored on Firebase, real upload)</label>
      <input type="file" id="fFile">
      <div class="progress-bar" id="progressBar" style="display:none;"><div class="progress-fill" id="progressFill"></div></div>
      <label>Or paste a link instead (Drive / external URL)</label>
      <input type="text" id="fLink" placeholder="https://...">
      <label>Notes / description (optional)</label><textarea id="fBody" placeholder="Paste notes, syllabus points, or a short description here"></textarea>
      <button class="btn" id="addMatBtn">Add material</button>
      <div id="addMsg" class="msg"></div>
    </div>
    <h2 class="step-title" style="margin-top:38px; font-size:22px;">Existing material</h2>
    <div id="adminList" class="panel">Loading…</div>
  `;

  document.getElementById('logoutBtn').onclick = async ()=>{ await signOut(auth); };

  const fUni=document.getElementById('fUni'), fCourse=document.getElementById('fCourse'), fBranch=document.getElementById('fBranch'), fSem=document.getElementById('fSem');
  function refreshCourseOptions(){ const list=COURSES[fUni.value]||[]; fCourse.innerHTML=list.map(c=>`<option value="${c.id}">${c.name}</option>`).join(''); refreshBranchAndSem(); }
  function refreshBranchAndSem(){
    const list=COURSES[fUni.value]||[]; const course=list.find(c=>c.id===fCourse.value)||list[0];
    if(course && course.branches){ fBranch.disabled=false; fBranch.innerHTML=course.branches.map(b=>`<option value="${b}">${b}</option>`).join(''); }
    else { fBranch.disabled=true; fBranch.innerHTML=`<option value="">— n/a —</option>`; }
    let sems=[]; const semCount=course?course.sems:8; for(let i=1;i<=semCount;i++) sems.push(i);
    fSem.innerHTML = sems.map(s=>`<option value="${s}">Sem ${s}</option>`).join('');
  }
  fUni.onchange=refreshCourseOptions; fCourse.onchange=refreshBranchAndSem; refreshCourseOptions();

  document.getElementById('addMatBtn').onclick = async ()=>{
    const msg=document.getElementById('addMsg'), btn=document.getElementById('addMatBtn');
    const subject=document.getElementById('fSubject').value.trim(), title=document.getElementById('fTitle').value.trim();
    if(!subject||!title){ msg.className='msg err'; msg.innerHTML='Subject and title are required.'; return; }
    const list=COURSES[fUni.value]||[]; const course=list.find(c=>c.id===fCourse.value);
    const file = document.getElementById('fFile').files[0];
    let link = document.getElementById('fLink').value.trim();

    btn.disabled = true;
    try{
      if(file){
        const bar=document.getElementById('progressBar'), fill=document.getElementById('progressFill');
        bar.style.display='block'; fill.style.width='30%';
        const path = `materials/${fUni.value}/${fCourse.value}/${course&&course.branches?fBranch.value:'na'}/${fSem.value}/${Date.now()}_${file.name}`;
        const fileRef = ref(storage, path);
        await uploadBytes(fileRef, file);
        fill.style.width='80%';
        link = await getDownloadURL(fileRef);
        fill.style.width='100%';
        setTimeout(()=>{ bar.style.display='none'; fill.style.width='0%'; }, 600);
      }
      await addDoc(collection(db,'materials'), {
        university: fUni.value, course: fCourse.value,
        branch: course && course.branches ? fBranch.value : null,
        sem: parseInt(fSem.value), type: document.getElementById('fType').value,
        subject, title, link, body: document.getElementById('fBody').value.trim(),
        downloads: 0, addedAt: new Date().toISOString()
      });
      msg.className='msg ok'; msg.innerHTML='Added ✓';
      document.getElementById('fSubject').value=''; document.getElementById('fTitle').value='';
      document.getElementById('fLink').value=''; document.getElementById('fBody').value=''; document.getElementById('fFile').value='';
      loadAdminList();
    }catch(e){ msg.className='msg err'; msg.innerHTML='Could not save: '+e.message; console.error(e); }
    finally{ btn.disabled=false; }
  };

  loadAdminList();
}

async function loadAdminList(){
  const container = document.getElementById('adminList');
  if(!container) return;
  try{
    const snap = await getDocs(collection(db,'materials'));
    let items = snap.docs.map(d=>({id:d.id, ...d.data()}));
    if(items.length===0){ container.innerHTML = `<div class="empty">Nothing uploaded yet. Add your first item above.</div>`; return; }
    items.sort((a,b)=>(b.addedAt||'').localeCompare(a.addedAt||''));
    container.innerHTML = items.map(m=>`
      <div class="admin-list-item">
        <div><b>${escapeHtml(m.title)}</b> — ${escapeHtml(m.subject)}
          <div class="mat-meta">${m.university.toUpperCase()} · ${m.course.toUpperCase()} ${m.branch?'· '+m.branch:''} · Sem ${m.sem} · ${m.type} · ${m.downloads||0} opens</div>
        </div>
        <button class="del" data-id="${m.id}">Delete</button>
      </div>`).join('');
    container.querySelectorAll('.del').forEach(btn=>{
      btn.onclick = async ()=>{ await deleteDoc(doc(db,'materials',btn.dataset.id)); loadAdminList(); };
    });
  }catch(e){ container.innerHTML = `<div class="empty">Couldn't load the list.</div>`; console.error(e); }
}

render();
