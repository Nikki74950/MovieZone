const API = "https://api.themoviedb.org/3";
const CORS = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{...CORS,"Content-Type":"application/json; charset=utf-8","Cache-Control":status===200?"public, max-age=300, s-maxage=900":"no-store"}});}
function safeId(value){return /^\d{1,12}$/.test(value||"");}
async function tmdb(path,env){if(!env.TMDB_API_KEY)throw new Error("TMDB_API_KEY is not configured");const url=new URL(API+path);const response=await fetch(url,{headers:{Authorization:"Bearer "+env.TMDB_API_KEY,Accept:"application/json"}});if(!response.ok)throw new Error("Metadata provider returned "+response.status);return response.json();}
export async function onRequestOptions(){return new Response(null,{status:204,headers:CORS});}
export async function onRequestGet({request,env}){try{const url=new URL(request.url);const parts=url.pathname.replace(/^\/api\/?/,"").split("/").filter(Boolean).map(decodeURIComponent);if(parts[0]==="health")return json({ok:true,service:"moviezone-api",metadataConfigured:Boolean(env.TMDB_API_KEY)});if(!env.TMDB_API_KEY)return json({error:"Catalogue not configured. Add TMDB_API_KEY in Cloudflare Pages environment variables."},503);
if(parts[0]==="home"){const [trending,movies,tv]=await Promise.all([tmdb("/trending/all/week",env),tmdb("/movie/popular",env),tmdb("/tv/popular",env)]);return json({trending:trending.results||[],movies:movies.results||[],tv:tv.results||[]});}
if(parts[0]==="search"){const q=(url.searchParams.get("q")||"").trim().slice(0,100);if(q.length<2)return json({page:1,results:[]});const page=Math.max(1,Math.min(500,Number(url.searchParams.get("page")||1)));return json(await tmdb("/search/multi?query="+encodeURIComponent(q)+"&page="+page+"&include_adult=false",env));}
const kind=parts[0];if(!["movie","tv"].includes(kind)||!safeId(parts[1]))return json({error:"Route not found"},404);const id=parts[1];
if(parts.length===2)return json(await tmdb("/"+kind+"/"+id+"?append_to_response=credits",env));
if(parts[2]==="recommendations")return json(await tmdb("/"+kind+"/"+id+"/recommendations",env));
if(kind==="tv"&&parts[2]==="season"&&/^\d{1,3}$/.test(parts[3]||""))return json(await tmdb("/tv/"+id+"/season/"+parts[3],env));
if(parts[2]==="watch-providers"){const region=(url.searchParams.get("region")||"US").toUpperCase();if(!/^[A-Z]{2}$/.test(region))return json({error:"Invalid region"},400);const data=await tmdb("/"+kind+"/"+id+"/watch/providers",env);return json({results:data.results?.[region]||null,link:data.results?.[region]?.link||null,region});}
return json({error:"Route not found"},404);
}catch(error){return json({error:error.message||"Unexpected API error"},502);}}
