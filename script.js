// Build playlist buttons + simple player with analyzer
const raw = window.PLAYLIST || [];
const $list = document.getElementById('playlist');
raw.forEach((item, i) => {
  const [src, title] = item;
  const btn = document.createElement('button');
  btn.className = 'track-btn';
  btn.textContent = `▶ ${title || 'Track ' + (i+1)}`;
  btn.dataset.src = src;
  btn.dataset.title = title || 'Track';
  btn.addEventListener('click', () => { load(i); play(); });
  $list.appendChild(btn);
});

let idx = 0;
const audio = new Audio();
audio.preload = "metadata";

const btnPrev = document.getElementById('btnPrev');
const btnPlay = document.getElementById('btnPlay');
const btnNext = document.getElementById('btnNext');
const seek = document.getElementById('seek');
const vol = document.getElementById('vol');
const nowTitle = document.getElementById('nowTitle');
const nowTime = document.getElementById('nowTime');
const canvas = document.getElementById('viz');
const ctx = canvas.getContext('2d');

let actx, analyser, srcNode, rafId;

function fmt(t){ if(!isFinite(t)) return '0:00'; const m=Math.floor(t/60); const s=Math.floor(t%60); return m+':' + (s<10?'0':'') + s; }

function load(i){
  if(raw.length===0) return;
  idx = (i + raw.length) % raw.length;
  const [src, title] = raw[idx];
  audio.src = src;
  nowTitle.textContent = title || 'Track';
  audio.load();
}

function play(){
  audio.play();
  btnPlay.textContent = '⏸️';
  if(!actx){
    actx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = actx.createAnalyser();
    analyser.fftSize = 128;
    srcNode = actx.createMediaElementSource(audio);
    srcNode.connect(analyser);
    analyser.connect(actx.destination);
  }
  startViz();
}
function pause(){ audio.pause(); btnPlay.textContent = '▶️'; stopViz(); }

function startViz(){
  const W=canvas.width, H=canvas.height;
  const data = new Uint8Array(analyser.frequencyBinCount);
  cancelAnimationFrame(rafId);
  (function draw(){
    analyser.getByteFrequencyData(data);
    ctx.clearRect(0,0,W,H);
    const bars = 22, step = Math.floor(data.length / bars), bw = W/bars - 2;
    for(let b=0;b<bars;b++){
      const v = data[b*step] / 255;
      const h = Math.max(2, v*H);
      const x = b*(W/bars);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#9eb7ff';
      ctx.fillRect(x, H-h, bw, h);
    }
    rafId = requestAnimationFrame(draw);
  })();
}
function stopViz(){ cancelAnimationFrame(rafId); }

btnPlay.addEventListener('click', ()=> audio.paused ? play() : pause());
btnNext.addEventListener('click', ()=> { load(idx+1); play(); });
btnPrev.addEventListener('click', ()=> { load(idx-1); play(); });

audio.addEventListener('timeupdate', ()=>{
  if(audio.duration){
    seek.value = (audio.currentTime / audio.duration) * 100;
    nowTime.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
  } else {
    seek.value = 0; nowTime.textContent = `0:00 / 0:00`;
  }
});
seek.addEventListener('input', ()=>{
  if(audio.duration) audio.currentTime = (seek.value/100)*audio.duration;
});
vol.addEventListener('input', ()=> audio.volume = vol.value );

audio.addEventListener('ended', ()=> { load(idx+1); play(); });

document.addEventListener('touchend', ()=>{
  if(actx && actx.state==='suspended') actx.resume();
}, {passive:true});

load(0);
