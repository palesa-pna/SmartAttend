import {createClient} from '@supabase/supabase-js';
import QRCode from 'qrcode';
import {Html5Qrcode} from 'html5-qrcode';
import './style.css';

const app=document.querySelector('#app');
const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const db=url&&key?createClient(url,key):null;
let session=null,profile=null,modules=[],sessions=[],records=[],analytics=[],scanner=null,notice='',noticeError=false,busy=false,aiBusy=false,aiSummary='',autoRefreshTimer=null,selectedReportModule='all';
const escapeHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>new Date(x).toLocaleString();
const show=(msg,error=false)=>{notice=msg;noticeError=error;render()};
async function stopScanner(){if(!scanner)return;const old=scanner;scanner=null;try{await old.stop()}catch{}try{old.clear()}catch{}}
async function load(){
 if(!session){profile=null;modules=[];sessions=[];records=[];analytics=[];return}
 const p=await db.from('profiles').select('id,full_name,role,student_number').eq('id',session.user.id).single();
 if(p.error)throw p.error;
 profile=p.data;
 if(profile.role==='lecturer'){
  const m=await db.from('modules').select('id,module_code,module_name').eq('lecturer_id',profile.id).order('module_code');
  if(m.error)throw m.error;modules=m.data;
  const s=await db.from('lecture_sessions').select('id,module_id,qr_token,start_time,expires_at,is_active').in('module_id',modules.length?modules.map(x=>x.id):['00000000-0000-0000-0000-000000000000']).order('start_time',{ascending:false}).limit(30);
  if(s.error)throw s.error;sessions=s.data;
  const r=await db.rpc('lecturer_attendance_report');if(r.error)throw r.error;records=r.data||[];
  // This RPC was created in Supabase SQL Editor. It returns only the lecturer's modules.
  const a=await db.rpc('lecturer_attendance_analytics');if(a.error)throw a.error;analytics=a.data||[];
 }else{
  analytics=[];
  const r=await db.from('attendance').select('id,session_id,scanned_at,status').eq('student_id',profile.id).order('scanned_at',{ascending:false});
  if(r.error)throw r.error;records=r.data||[];
 }
}
function render(){
 const msg=notice?`<p role="status" class="${noticeError?'alert':'ok'}">${escapeHtml(notice)}</p>`:'';
 app.innerHTML=`<main><header><div><h1>◉ SmartAttend</h1><span class="muted">QR Attendance Register · Demo accounts</span></div>${session?`<div>${escapeHtml(profile?.full_name||session.user.email)} <button class="secondary" id="logout">Log out</button></div>`:''}</header>${msg}${!db?'<section class="card alert">Supabase connection is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel, then redeploy.</section>':!session?loginView():!profile?'<section class="card">Loading your profile…</section>':profile.role==='lecturer'?lecturerView():studentView()}</main>`;
 bind();
}
function loginView(){return `<section class="card" style="max-width:480px;margin:35px auto"><h2>Sign in</h2><p class="muted">Use one of the four demo accounts you created in Supabase Authentication.</p><form id="login"><label>Email<input type="email" name="email" required autocomplete="username" placeholder="lecturer@demo.test"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label><button ${busy?'disabled':''}>Log in</button></form><p class="small muted">Demo lecturer: lecturer@demo.test · Students: student1@demo.test, student2@demo.test, student3@demo.test. Use the passwords you set in Supabase.</p></section>`}
function lecturerView(){
 const visibleRecords=records.filter(r=>selectedReportModule==='all'||r.module_code===selectedReportModule);
 const visibleAnalytics=analytics.filter(a=>selectedReportModule==='all'||a.module_code===selectedReportModule);
 const last=sessions[0];
 return `<div class="grid"><section class="card"><h2>Generate lecture QR</h2><form id="create"><label>Module<select name="module" required>${modules.map(m=>`<option value="${m.id}">${escapeHtml(m.module_code)} · ${escapeHtml(m.module_name)}</option>`).join('')}</select></label><label>Valid for<select name="minutes"><option value="2">2 minutes</option><option value="5" selected>5 minutes</option><option value="10">10 minutes</option></select></label><button ${busy||!modules.length?'disabled':''}>Generate QR code</button></form></section><section class="card"><h2>Latest QR session</h2>${last?`<p>${escapeHtml(modules.find(m=>m.id===last.module_id)?.module_code||'Module')} · ${fmt(last.start_time)}</p><div class="qr"><canvas id="qr"></canvas></div><p class="muted">${new Date(last.expires_at)>new Date()?'Expires: '+fmt(last.expires_at):'Expired. Generate a new QR code.'}</p>`:'<p class="muted">No sessions yet.</p>'}</section></div>
 <section class="card"><h2>Attendance report</h2><label for="reportModule">Report for module<select id="reportModule"><option value="all" ${selectedReportModule==='all'?'selected':''}>All Modules (combined)</option>${modules.map(m=>`<option value="${escapeHtml(m.module_code)}" ${selectedReportModule===m.module_code?'selected':''}>${escapeHtml(m.module_code)} · ${escapeHtml(m.module_name)}</option>`).join('')}</select></label><button id="refresh" class="secondary">Refresh attendance</button><button id="csv">Download CSV</button><button id="ai" ${aiBusy?'disabled':''}>${aiBusy?'Generating…':'Generate AI summary'}</button><p class="muted">${visibleRecords.length} attendance record(s). Automatically checks for new attendance every 10 seconds.</p>${aiSummary?`<div class="ok" style="white-space:pre-wrap"><strong>AI attendance summary (review before use)</strong><p>${escapeHtml(aiSummary)}</p></div>`:''}<div class="scroll"><table><thead><tr><th>Student</th><th>Number</th><th>Module</th><th>Scanned at</th></tr></thead><tbody>${visibleRecords.map(r=>`<tr><td>${escapeHtml(r.student_name)}</td><td>${escapeHtml(r.student_number)}</td><td>${escapeHtml(r.module_code)}</td><td>${fmt(r.scanned_at)}</td></tr>`).join('')}</tbody></table></div></section>
 <section class="card"><h2>Attendance Analytics &amp; Early Warnings</h2><p class="muted">Attendance = completed lectures attended ÷ completed lectures held × 100. Active lectures are excluded until they expire. Below 75% means lecturer review is recommended, not an automatic academic decision.</p><div class="scroll"><table><thead><tr><th>Student</th><th>Module</th><th>Attended / Held</th><th>Attendance</th><th>Status</th></tr></thead><tbody>${visibleAnalytics.map(a=>`<tr><td>${escapeHtml(a.student_name)} (${escapeHtml(a.student_number)})</td><td>${escapeHtml(a.module_code)}</td><td>${escapeHtml(a.lectures_attended)} / ${escapeHtml(a.lectures_held)}</td><td>${a.attendance_percentage==null?'No completed lectures':escapeHtml(a.attendance_percentage)+'%'}</td><td>${a.attendance_status==='Below 75%'?'<strong style="color:#a32635">⚠ Below 75% · Review</strong>':escapeHtml(a.attendance_status)}</td></tr>`).join('')}</tbody></table></div>${!visibleAnalytics.length?'<p class="muted">No enrolled students or analytics available for your modules.</p>':''}</section>`;
}
function studentView(){return `<div class="grid"><section class="card"><h2>Scan attendance QR</h2><p class="muted">Point your phone camera at the QR code displayed on the lecturer's laptop.</p><button id="start">Start camera</button><button class="secondary" id="stop">Stop camera</button><div id="reader"></div><p class="small muted">Allow camera permission. Use the live HTTPS website, not a local HTML file.</p></section><section class="card"><h2>My attendance</h2><p><strong>${records.length}</strong> recorded session(s)</p><button class="secondary" id="refresh">Refresh history</button><div class="scroll"><table><thead><tr><th>Scanned at</th><th>Status</th></tr></thead><tbody>${records.map(r=>`<tr><td>${fmt(r.scanned_at)}</td><td><span class="tag">${escapeHtml(r.status)}</span></td></tr>`).join('')}</tbody></table></div></section></div>`}
async function reload(){try{await load();render()}catch(e){show(e.message||'Unable to load data',true)}}
function bind(){
 document.querySelector('#logout')?.addEventListener('click',async()=>{await stopScanner();const {error}=await db.auth.signOut();if(error)show(error.message,true)});
 document.querySelector('#login')?.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;const form=new FormData(e.currentTarget);const {error}=await db.auth.signInWithPassword({email:String(form.get('email')).trim(),password:String(form.get('password'))});busy=false;if(error)show(error.message,true)});
 document.querySelector('#create')?.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;const form=new FormData(e.currentTarget);const {error}=await db.rpc('create_attendance_session',{p_module_id:form.get('module'),p_duration_minutes:Number(form.get('minutes'))});busy=false;if(error)show(error.message,true);else{notice='QR session created.';noticeError=false;await reload()}});
 document.querySelector('#reportModule')?.addEventListener('change',e=>{selectedReportModule=e.target.value;aiSummary='';render()});
 document.querySelector('#refresh')?.addEventListener('click',reload);
 document.querySelector('#ai')?.addEventListener('click',async()=>{
  if(aiBusy)return;aiBusy=true;render();
  try{const {data:{session:current}}=await db.auth.getSession();if(!current)throw Error('Please log in again');
   const response=await fetch('/api/attendance-summary',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+current.access_token},body:JSON.stringify({module_code:selectedReportModule})});
   const result=await response.json();if(!response.ok)throw Error(result.error||'AI summary failed');
   aiSummary=result.summary;notice='AI summary generated. Please review for accuracy.';noticeError=false;
  }catch(e){notice=e.message;noticeError=true}finally{aiBusy=false;render()}
 });
 document.querySelector('#start')?.addEventListener('click',async()=>{if(scanner)return;try{scanner=new Html5Qrcode('reader');await scanner.start({facingMode:'environment'},{fps:10,qrbox:220},async text=>{let payload;try{payload=JSON.parse(text)}catch{return}if(payload.app!=='SmartAttend'||!payload.session||!payload.token)return;await stopScanner();const {data,error}=await db.rpc('register_attendance',{p_session_id:payload.session,p_qr_token:payload.token});if(error)show(error.message,true);else{notice=data||'Attendance recorded';noticeError=false;await reload()}},()=>{})}catch(e){await stopScanner();show('Camera unavailable: '+(e.message||'Check permissions'),true)}});
 document.querySelector('#stop')?.addEventListener('click',stopScanner);
 document.querySelector('#csv')?.addEventListener('click',()=>{const rows=[['Student','Student number','Module','Scanned at'],...records.filter(r=>selectedReportModule==='all'||r.module_code===selectedReportModule).map(r=>[r.student_name,r.student_number,r.module_code,r.scanned_at])];const csv=rows.map(row=>row.map(x=>'"'+String(x??'').replace(/^[=+@-]/,"'").replace(/"/g,'""')+'"').join(',')).join('\r\n');const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download=(selectedReportModule==='all'?'All_Modules':selectedReportModule)+'_Attendance_Report.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)});
 if(profile?.role==='lecturer'&&sessions[0]){const s=sessions[0];QRCode.toCanvas(document.querySelector('#qr'),JSON.stringify({app:'SmartAttend',session:s.id,token:s.qr_token}),{width:230,margin:2}).catch(e=>console.error(e))}
}
// Lightweight near-real-time refresh, no database publication changes required.
// Only poll while the lecturer dashboard is visible, and avoid overwriting an active AI request.
function startAutoRefresh(){if(autoRefreshTimer)clearInterval(autoRefreshTimer);autoRefreshTimer=setInterval(async()=>{
 if(!session||profile?.role!=='lecturer'||document.hidden||aiBusy)return;
 try{await load();render()}catch(e){console.warn('Auto refresh:',e.message)}
},10000)}
async function init(){if(!db){render();return}const {data,error}=await db.auth.getSession();if(error){show(error.message,true);return}session=data.session;try{await load()}catch(e){notice=e.message;noticeError=true}render();startAutoRefresh();db.auth.onAuthStateChange((_event,s)=>{const changed=session?.user?.id!==s?.user?.id;session=s;if(changed){stopScanner();notice='';reload()}})}
init();
