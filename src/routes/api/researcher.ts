/* eslint-disable prettier/prettier */
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { getAIProviderConfig, aiProviderErrorCode } from "@/lib/ai-provider.server";
import { z } from "zod";
async function authenticate(request: Request) {
 const token=request.headers.get("authorization")?.replace(/^Bearer\s+/i,""); if(!token)return null;
 const url=process.env["SUPABASE_URL"]??process.env["VITE_SUPABASE_URL"];
 const key=process.env["SUPABASE_PUBLISHABLE_KEY"]??process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
 if(!url||!key)return null;
 const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await sb.auth.getUser(token); return error||!data.user?null:data.user;
}
const schema=z.object({query:z.string().trim().min(3).max(6000),language:z.enum(["ar","en"]).default("ar"),depth:z.enum(["basic","advanced"]).default("advanced")});
export const Route=createFileRoute("/api/researcher")({server:{handlers:{POST:async({request})=>{
 const user=await authenticate(request);if(!user)return Response.json({error:"err.auth"},{status:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:"err.researchRequest"},{status:400});
 const key=process.env["TAVILY_API_KEY_2"];if(!key)return Response.json({error:"err.researchConfig"},{status:503});
 const config=getAIProviderConfig("chat");if(!config)return Response.json({error:"err.aiConfig"},{status:503});
 const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),90000);
 try{
  const sr=await fetch("https://api.tavily.com/search",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({query:parsed.data.query,topic:"general",search_depth:parsed.data.depth,max_results:parsed.data.depth==="advanced"?8:5,include_answer:false,include_raw_content:false}),signal:abort.signal});
  if(!sr.ok){console.error("Researcher Tavily error",sr.status,(await sr.text()).slice(0,400));return Response.json({error:"err.researchSearch"},{status:502});}
  const data=await sr.json() as {results?:Array<{title?:string;url?:string;content?:string}>};
  const sources=(data.results??[]).flatMap(s=>{if(!s.url||!s.content)return[];try{const u=new URL(s.url);if(!["http:","https:"].includes(u.protocol))return[];return[{title:s.title?.trim()||u.hostname,url:u.toString(),snippet:s.content.slice(0,2200)}]}catch{return[]}});
  if(!sources.length)return Response.json({error:"err.researchEmpty"},{status:404});
  const system=parsed.data.language==="ar"?"أنت XOVA Researcher، وكيل بحث متخصص. استخدم المصادر المقدمة فقط ولا تخترع معلومات. اكتب تقريرًا عربيًا منظمًا بملخص ونتائج وتحليل وخلاصة، واستشهد بالمصادر بأرقام [1] حسب ترتيبها. وضح أي نقص أو تعارض.":"You are XOVA Researcher, a careful research agent. Use only supplied sources and never invent claims. Write a structured report with summary, findings, analysis and conclusion. Cite sources as [1] in order and flag gaps or conflicts.";
  const sourceText=sources.map((s,i)=>"["+(i+1)+"] "+s.title+"\n"+s.url+"\n"+s.snippet).join("\n\n");
  const ai=await fetch(config.endpoint,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+config.apiKey},body:JSON.stringify({model:config.model,temperature:0.2,max_tokens:5000,messages:[{role:"system",content:system},{role:"user",content:"Research question: "+parsed.data.query+"\\n\\nSources:\\n"+sourceText}]}),signal:abort.signal});
  if(!ai.ok){const detail=(await ai.text()).slice(0,800);console.error("Researcher AI error",ai.status,detail);return Response.json({error:aiProviderErrorCode(ai.status,detail)},{status:502});}
  const result=await ai.json() as {choices?:Array<{message?:{content?:string|Array<{text?:string}>}} >};
  const raw=result.choices?.[0]?.message?.content;const report=typeof raw==="string"?raw:Array.isArray(raw)?raw.map(p=>p.text??"").join(""):"";
  if(!report.trim())return Response.json({error:"err.researchEmpty"},{status:502});
  return Response.json({report,sources,query:parsed.data.query,researchedAt:new Date().toISOString()});
 }catch(e){if(abort.signal.aborted)return Response.json({error:"err.researchTimeout"},{status:504});console.error("Researcher failed",e);return Response.json({error:"err.researchFailed"},{status:502});}finally{clearTimeout(timer);}
}}}});
