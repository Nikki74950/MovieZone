(()=>{"use strict";
const $=s=>document.querySelector(s);
let audio=null,tracks=JSON.parse(localStorage.getItem("mzMusicTracks")||"[]"),current=-1,ctx=null,oscillators=[],gain=null;
const title=$("#musicTrackTitle"),status=$("#musicTrackStatus"),list=$("#musicTrackList");
function render(){list.innerHTML=tracks.map((t,i)=>'<div class="music-track"><span>'+String(t.name).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+'</span><button type="button" data-track="'+i+'">▶ Play</button></div>').join("");}
function stopAmbient(){oscillators.forEach(o=>{try{o.stop()}catch(e){}});oscillators=[];if(gain&&ctx)gain.gain.setTargetAtTime(0,ctx.currentTime,.15);$("#ambientToggle").textContent="▶ Play background music";$("#ambientToggle").setAttribute("aria-pressed","false");}
function stopTrack(){if(audio){audio.pause();audio=null;}}
async function startAmbient(){
 stopTrack();stopAmbient();
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){status.textContent="Background audio is not supported in this browser.";return;}
 try{
  ctx=ctx||new AC();await ctx.resume();
  gain=ctx.createGain();gain.gain.value=Number($("#musicVolume").value)*.35;gain.connect(ctx.destination);
  [174.61,220,261.63].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.value=f;o.detune.value=i*3;g.gain.value=.22/(i+1);o.connect(g);g.connect(gain);o.start();oscillators.push(o);});
  title.textContent="MovieZone ambient";status.textContent="Ambient music is playing";
  $("#ambientToggle").textContent="Ⅱ Stop background music";$("#ambientToggle").setAttribute("aria-pressed","true");
 }catch(error){status.textContent="Tap Play again to allow audio playback.";}
}
function play(i){stopAmbient();stopTrack();current=i;audio=new Audio(tracks[i].url);audio.volume=Number($("#musicVolume").value);audio.addEventListener("error",()=>status.textContent="Could not play this link. Use a direct MP3, M4A, OGG or WAV URL.");audio.addEventListener("playing",()=>{title.textContent=tracks[i].name;status.textContent="Now playing";});audio.play().catch(()=>status.textContent="Playback was blocked or the audio link is unavailable.");}
$("#musicAddForm").addEventListener("submit",e=>{e.preventDefault();const url=$("#musicUrl").value.trim(),name=$("#musicName").value.trim()||"Untitled track";if(!/^https:\/\//i.test(url))return;tracks.push({url,name});localStorage.setItem("mzMusicTracks",JSON.stringify(tracks));e.target.reset();render();status.textContent="Track added to this device.";});
list.addEventListener("click",e=>{const b=e.target.closest("[data-track]");if(b)play(Number(b.dataset.track));});
$("#musicPlay").addEventListener("click",()=>{if(current>=0&&audio){audio.play().catch(()=>status.textContent="Tap Play again to allow audio playback.");}else if(tracks.length)play(0);else startAmbient();});
$("#musicPause").addEventListener("click",()=>{if(audio)audio.pause();if(oscillators.length)stopAmbient();status.textContent="Paused";});
$("#ambientToggle").addEventListener("click",()=>oscillators.length?stopAmbient():startAmbient());
$("#musicVolume").addEventListener("input",e=>{if(audio)audio.volume=Number(e.target.value);if(gain&&ctx)gain.gain.setTargetAtTime(Number(e.target.value)*.35,ctx.currentTime,.1);});
render();
})();