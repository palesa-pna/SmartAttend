// SmartAttend: OpenRouter free AI reporting with secure lecturer access and a rules-based fallback.
import {createClient} from '@supabase/supabase-js';

const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function fallback(stats){return 'Automated attendance summary (OpenRouter unavailable):\n'+stats.map(s=>`${s.module}: ${s.enrolled} enrolled; ${s.completed_lectures} completed lecture(s); ${s.average_attendance_percent===null?'no completed lectures yet':`average attendance ${s.average_attendance_percent}%`}; ${s.below_75} below 75%.`).join('\n')+'\nPlease review flagged attendance records before contacting students.'}

function extractText(result){
 const output=(result.output||[]).flatMap(item=>item.content||[])
  .filter(part=>part.type==='output_text'||part.type==='text')
  .map(part=>part.text||'').join('\n');
 const chat=result.choices?.[0]?.message?.content;
 return String(result.output_text||output||(typeof chat==='string'?chat:'')||'').trim();
}

export default {
 async fetch(request){
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  let requested='all';try{const body=await request.json();requested=typeof body.module_code==='string'?body.module_code:'all'}catch{}
  const header=request.headers.get('authorization')||'';
  const token=header.startsWith('Bearer ')?header.slice(7):'';
  if(!token)return json({error:'Lecturer login required'},401);
  const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_ANON_KEY;
  if(!url||!key)return json({error:'Supabase configuration missing'},503);
  try{
   const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`}}});
   const {data:{user},error:userError}=await db.auth.getUser(token);
   if(userError||!user)return json({error:'Login expired'},401);
   const {data:profile,error:profileError}=await db.from('profiles').select('role').eq('id',user.id).single();
   if(profileError||profile?.role!=='lecturer')return json({error:'Lecturer access required'},403);
   const {data:rows,error:reportError}=await db.rpc('lecturer_attendance_analytics');
   if(reportError)throw reportError;
   const scopedRows=requested==='all'?(rows||[]):(rows||[]).filter(r=>r.module_code===requested);
   if(requested!=='all'&&!scopedRows.length)return json({error:'Module unavailable for this lecturer'},403);
   const grouped=new Map();
   for(const r of scopedRows){
    if(!grouped.has(r.module_code))grouped.set(r.module_code,{module:r.module_code,enrolled:0,completed_lectures:Number(r.lectures_held||0),below_75:0,percentages:[]});
    const g=grouped.get(r.module_code);g.enrolled++;
    if(r.attendance_percentage!==null)g.percentages.push(Number(r.attendance_percentage));
    if(r.attendance_status==='Below 75%')g.below_75++;
   }
   const stats=[...grouped.values()].map(({percentages,...s})=>({...s,average_attendance_percent:percentages.length?Math.round(percentages.reduce((a,b)=>a+b,0)/percentages.length*10)/10:null}));
   if(!stats.length)return json({summary:'No enrolled students or attendance statistics are available.'});
   const openrouterKey=process.env.OPENROUTER_API_KEY;
   if(!openrouterKey)return json({summary:fallback(stats),mode:'rules-based'});
   const model='openrouter/free';
   const prompt='Summarize only these aggregated attendance figures for a lecturer. Mention modules with no completed lectures, average attendance, and numbers below 75%. Do not invent facts, causes, predictions, or identities. Recommend human review.\n'+JSON.stringify(stats);
   let lastStatus=0;
   for(let attempt=0;attempt<3;attempt++){
    if(attempt)await pause(attempt*1200);
    try{
     const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
     let response;
     try{
      response=await fetch('https://openrouter.ai/api/v1/chat/completions',{
       method:'POST',signal:controller.signal,
       headers:{'Content-Type':'application/json','Authorization':`Bearer ${openrouterKey}`},
       body:JSON.stringify({model,messages:[{role:'system',content:'You write short, factual attendance summaries. Output the final answer as plain text.'},{role:'user',content:prompt}],max_tokens:900})
      });
     }finally{clearTimeout(timer)}
     lastStatus=response.status;
     const result=await response.json();
     if(response.ok){
      const text=extractText(result);
      if(text)return json({summary:text,mode:'openrouter'});
      // Log only response metadata, never API keys or private student data.
      console.warn('OpenRouter HTTP 200 without text (chat completions). Model:',result.model,'status:',result.status,'output types:',(result.output||[]).map(x=>x.type));
      break;
     }
     console.error('OpenRouter response status:',response.status,'error code:',result.error?.code||result.error?.status);
     if(![429,500,502,503,504].includes(response.status))break;
    }catch(e){console.warn('OpenRouter request failure:',e.name);lastStatus=503}
   }
   console.warn('OpenRouter unavailable; returning rules-based summary. Last HTTP status:',lastStatus);
   return json({summary:fallback(stats),mode:'rules-based'});
  }catch(e){console.error('Attendance summary error:',e.message);return json({error:'Unable to retrieve attendance statistics.'},500)}
 }
};
