// SmartAttend Vercel server function: Gemini API, lecturer-only, aggregate data only.
import {createClient} from '@supabase/supabase-js';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export default {
 async fetch(request){
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  const auth=request.headers.get('authorization')||'';
  const jwt=auth.startsWith('Bearer ')?auth.slice(7):'';
  if(!jwt)return json({error:'Please sign in as a lecturer'},401);
  const url=process.env.VITE_SUPABASE_URL;
  const key=process.env.VITE_SUPABASE_ANON_KEY;
  const geminiKey=process.env.GEMINI_API_KEY;
  if(!url||!key)return json({error:'Supabase configuration missing'},503);
  if(!geminiKey)return json({error:'Gemini is not configured. Add GEMINI_API_KEY in Vercel.'},503);
  try{
   const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${jwt}`}}});
   const {data:{user},error:authError}=await db.auth.getUser(jwt);
   if(authError||!user)return json({error:'Invalid or expired login'},401);
   const {data:profile,error:profileError}=await db.from('profiles').select('role').eq('id',user.id).single();
   if(profileError||profile?.role!=='lecturer')return json({error:'Lecturer access required'},403);
   const {data:rows,error:reportError}=await db.rpc('lecturer_attendance_analytics');
   if(reportError)throw reportError;
   // Aggregate locally: no student names, numbers, emails or raw records leave Supabase.
   const grouped=new Map();
   for(const row of rows||[]){
    if(!grouped.has(row.module_code))grouped.set(row.module_code,{module:row.module_code,enrolled:0,completed_lectures:Number(row.lectures_held||0),below_75:0,percentages:[]});
    const g=grouped.get(row.module_code);g.enrolled++;
    if(row.attendance_percentage!==null)g.percentages.push(Number(row.attendance_percentage));
    if(row.attendance_status==='Below 75%')g.below_75++;
   }
   const stats=[...grouped.values()].map(({percentages,...g})=>({...g,average_attendance_percent:percentages.length?Math.round(percentages.reduce((a,b)=>a+b,0)/percentages.length*10)/10:null}));
   if(!stats.length)return json({summary:'No attendance data is available for your modules yet.'});
   const model=process.env.GEMINI_MODEL||'gemini-3.8-flash';
   const prompt='Write a concise lecturer-friendly attendance summary using only this aggregated JSON. Mention average attendance, counts below 75%, and modules with no completed lectures. Recommend human review, not automatic sanctions. Do not invent facts, student identities, or reasons for absence.\n'+JSON.stringify(stats);
   const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':geminiKey},
    body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:450}})
   });
   const result=await response.json();
   if(!response.ok){console.error('Gemini error status:',response.status,'code:',result.error?.status);return json({error:response.status===429?'Gemini free quota reached. Try again later.':'Gemini request failed. Check the selected model and API key in Google AI Studio.'},502)}
   const summary=result.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('\n').trim();
   return json({summary:summary||'Gemini returned no text. Try another supported model.'});
  }catch(e){console.error('AI report error:',e.message);return json({error:'Unable to generate AI summary. Check Vercel function logs.'},500)}
 }
};
