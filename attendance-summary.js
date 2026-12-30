import {createClient} from '@supabase/supabase-js';

const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export default {
 async fetch(request){
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  const bearer=request.headers.get('authorization')||'';
  const token=bearer.startsWith('Bearer ')?bearer.slice(7):'';
  if(!token)return json({error:'Sign in as a lecturer first'},401);
  const url=process.env.VITE_SUPABASE_URL;
  const key=process.env.VITE_SUPABASE_ANON_KEY;
  const openaiKey=process.env.OPENAI_API_KEY;
  if(!url||!key)return json({error:'Supabase server configuration missing'},503);
  if(!openaiKey)return json({error:'AI reporting is not configured yet. Add OPENAI_API_KEY to Vercel.'},503);
  try{
   const supabase=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`}}});
   const {data:{user},error:userError}=await supabase.auth.getUser(token);
   if(userError||!user)return json({error:'Invalid or expired login'},401);
   const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',user.id).single();
   if(profileError||profile?.role!=='lecturer')return json({error:'Lecturer access required'},403);
   const {data,error}=await supabase.rpc('lecturer_attendance_analytics');
   if(error)throw error;
   // Only aggregated statistics go to the model, never student names or numbers.
   const aggregate={};
   for(const row of data||[]){
    const module=row.module_code;
    if(!aggregate[module])aggregate[module]={enrolled:0,completed_sessions:Number(row.lectures_held||0),below75:0,percentages:[]};
    const a=aggregate[module];a.enrolled++;
    if(row.attendance_percentage!==null)a.percentages.push(Number(row.attendance_percentage));
    if(row.attendance_status==='Below 75%')a.below75++;
   }
   const summary=Object.entries(aggregate).map(([module,v])=>({module,enrolled:v.enrolled,completed_sessions:v.completed_sessions,below_75_percent:v.below75,average_attendance_percent:v.percentages.length?Math.round(v.percentages.reduce((a,b)=>a+b,0)/v.percentages.length*10)/10:null}));
   if(!summary.length)return json({summary:'No module enrolments available for analysis yet.'});
   const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${openaiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',max_output_tokens:350,instructions:'You are an attendance reporting assistant. Summarize only the supplied aggregate data. Do not invent facts, causes of absence, or predictions. Use concise lecturer-friendly language, note modules with no completed sessions, and recommend human review of low attendance. Do not infer student identities.',input:JSON.stringify(summary)})});
   const result=await response.json();
   if(!response.ok)return json({error:'AI provider request failed. Check API credits and model access.'},502);
   const text=result.output_text||result.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'';
   return json({summary:text||'No summary returned. Please retry.'});
  }catch(e){console.error('Summary error',e.message);return json({error:'Unable to generate attendance summary.'},500)}
 }
};
