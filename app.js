const API = "/api";
const STORAGE = {watchlist:"moviezone-watchlist-v1",history:"moviezone-history-v1"};
const state = {filter:"all",query:"",watchlist:readStore(STORAGE.watchlist),history:readStore(STORAGE.history),catalogue:{trending:[],trendingToday:[],movies:[],shows:[],latest:[],fans:[],topRated:[],topRatedMovies:[],comedy:[],anime:[],aotMovies:[],year2026:[]},personalRecommendations:[],featured:null,remoteResults:[],detailItems:[],currentDetailId:null,currentDetailKind:"movie",searchTimer:null,browseType:"movie",browseSort:"popularity.desc",browseRegion:"US",browseGenre:"",browseProvider:"",discoveryResults:[],moviePage:1,tvPage:1,movieLoading:false,tvLoading:false};
const $ = (selector) => document.querySelector(selector);


function readStore(key){try{const value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value:[];}catch{return [];}}
function saveStore(){try{localStorage.setItem(STORAGE.watchlist,JSON.stringify(state.watchlist));localStorage.setItem(STORAGE.history,JSON.stringify(state.history));}catch(error){console.warn("MovieZone could not save local lists in this browser.",error);}}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
function posterUrl(path){return path?"https://image.tmdb.org/t/p/w342"+path:"";}
function titleName(item){return item.title||item.name||"Untitled";}
function yearOf(item){const date=item.release_date||item.first_air_date||"";return date?date.slice(0,4):"Year unknown";}
function keyOf(item){return (item.media_type||item.type||"movie")+":"+item.id;}
function normalise(item,type){return {...item,media_type:item.media_type||type||"movie"};}
function card(item){const title=titleName(item);const saved=state.watchlist.some(x=>keyOf(x)===keyOf(item));const image=posterUrl(item.poster_path);return '<article class="movie-card"><button class="poster-button" data-details="'+escapeHtml(keyOf(item))+'" aria-label="View details for '+escapeHtml(title)+'">'+(image?'<img loading="lazy" decoding="async" fetchpriority="low" src="'+image+'" alt="Poster for '+escapeHtml(title)+'">':'<span class="poster-placeholder">'+escapeHtml(title)+'</span>')+'</button><div class="card-meta"><div><h4>'+escapeHtml(title)+'</h4><small>'+escapeHtml(yearOf(item))+' · '+(item.media_type==="tv"?"TV":"Movie")+'</small></div><button class="save-button '+(saved?"saved":"")+'" data-save="'+escapeHtml(keyOf(item))+'" aria-label="'+(saved?"Remove from":"Add to")+' watchlist">'+(saved?"♥":"♡")+'</button></div></article>';}
function renderGrid(selector,items){const el=$(selector);if(!el)return;const filtered=items.filter(item=>{const kind=item.media_type==="tv"?"tv":"movie";return (state.filter==="all"||state.filter===kind)&&titleName(item).toLowerCase().includes(state.query);});el.innerHTML=filtered.length?filtered.map(card).join(""):'<p class="muted">No titles match this search.</p>';}
function renderRail(selector,items,ranked=false){const el=$(selector);if(!el)return;const filtered=(items||[]).filter(item=>(state.filter==="all"||(item.media_type==="tv"?"tv":"movie")===state.filter)&&titleName(item).toLowerCase().includes(state.query)).slice(0,ranked?10:30);el.innerHTML=filtered.length?filtered.map((item,index)=>ranked?'<div class="top-ten-item"><span class="top-ten-number" aria-hidden="true">'+(index+1)+'</span>'+card(item)+'</div>':card(item)).join(""):'<p class="muted">No titles to show yet.</p>';}
function allCatalogueItems(){return [...state.catalogue.trending,...state.catalogue.movies,...state.catalogue.shows,...state.catalogue.aotMovies,...state.catalogue.year2026,...state.catalogue.latest,...state.catalogue.fans,...state.catalogue.topRated,...state.personalRecommendations,...state.watchlist,...state.remoteResults,...state.detailItems,...state.discoveryResults];}
function renderAll(){renderGrid("#searchResultsGrid",state.remoteResults);renderRail("#trendingTodayGrid",state.catalogue.trendingToday);renderRail("#trendingGrid",state.catalogue.trending.slice(0,10),true);renderRail("#latestGrid",state.catalogue.latest);renderRail("#topRatedMoviesGrid",state.catalogue.topRatedMovies);renderRail("#fansGrid",state.catalogue.fans);renderRail("#personalGrid",state.personalRecommendations);renderRail("#comedyGrid",state.catalogue.comedy||[]);renderRail("#animeGrid",state.catalogue.anime||[]);renderRail("#aotMoviesGrid",state.catalogue.aotMovies||[]);renderRail("#year2026Grid",state.catalogue.year2026||[]);renderRail("#moviesGrid",state.catalogue.movies);renderRail("#showsGrid",state.catalogue.shows);renderSaved();renderFeatured();}
function renderFeatured(){
 const items=[...state.catalogue.trending,...state.catalogue.movies,...state.catalogue.shows].filter((item,index,all)=>item.backdrop_path&&all.findIndex(x=>keyOf(x)===keyOf(item))===index).slice(0,5);
 if(!items.length)return;
 if(!state.featured||!items.some(x=>keyOf(x)===keyOf(state.featured)))state.featured=items[0];
 const item=state.featured,title=titleName(item),kind=item.media_type==="tv"?"Series":"Movie";
 const backdrop=$("#featuredBackdrop"),heading=$("#featuredTitle"),meta=$("#featuredMeta"),overview=$("#featuredOverview"),watch=$("#featuredWatch"),save=$("#featuredSave"),thumbs=$("#featuredThumbs"),count=$("#featuredCount");
 if(backdrop)backdrop.style.backgroundImage='url("https://image.tmdb.org/t/p/w1280'+item.backdrop_path+'")';
 if(heading)heading.textContent=title;
 if(meta)meta.textContent='★ '+(item.vote_average?Number(item.vote_average).toFixed(1):"—")+'   ·   '+yearOf(item)+'   ·   '+kind;
 if(overview)overview.textContent=item.overview||"Discover more about this title in MovieZone.";
 if(watch)watch.dataset.featured=keyOf(item);
 const isSaved=state.watchlist.some(x=>keyOf(x)===keyOf(item));
 if(save){save.dataset.featuredSave=keyOf(item);save.innerHTML=(isSaved?"✓ ":"＋ ")+(isSaved?"In My List":"Add to My List");}
 if(thumbs)thumbs.innerHTML=items.map(x=>'<button class="feature-thumb '+(keyOf(x)===keyOf(item)?"active":"")+'" type="button" data-featured="'+escapeHtml(keyOf(x))+'" aria-label="Feature '+escapeHtml(titleName(x))+'"><img loading="lazy" src="'+posterUrl(x.backdrop_path||x.poster_path)+'" alt=""></button>').join("");
 if(count)count.textContent=String(items.length).padStart(2,"0");
}
function renderSaved(){const watch=$("#watchlistItems"),history=$("#historyItems");if(!watch||!history)return;const all=allCatalogueItems();const resolve=(key)=>all.find(x=>keyOf(x)===key)||state.watchlist.find(x=>keyOf(x)===key);const saved=state.watchlist.map(resolve).filter(Boolean);const recent=state.history.map(resolve).filter(Boolean);watch.innerHTML=saved.length?saved.map(card).join(""):"Your watchlist is empty. Add a title using the ♡ button.";history.innerHTML=recent.length?recent.map(card).join(""):"No recently viewed titles yet.";}
async function request(path){const response=await fetch(API+path,{headers:{Accept:"application/json"}});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Catalogue request failed ("+response.status+")");return data;}
function recommendationKey(value){
 if(typeof value==="string"){const [kind,id]=value.split(":");return ["movie","tv"].includes(kind)&&/^\\d+$/.test(id||"")?kind+":"+id:null;}
 if(!value||typeof value!=="object"||!value.id)return null;
 const kind=value.media_type||value.type||"movie";
 return ["movie","tv"].includes(kind)?kind+":"+String(value.id):null;
}
async function loadPersonalRecommendations(){
 const watchlistKeys=state.watchlist.map(recommendationKey).filter(Boolean);
 const historyKeys=state.history.map(recommendationKey).filter(Boolean);
 // Include both sources so a long watch history cannot crowd out My List titles.
 const seeds=[...new Set([...watchlistKeys.slice(0,4),...historyKeys.slice(0,4)])];
 if(!seeds.length){$("#personalGrid").innerHTML='<p class="muted">Open a few titles or add them to My List to build recommendations for you.</p>';return;}
 const recs=await Promise.all(seeds.map(async key=>{
  const [kind,id]=key.split(":");
  try{const d=await request("/"+kind+"/"+id+"/recommendations");return (d.results||[]).map(x=>normalise(x,kind));}
  catch{return [];}
 }));
 const seen=new Set([...watchlistKeys,...historyKeys]);
 const counts=new Map();
 recs.flat().forEach(item=>{const key=keyOf(item);if(!seen.has(key))counts.set(key,(counts.get(key)||0)+1);});
 state.personalRecommendations=[...new Map(recs.flat().filter(item=>!seen.has(keyOf(item))).map(item=>[keyOf(item),item])).values()]
  .sort((a,b)=>(counts.get(keyOf(b))||0)-(counts.get(keyOf(a))||0)||((b.vote_average||0)-(a.vote_average||0))).slice(0,12);
 renderRail("#personalGrid",state.personalRecommendations);
}
async function loadAnimeTitles(){
 try{
  const data=await request("/discover?type=tv&sort=popularity.desc&region=US&page=1&genre=16&language=ja");
  state.catalogue.anime=(data.results||[]).map(x=>normalise(x,"tv"));
  renderRail("#animeGrid",state.catalogue.anime);
 }catch(error){
  const grid=$("#animeGrid");
  if(grid)grid.innerHTML='<p class="muted">Anime titles are temporarily unavailable.</p>';
 }
}

async function loadAotMovies(){
 try{
  const data=await request("/search?q=Attack%20on%20Titan");
  const results=(data.results||[]).filter(x=>x.media_type==="movie"&&/attack\s*on\s*titan/i.test(titleName(x)));
  state.catalogue.aotMovies=results.map(x=>normalise(x,"movie"));
  renderRail("#aotMoviesGrid",state.catalogue.aotMovies);
 }catch(error){
  const grid=$("#aotMoviesGrid");
  if(grid)grid.innerHTML='<p class="muted">Attack on Titan movies are temporarily unavailable.</p>';
 }
}

async function loadComedyTitles(){
 try{
  const data=await request("/discover?type=movie&sort=popularity.desc&region=US&page=1&genre=35");
  state.catalogue.comedy=(data.results||[]).map(x=>normalise(x,"movie"));
  renderRail("#comedyGrid",state.catalogue.comedy);
 }catch(error){
  const grid=$("#comedyGrid");
  if(grid)grid.innerHTML='<p class="muted">Comedy titles are temporarily unavailable.</p>';
 }
}

async function load2026Movies(){
 try{
  const data=await request("/discover?type=movie&sort=popularity.desc&region=US&page=1&year=2026");
  state.catalogue.year2026=(data.results||[]).map(x=>normalise(x,"movie"));
  renderRail("#year2026Grid",state.catalogue.year2026);
 }catch(error){
  const grid=$("#year2026Grid");
  if(grid)grid.innerHTML='<p class="muted">2026 movie listings are temporarily unavailable.</p>';
 }
}

async function loadCatalogue(){const status=$("#catalogueStatus");try{const data=await request("/home");state.catalogue.trending=(data.trendingWeek||data.trending||[]).map(x=>normalise(x));state.catalogue.trendingToday=(data.trendingToday||[]).map(x=>normalise(x));state.catalogue.movies=(data.movies||[]).map(x=>normalise(x,"movie"));state.catalogue.shows=(data.tv||[]).map(x=>normalise(x,"tv"));state.catalogue.latest=(data.latest||[]).map(x=>normalise(x));state.catalogue.fans=(data.fans||[]).map(x=>normalise(x));state.catalogue.topRated=(data.topRated||[]).map(x=>normalise(x));state.catalogue.topRatedMovies=(data.topRatedMovies||state.catalogue.topRated.filter(x=>(x.media_type||"movie")==="movie")).map(x=>normalise(x,"movie"));status.textContent=data.partial?"Live catalogue · some sections unavailable":"Live catalogue";renderAll();if(data.partial){const failed=(data.failedSections||[]).join(", ");status.title=failed?"Temporarily unavailable: "+failed:"Some sections could not load";}await loadPersonalRecommendations();}catch(error){status.textContent="Catalogue connection failed";status.title=error.message||"TMDB catalogue request failed";const message='<p class="muted">'+escapeHtml(error.message||"Movie and TV information could not be loaded. Please try again later.")+'</p>';["#trendingGrid","#latestGrid","#fansGrid","#personalGrid","#moviesGrid","#showsGrid"].forEach(s=>{if($(s))$(s).innerHTML=message;});}}


async function loadMoreTitles(type){
 const isTv=type==="tv",loadingKey=isTv?"tvLoading":"movieLoading",pageKey=isTv?"tvPage":"moviePage",listKey=isTv?"shows":"movies",button=$("#loadMore"+(isTv?"Series":"Movies"));
 if(state[loadingKey])return;
 state[loadingKey]=true;if(button){button.disabled=true;button.textContent="Loading…";}
 try{
  const next=state[pageKey]+1;
  const data=await request("/catalogue?type="+type+"&page="+next);
  const incoming=(data.results||[]).map(x=>normalise(x,type));
  const existing=new Set(state.catalogue[listKey].map(keyOf));
  state.catalogue[listKey].push(...incoming.filter(x=>!existing.has(keyOf(x))));
  state[pageKey]=next;renderAll();
  if(button){button.disabled=false;button.textContent=incoming.length?"Load more "+(isTv?"series":"movies"):"No more titles";if(!incoming.length)button.disabled=true;}
 }catch(error){if(button){button.disabled=false;button.textContent="Try again";}}
 finally{state[loadingKey]=false;}
}

async function loadDiscoveryOptions(){
 const type=state.browseType,region=state.browseRegion;
 const [genresResult,providersResult]=await Promise.allSettled([
  request("/genres?type="+type),
  request("/providers?type="+type+"&region="+region)
 ]);
 const genres=genresResult.status==="fulfilled"?genresResult.value:{genres:[]};
 const providers=providersResult.status==="fulfilled"?providersResult.value:{results:[]};
 state.availableGenres=genres.genres||[];
 const allowedProviderIds = new Set(["8","9","15","337"]);
 state.availableProviders=(providers.results||[]).filter(p=>allowedProviderIds.has(String(p.provider_id)));
 renderDiscoveryOptions();
}
function renderDiscoveryOptions(){
 const genres=$("#genreList"),providers=$("#providerList");
 const featuredGenres=[
  {label:"Action",match:["action","action & adventure"]},
  {label:"Comedy",match:["comedy"]},
  {label:"Horror",match:["horror"]},
  {label:"Sci-Fi",match:["science fiction","sci-fi","sci-fi & fantasy","science fiction & fantasy"]},
  {label:"Romance",match:["romance"]},
  {label:"Animation",match:["animation"]},
  {label:"Crime",match:["crime"]},
  {label:"Documentary",match:["documentary"]}
 ];
 const genreTiles=featuredGenres.map(item=>{const found=(state.availableGenres||[]).find(g=>item.match.includes(String(g.name).toLowerCase()));return found?'<button type="button" class="genre-tile '+(String(found.id)===state.browseGenre?"active":"")+'" data-genre="'+found.id+'"><span class="genre-name">'+item.label+'</span><span class="genre-action">Explore →</span></button>':"";}).filter(Boolean);
 const specialTiles=[
  {label:"Anime",icon:"🎌",target:"anime"},
  {label:"Attack on Titan",icon:"⚔️",target:"aot-movies"}
 ].map(item=>'<button type="button" class="genre-tile genre-special" data-section="'+item.target+'"><span class="genre-name">'+item.icon+' '+item.label+'</span><span class="genre-action">Explore →</span></button>');
 if(genres)genres.innerHTML=genreTiles.length?genreTiles.concat(specialTiles).join(""):specialTiles.join("");
 if(providers)providers.innerHTML=state.availableProviders?.length?state.availableProviders.map(p=>'<button type="button" class="provider-tile '+(String(p.provider_id)===state.browseProvider?"active":"")+'" data-provider="'+p.provider_id+'" aria-pressed="'+(String(p.provider_id)===state.browseProvider)+'">'+(p.logo_path?'<img loading="lazy" decoding="async" src="https://image.tmdb.org/t/p/w92'+p.logo_path+'" alt="">':'')+'<span>'+escapeHtml(p.provider_name)+'</span></button>').join(""):'<p class="muted">No streaming services are listed for this region.</p>';
 const label=$("#providerRegionLabel");const regionName=new Intl.DisplayNames([navigator.language||"en"],{type:"region"}).of(state.browseRegion)||state.browseRegion;if(label)label.textContent=regionName+" catalogue · Streaming services";
}
async function runDiscovery(){
 const params=new URLSearchParams({type:state.browseType,sort:state.browseSort,region:state.browseRegion,page:"1"});
 if(state.browseGenre)params.set("genre",state.browseGenre);
 if(state.browseProvider)params.set("provider",state.browseProvider);
 const row=$("#discoveryResults"),grid=$("#discoveryGrid"),heading=$("#discoveryResultsTitle");
 if(row)row.hidden=false;if(grid)grid.innerHTML='<p class="muted">Loading titles…</p>';
 if(heading)heading.textContent=state.browseProvider?(state.availableProviders||[]).find(p=>String(p.provider_id)===state.browseProvider)?.provider_name||"Streaming titles":(state.availableGenres||[]).find(g=>String(g.id)===state.browseGenre)?.name||"Explore titles";
 try{const data=await request("/discover?"+params.toString());state.discoveryResults=(data.results||[]).map(x=>normalise(x,state.browseType));if(grid)grid.innerHTML=state.discoveryResults.length?state.discoveryResults.map(card).join(""):'<p class="muted">No titles found. Try another filter or region.</p>';}
 catch(error){if(grid)grid.innerHTML='<p class="muted">Could not load titles. Please try again.</p>';}
}
function setupDiscovery(){
 $("#browseType")?.addEventListener("change",async e=>{state.browseType=e.currentTarget.value;state.browseGenre="";state.browseProvider="";const revenue=$("#browseSort")?.querySelector('option[value="revenue.desc"]');if(revenue)revenue.disabled=state.browseType==="tv";if(state.browseType==="tv"&&state.browseSort==="revenue.desc"){state.browseSort="popularity.desc";$("#browseSort").value=state.browseSort;}await loadDiscoveryOptions();runDiscovery();});
 $("#browseSort")?.addEventListener("change",e=>{state.browseSort=e.currentTarget.value;runDiscovery();});
 $("#genreList")?.addEventListener("click",e=>{const sectionButton=e.target.closest("[data-section]");if(sectionButton){document.getElementById(sectionButton.dataset.section)?.scrollIntoView({behavior:"smooth",block:"start"});return;}const button=e.target.closest("[data-genre]");if(!button)return;state.browseGenre=state.browseGenre===button.dataset.genre?"":button.dataset.genre;renderDiscoveryOptions();runDiscovery();});
 $("#providerList")?.addEventListener("click",e=>{const button=e.target.closest("[data-provider]");if(!button)return;state.browseProvider=state.browseProvider===button.dataset.provider?"":button.dataset.provider;renderDiscoveryOptions();runDiscovery();});
 $("#clearDiscovery")?.addEventListener("click",()=>{state.browseGenre="";state.browseProvider="";renderDiscoveryOptions();$("#discoveryResults").hidden=true;});
 loadDiscoveryOptions().catch(()=>{if($("#genreList"))$("#genreList").innerHTML='<p class="muted">Genres are unavailable.</p>';if($("#providerList"))$("#providerList").innerHTML='<p class="muted">Streaming services are unavailable.</p>';});
}

function remember(item){const key=keyOf(item);state.history=[key,...state.history.filter(x=>x!==key)].slice(0,20);saveStore();renderSaved();}
function formatRuntime(minutes){if(!minutes)return "";const h=Math.floor(minutes/60),m=minutes%60;return h?(h+"h "+(m?m+"m":"")):m+" min";}
function youtubeEmbed(key){return "https://www.youtube-nocookie.com/embed/"+encodeURIComponent(key)+"?autoplay=1&rel=0";}
async function loadWatchOptions(kind,id){
 const section=$("#watchOptions");if(!section)return;
 try{
  const data=await request("/"+kind+"/"+encodeURIComponent(id)+"/watch-providers?region=NG");
  const providers=data.results||{};
  const groups=[["Stream",providers.flatrate||[]],["Free",providers.free||[]],["Ads",providers.ads||[]],["Rent",providers.rent||[]],["Buy",providers.buy||[]]];
  const available=groups.filter(([,items])=>items.length);
  const heading='<div class="detail-section-heading"><h3>Where to watch the full title</h3><span>NIGERIA · LICENSED SERVICES</span></div>';
  if(!available.length){section.innerHTML=heading+'<p class="muted">No licensed streaming option is currently listed for Nigeria.</p>'+(data.link?'<a class="button button-outline" href="'+escapeHtml(data.link)+'" target="_blank" rel="noopener noreferrer">Check availability</a>':"");return;}
  section.innerHTML=heading+available.map(([label,items])=>'<div class="watch-provider-group"><b>'+label+'</b><div class="watch-provider-list">'+items.map(p=>'<span class="watch-provider"><img loading="lazy" src="https://image.tmdb.org/t/p/w92'+p.logo_path+'" alt=""><span>'+escapeHtml(p.provider_name)+'</span></span>').join("")+'</div></div>').join("")+(data.link?'<a class="button button-outline" href="'+escapeHtml(data.link)+'" target="_blank" rel="noopener noreferrer">Open official availability list</a>':"");
 }catch(error){section.innerHTML='<p class="muted">Streaming availability could not be checked right now.</p>';}
}
async function loadMovieZoneStream(kind,id){
 const mount=$("#playerMount"),frame=$("#getAnimateFrame");
 if(!mount||!frame)return false;
 try{
  const catalog=await request("/stream-catalog");
  const video=(catalog.videos||[]).find(item=>item.type===kind&&String(item.tmdbId)===String(id));
  const code=String(catalog.customerCode||""),uid=String(video?.streamUid||"");
  if(!video||!code||!/^[A-Za-z0-9_-]{4,80}$/.test(code)||!/^[A-Za-z0-9_-]{8,80}$/.test(uid))return false;
  const source="https://customer-"+code+".cloudflarestream.com/"+uid+"/iframe";
  frame.dataset.streamSrc=source;frame.dataset.src=source;frame.dataset.trailerSrc="";
  frame.removeAttribute("src");frame.src=source;
  const caption=mount.closest(".player-shell")?.nextElementSibling;
  if(caption&&caption.classList.contains("player-caption"))caption.textContent="Playing a MovieZone-hosted video. This title must be properly licensed for distribution."; 
  const badge=mount.closest(".watch-player-section")?.querySelector(".detail-section-heading span");
  if(badge)badge.textContent="MOVIEZONE STREAM";
  const label=$("#watchMovieNow")?.querySelector("span");if(label)label.textContent="Play full movie";
  return true;
 }catch(error){console.warn("MovieZone Stream catalogue unavailable.",error);return false;}
}
function startGetAnimatePlayback(frame,mount){
 if(!frame||!mount)return;
 const host="https://embed.getanimate.tech";
 if(!document.querySelector('link[data-mz-player-preconnect]')){
  const preconnect=document.createElement("link");preconnect.rel="preconnect";preconnect.href=host;preconnect.crossOrigin="anonymous";preconnect.dataset.mzPlayerPreconnect="true";document.head.appendChild(preconnect);
  const dns=document.createElement("link");dns.rel="dns-prefetch";dns.href=host;document.head.appendChild(dns);
 }
 const source=frame.dataset.streamSrc||frame.dataset.trailerSrc||frame.dataset.src||"";
 if(!source){let note=mount.querySelector(".player-no-trailer");if(!note){note=document.createElement("p");note.className="player-no-trailer muted";note.textContent="No official trailer is available for this title.";mount.appendChild(note);}return;}
 let status=mount.querySelector(".player-connection-status");
 if(!status){
  status=document.createElement("div");status.className="player-connection-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  const message=document.createElement("span");message.className="player-connection-message";message.textContent="Connecting to the player…";
  const retry=document.createElement("button");retry.type="button";retry.className="player-retry-button";retry.textContent="Retry";retry.hidden=true;
  retry.addEventListener("click",()=>{retry.hidden=true;message.textContent="Reconnecting to the player…";frame.removeAttribute("src");window.clearTimeout(frame._mzLoadTimer);frame.src=frame.dataset.src||source;frame._mzLoadTimer=window.setTimeout(()=>{message.textContent="The player is taking longer than expected. The provider may be unavailable.";retry.hidden=false;},18000);});
  status.append(message,retry);mount.appendChild(status);
  frame.addEventListener("load",()=>{window.clearTimeout(frame._mzLoadTimer);message.textContent="Player page opened. If the video does not start, the provider may be having trouble.";retry.hidden=false;});
  frame.addEventListener("error",()=>{window.clearTimeout(frame._mzLoadTimer);message.textContent="Could not connect to the player. Please try again.";retry.hidden=false;});
 }
 frame.loading="eager";frame.dataset.started="true";
 status.querySelector(".player-connection-message").textContent="Connecting to the player…";
 status.querySelector(".player-retry-button").hidden=true;
 if(frame.getAttribute("src")!==source){
  frame.src=source;
  window.clearTimeout(frame._mzLoadTimer);
  frame._mzLoadTimer=window.setTimeout(()=>{status.querySelector(".player-connection-message").textContent="The player is taking longer than expected. The provider may be unavailable.";status.querySelector(".player-retry-button").hidden=false;},18000);
 }
 mount.scrollIntoView({behavior:"smooth",block:"center"});
}
async function openDetails(key){
 const item=allCatalogueItems().find(x=>keyOf(x)===key);
 if(!item)return;
 remember(item);
 state.currentDetailId=item.id;state.currentDetailKind=item.media_type==="tv"?"tv":"movie";
 const dialog=$("#detailDialog"),content=$("#detailContent");
 content.innerHTML='<p class="muted">Loading title details…</p>';
 dialog.showModal();
 try{
  const kind=item.media_type==="tv"?"tv":"movie";
  const data=await request("/"+kind+"/"+encodeURIComponent(item.id));
  const title=titleName(data),backdrop=data.backdrop_path?"https://image.tmdb.org/t/p/w1280"+data.backdrop_path:"";
  const credits=data.credits||{};
  const cast=(credits.cast||[]).slice(0,8);
  const videos=(data.videos&&data.videos.results)||[];
  const trailer=videos.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.official)||videos.find(v=>v.site==="YouTube"&&v.type==="Trailer");
  const year=yearOf(data);
  const runtime=kind==="movie"?formatRuntime(data.runtime):(data.episode_run_time&&data.episode_run_time[0]?formatRuntime(data.episode_run_time[0])+" per episode":"");
  const release=data.release_date||data.first_air_date||"";
  const releaseDate=release?new Date(release+"T00:00:00Z"):null;
  const unreleased=kind==="movie"&&releaseDate&&!Number.isNaN(releaseDate.getTime())&&releaseDate.getTime()>Date.now();
  const releaseLabel=releaseDate&&!Number.isNaN(releaseDate.getTime())?releaseDate.toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}):"";
  const backdropStyle=backdrop?' style="background-image:linear-gradient(0deg,#151613 0%,rgba(15,16,14,.78) 35%,rgba(0,0,0,.08) 100%),url(\''+backdrop+'\')"':"";
  content.innerHTML=
   '<section class="detail-hero"'+backdropStyle+'><div class="detail-hero-copy"><p class="eyebrow">'+(kind==="tv"?"SERIES DETAILS":"MOVIE DETAILS")+'</p><h2>'+escapeHtml(title)+'</h2><div class="detail-facts"><span class="detail-rating">★ '+(data.vote_average?Number(data.vote_average).toFixed(1):"—")+'</span><span>'+escapeHtml(year)+'</span>'+(runtime?'<span>'+escapeHtml(runtime)+'</span>':"")+'</div></div></section>'+
   '<div class="detail-body"><p class="detail-overview">'+escapeHtml(data.overview||"No synopsis is available.")+'</p>'+
   (trailer?'<section class="detail-section"><div class="detail-section-heading"><h3>Trailer</h3><span>TRAILER · '+(trailer.official?"OFFICIAL":"VIDEO")+'</span></div><button class="trailer-card" type="button" data-trailer="'+escapeHtml(trailer.key)+'"><span class="trailer-play">▶</span><b>Watch trailer</b></button></section>':"")+
   (cast.length?'<section class="detail-section"><div class="detail-section-heading"><h3>Cast</h3><span>TAP A PERSON TO EXPLORE</span></div><div class="cast-strip">'+cast.map(person=>'<article class="cast-person"><img loading="lazy" src="'+(person.profile_path?"https://image.tmdb.org/t/p/w185"+person.profile_path:"")+'" alt="'+escapeHtml(person.name)+'" onerror="this.style.visibility=\'hidden\'"><b>'+escapeHtml(person.name)+'</b><small>'+escapeHtml(person.character||"")+'</small></article>').join("")+'</div></section>':"")+
   (kind==="tv"?(()=>{const seasons=(data.seasons||[]).filter(s=>s.season_number>0);const firstSeason=seasons[0]||{season_number:1,episode_count:1};const initialEpisodes=Math.max(1,firstSeason.episode_count||1);const genres=(data.genres||[]).map(g=>g.name).filter(Boolean);return '<section class="detail-section watch-player-section episode-watch-section"><div class="episode-action-row"><button class="episode-watch-button" id="watchSelectedEpisode" type="button">▶ <span>Watch Trailer</span></button><button class="episode-list-button" id="detailSave" type="button">'+(state.watchlist.some(x=>keyOf(x)===key)?"✓ In My List":"＋ Add to List")+'</button></div><div class="episode-select-row"><label><span class="sr-only">Season</span><select id="getAnimateSeason" data-title-id="'+escapeHtml(data.id)+'">'+seasons.map(s=>'<option value="'+s.season_number+'" data-episodes="'+(s.episode_count||1)+'">Season '+s.season_number+'</option>').join("")+'</select></label><label><span class="sr-only">Episode</span><select id="getAnimateEpisode">'+Array.from({length:initialEpisodes},(_,i)=>'<option value="'+(i+1)+'">Episode '+(i+1)+'</option>').join("")+'</select></label></div>'+(genres.length?'<p class="episode-genres">'+genres.map(escapeHtml).join(' · ')+'</p>':'')+'<div class="player-shell"><div class="player-topbar"><span class="now-playing-dot" aria-hidden="true"></span><b>NOW PLAYING</b><span class="now-playing-title">'+escapeHtml(title)+'</span><button class="landscape-button" type="button" data-landscape aria-label="Enter landscape fullscreen"><span class="landscape-icon" aria-hidden="true">▣</span><span>Landscape</span></button></div><div class="player-mount" id="playerMount"><iframe id="getAnimateFrame" data-src="'+(trailer?youtubeEmbed(trailer.key):"")+'" data-trailer-src="'+(trailer?youtubeEmbed(trailer.key):"")+'" title="Watch '+escapeHtml(title)+'" width="1280" height="720" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div><p class="player-caption">This plays the official trailer. Full-film availability depends on licensed streaming services.</p><section class="detail-section watch-options" id="watchOptions"><div class="detail-section-heading"><h3>Where to watch the full title</h3><span>NIGERIA · LICENSED SERVICES</span></div><p class="muted">Checking legal streaming availability…</p></section></section></div>';})(): '<section class="detail-section watch-player-section"><div class="detail-section-heading"><h3>Watch now</h3><span>OFFICIAL TRAILER</span></div><div class="episode-action-row"><button class="episode-watch-button" id="watchMovieNow" type="button">▶ <span>Watch Trailer</span></button><button class="episode-list-button" id="detailSave" type="button">'+(state.watchlist.some(x=>keyOf(x)===key)?"✓ In My List":"＋ Add to List")+'</button></div><div class="player-shell"><div class="player-topbar"><span class="now-playing-dot" aria-hidden="true"></span><b>NOW PLAYING</b><span class="now-playing-title">'+escapeHtml(title)+'</span><button class="landscape-button" type="button" data-landscape aria-label="Enter landscape fullscreen"><span class="landscape-icon" aria-hidden="true">▣</span><span>Landscape</span></button></div><div class="player-mount" id="playerMount"><iframe id="getAnimateFrame" data-src="'+(trailer?youtubeEmbed(trailer.key):"")+'" data-trailer-src="'+(trailer?youtubeEmbed(trailer.key):"")+'" title="Watch '+escapeHtml(title)+'" width="1280" height="720" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div><p class="player-caption">This plays the official trailer unless MovieZone has a licensed full-length video for this title.</p></section></div>');
  $("#detailSave").addEventListener("click",()=>toggleSaved(item));
  loadWatchOptions(kind,data.id);
  if(kind==="movie")loadMovieZoneStream(kind,data.id);
  const frame=$("#getAnimateFrame"),playerMount=$("#playerMount");
  if(kind==="tv"){
   const seasonSelect=$("#getAnimateSeason"),episodeSelect=$("#getAnimateEpisode");
   const refreshEpisodes=async()=>{
    const season=Number(seasonSelect?.value||1);
    const selectedEpisode=Number(episodeSelect?.value||1);
    const seasonInfo=(data.seasons||[]).find(s=>Number(s.season_number)===season);
    let count=Math.max(1,Number(seasonInfo?.episode_count||1));
    try{const seasonData=await request("/tv/"+encodeURIComponent(data.id)+"/season/"+season);if(Array.isArray(seasonData.episodes)&&seasonData.episodes.length)count=seasonData.episodes.length;}catch{}
    if(!episodeSelect)return;
    episodeSelect.innerHTML=Array.from({length:count},(_,i)=>'<option value="'+(i+1)+'">Episode '+(i+1)+'</option>').join("");
    episodeSelect.value=String(Math.min(selectedEpisode,count));
    frame.dataset.src="https://embed.getanimate.tech/embed/tv/"+encodeURIComponent(data.id)+"/"+season+"/"+episodeSelect.value;
   };
   seasonSelect?.addEventListener("change",refreshEpisodes);
   episodeSelect?.addEventListener("change",()=>{frame.dataset.src="https://embed.getanimate.tech/embed/tv/"+encodeURIComponent(data.id)+"/"+Number(seasonSelect?.value||1)+"/"+Number(episodeSelect.value||1);});
   $("#watchSelectedEpisode")?.addEventListener("click",()=>startGetAnimatePlayback(frame,playerMount));
  }else{
   $("#watchMovieNow")?.addEventListener("click",()=>startGetAnimatePlayback(frame,playerMount));
  }
  const rec=await request("/"+kind+"/"+encodeURIComponent(item.id)+"/recommendations").catch(()=>({results:[]}));
  const recItems=(rec.results||[]).slice(0,8).map(x=>normalise(x,kind));state.detailItems=recItems;
  if(recItems.length)content.insertAdjacentHTML("beforeend",'<section class="detail-recommendations"><div class="detail-section-heading"><h3>Recommended for you</h3></div><div class="movie-grid">'+recItems.map(card).join("")+'</div></section>');
 }catch(error){content.innerHTML='<h2>'+escapeHtml(titleName(item))+'</h2><p class="muted">'+escapeHtml(error.message)+'</p>';}
}
function toggleSaved(item){const key=keyOf(item);state.watchlist=state.watchlist.some(x=>keyOf(x)===key)?state.watchlist.filter(x=>keyOf(x)!==key):[item,...state.watchlist];saveStore();renderAll();if($("#detailSave"))$("#detailSave").textContent=state.watchlist.some(x=>keyOf(x)===key)?"✓ In My List":"＋ Add to List";}
document.addEventListener("click",event=>{const more=event.target.closest("[data-load-more]");if(more){loadMoreTitles(more.dataset.loadMore);return;}const featuredSave=event.target.closest("[data-featured-save]");if(featuredSave){const key=featuredSave.dataset.featuredSave;const item=allCatalogueItems().find(x=>keyOf(x)===key);if(item)toggleSaved(item);return;}const closeDetails=event.target.closest("[data-close-details]");if(closeDetails){$("#detailDialog").close();return;}const trailer=event.target.closest("[data-trailer]");if(trailer){const mount=document.createElement("div");mount.className="trailer-frame-wrap";const frame=document.createElement("iframe");frame.src=youtubeEmbed(trailer.dataset.trailer);frame.title="Official trailer";frame.allow="autoplay; encrypted-media; picture-in-picture";frame.allowFullscreen=true;mount.append(frame);trailer.replaceWith(mount);return;}const landscape=event.target.closest("[data-landscape]");if(landscape){const mount=$("#playerMount");if(mount){const isFullscreen=!!(document.fullscreenElement||document.webkitFullscreenElement);if(isFullscreen){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)Promise.resolve(exit.call(document)).catch(()=>{});}else{const enter=mount.requestFullscreen||mount.webkitRequestFullscreen;if(enter){Promise.resolve(enter.call(mount)).then(()=>{try{const lock=screen.orientation?.lock;if(lock)lock.call(screen.orientation,"landscape").catch(()=>{});}catch{}}).catch(()=>{mount.classList.add("landscape-fallback");});}else{mount.classList.toggle("landscape-fallback");}}}return;}const featuredWatch=event.target.closest("#featuredWatch");if(featuredWatch){const key=featuredWatch.dataset.featured;if(key)openDetails(key);return;}const featured=event.target.closest(".feature-thumb[data-featured]");if(featured){const key=featured.dataset.featured;state.featured=[...state.catalogue.trending,...state.catalogue.movies,...state.catalogue.shows].find(x=>keyOf(x)===key)||state.featured;renderFeatured();return;}const save=event.target.closest("[data-save]");if(save){const key=save.dataset.save;const item=allCatalogueItems().find(x=>keyOf(x)===key);if(item)toggleSaved(item);return;}const details=event.target.closest("[data-details]");if(details)openDetails(details.dataset.details);});
$("#searchInput").addEventListener("input",event=>{state.query=event.target.value.trim().toLowerCase();renderAll();clearTimeout(state.searchTimer);const query=event.target.value.trim();const row=$("#searchResultsRow");if(query.length<2){state.remoteResults=[];row.hidden=true;renderAll();return;}state.searchTimer=setTimeout(async()=>{try{const data=await request("/search?q="+encodeURIComponent(query)+"&page=1");state.remoteResults=(data.results||[]).filter(x=>x.media_type==="movie"||x.media_type==="tv");row.hidden=false;renderAll();}catch(error){state.remoteResults=[];row.hidden=false;$("#searchResultsGrid").innerHTML='<p class="muted">Search is unavailable until the TMDB API is configured.</p>';}},350);});
document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{document.querySelector(".filter.active")?.classList.remove("active");button.classList.add("active");state.filter=button.dataset.filter;renderAll();}));
$("#closeDialog").addEventListener("click",()=>$("#detailDialog").close());
$("#detailDialog").addEventListener("click",event=>{if(event.target===$("#detailDialog"))$("#detailDialog").close();});
renderSaved();loadCatalogue();loadComedyTitles();loadAnimeTitles();loadAotMovies();setupDiscovery();load2026Movies();
let featuredTimer=null;function startFeaturedRotation(){if(featuredTimer||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;featuredTimer=setInterval(()=>{if(document.hidden||$("#detailDialog").open||!document.hasFocus())return;const items=[...state.catalogue.trending,...state.catalogue.movies,...state.catalogue.shows].filter((item,index,all)=>item.backdrop_path&&all.findIndex(x=>keyOf(x)===keyOf(item))===index).slice(0,5);if(items.length<2)return;const index=items.findIndex(x=>keyOf(x)===keyOf(state.featured));state.featured=items[(index+1)%items.length];renderFeatured();},5000);}startFeaturedRotation();

// Keep the bottom navigation and desktop header in sync with the visible section.
(function setupSectionNavigation(){
 const bottomLinks=[...document.querySelectorAll(".mobile-nav a")];
 const headerLinks=[...document.querySelectorAll(".site-header nav a")];
 const links=[...bottomLinks,...headerLinks];
 const setActive=(id)=>{
   links.forEach(link=>{
     const active=link.getAttribute("href")==="#"+id;
     link.classList.toggle("selected",active);
     if(link.closest(".site-header nav"))link.classList.toggle("active",active);
     if(active)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");
   });
 };
 links.forEach(link=>link.addEventListener("click",()=>{
   const id=link.getAttribute("href")?.slice(1);
   if(id)setActive(id);
 }));
 const sections=["home","movies","shows","genreList","watchlist","music","history"].map(id=>document.getElementById(id)).filter(Boolean);
 if("IntersectionObserver" in window){
   const observer=new IntersectionObserver(entries=>{
     const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
     if(visible)setActive(visible.target.id);
   },{rootMargin:"-18% 0px -58% 0px",threshold:[0,.15,.35,.6]});
   sections.forEach(section=>observer.observe(section));
 }
})();


// Keep playback actions inside the MovieZone detail player.
// Never open a separate provider page or a blank tab from a Watch button.
document.addEventListener("click", event => {
  const button = event.target.closest("[data-play-title], [data-play-movie], #playSelectedEpisode");
  if (!button) return;
  const mount = document.querySelector("#playerMount");
  const frame = document.querySelector("#getAnimateFrame");
  if (!mount || !frame) return;
  const kind = button.dataset.playTitle || (button.id === "playSelectedEpisode" ? "tv" : "movie");
  const id = button.dataset.titleId || button.dataset.playMovie || button.dataset.playEpisode;
  if (id && /^[0-9]{1,12}$/.test(String(id))) {
    frame.dataset.src = kind === "tv"
      ? "https://embed.getanimate.tech/embed/tv/" + encodeURIComponent(id) + "/1/1"
      : "https://embed.getanimate.tech/embed/movie/" + encodeURIComponent(id);
  }
  startGetAnimatePlayback(frame, mount);
});

// Restore the player controls without claiming a stream is available.
document.addEventListener("click",event=>{const button=event.target.closest("[data-open-player]");if(button){const mount=document.querySelector("#playerMount");if(mount){mount.scrollIntoView({behavior:"smooth",block:"center"});const note=mount.querySelector(".player-placeholder p");if(note)note.textContent="A licensed video source is needed to start playback.";}return;}const landscape=event.target.closest("[data-landscape]");if(landscape){const target=document.querySelector("#playerMount");if(target&&target.requestFullscreen)target.requestFullscreen().catch(()=>{});}});


// GetAnimate TV season/episode selector. Movie and series playback stays on the provider's embed URLs.
document.addEventListener("change",async event=>{
  const seasonSelect=event.target.closest("#getAnimateSeason");
  if(!seasonSelect)return;
  const titleId=seasonSelect.dataset.titleId;
  const season=Number(seasonSelect.value);
  const episodeSelect=$("#getAnimateEpisode");
  const frame=$("#getAnimateFrame");
  if(!titleId||!episodeSelect||!frame)return;
  episodeSelect.innerHTML='<option value="1">Episode 1</option>';
  try{
    const seasonData=await request("/tv/"+encodeURIComponent(titleId)+"/season/"+season);
    const episodes=seasonData.episodes||[];
    episodeSelect.innerHTML=episodes.length?episodes.map(ep=>'<option value="'+ep.episode_number+'">Episode '+ep.episode_number+(ep.name?' · '+escapeHtml(ep.name):'')+'</option>').join(""):'<option value="1">Episode 1</option>';
  }catch{}
  const source="https://embed.getanimate.tech/embed/tv/"+encodeURIComponent(titleId)+"/"+season+"/"+Number(episodeSelect.value||1);
  frame.dataset.src=source;
  if(frame.dataset.started==="true")frame.src=source;
});
document.addEventListener("change",event=>{
  const episodeSelect=event.target.closest("#getAnimateEpisode");
  if(!episodeSelect)return;
  const season=Number($("#getAnimateSeason")?.value||1);
  const titleId=$("#getAnimateSeason")?.dataset.titleId;
  const frame=$("#getAnimateFrame");
  if(titleId&&frame){
    const source="https://embed.getanimate.tech/embed/tv/"+encodeURIComponent(titleId)+"/"+season+"/"+Number(episodeSelect.value||1);
    frame.dataset.src=source;
    if(frame.dataset.started==="true")frame.src=source;
  }
});

// Keep landscape mode in sync with the browser fullscreen state.
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement){try{screen.orientation?.unlock?.();}catch{}}const button=document.querySelector("[data-landscape]");if(button){const active=!!document.fullscreenElement;button.querySelector("span").textContent=active?"Exit fullscreen":"Landscape";button.setAttribute("aria-label",active?"Exit fullscreen":"Enter landscape fullscreen");}});

document.addEventListener("fullscreenchange",()=>{const button=$("[data-landscape]");if(button){const active=!!document.fullscreenElement;button.classList.toggle("is-active",active);button.setAttribute("aria-label",active?"Exit fullscreen":"Enter landscape fullscreen");const label=button.querySelector("span:last-child");if(label)label.textContent=active?"Exit fullscreen":"Landscape";}if(!document.fullscreenElement){try{screen.orientation?.unlock?.();}catch{}document.querySelectorAll(".player-mount.landscape-fallback").forEach(el=>el.classList.remove("landscape-fallback"));}});
document.addEventListener("webkitfullscreenchange",()=>{const active=!!document.webkitFullscreenElement;const button=$("[data-landscape]");if(button){button.classList.toggle("is-active",active);button.setAttribute("aria-label",active?"Exit fullscreen":"Enter landscape fullscreen");const label=button.querySelector("span:last-child");if(label)label.textContent=active?"Exit fullscreen":"Landscape";}if(!active){try{screen.orientation?.unlock?.();}catch{}}});
