// ═══════════════════════════════════════
// iPad Birthday App — Script
// ═══════════════════════════════════════

// Audio
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playSound(name) {
  if (audioCtx.state === "suspended") audioCtx.resume();
  const t = audioCtx.currentTime;

  if (name === "select") {
    // Soft iOS-like tap: two gentle sine tones
    const o1 = audioCtx.createOscillator(), g1 = audioCtx.createGain();
    o1.type = "sine"; o1.frequency.setValueAtTime(1200, t);
    g1.gain.setValueAtTime(0.06, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o1.connect(g1); g1.connect(audioCtx.destination); o1.start(t); o1.stop(t + 0.08);
    const o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
    o2.type = "sine"; o2.frequency.setValueAtTime(1800, t + 0.03);
    g2.gain.setValueAtTime(0.04, t + 0.03); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o2.connect(g2); g2.connect(audioCtx.destination); o2.start(t + 0.03); o2.stop(t + 0.1);
    return;
  }
  if (name === "blip") {
    // Subtle click
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(800, t);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.06);
    return;
  }
  if (name === "shutter") {
    // Camera click sound
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(2000, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.05);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.08);
    return;
  }
  if (name === "win") {
    // Success chime
    const notes = [880, 1100, 1320];
    notes.forEach((freq, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(freq, t + i * 0.1);
      g.gain.setValueAtTime(0.05, t + i * 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.2);
      o.connect(g); g.connect(audioCtx.destination); o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.2);
    });
    return;
  }
  if (name === "coin") {
    // Hit feedback
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(1046, t); o.frequency.exponentialRampToValueAtTime(1568, t + 0.08);
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.12);
    return;
  }
  if (name === "start") {
    // Game over sound
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(400, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.3);
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.4);
    return;
  }
}

function playTone(freq, dur) {
  if (audioCtx.state === "suspended") audioCtx.resume();
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = "sine"; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  g.gain.setValueAtTime(0.04, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(); osc.stop(audioCtx.currentTime + dur);
}

// State
let currentState = "LOCK";
let stream = null, photos = [], currentFilterIndex = 0;
let musicInterval;
const contentDiv = document.getElementById("content");

// Clock
function updateClock() {
  const now = new Date();
  const t = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const d = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const el1 = document.getElementById("lock-time");
  const el2 = document.getElementById("lock-date");
  const el3 = document.getElementById("status-time");
  if (el1) el1.textContent = t;
  if (el2) el2.textContent = d;
  if (el3) el3.textContent = t;
}
updateClock(); setInterval(updateClock, 10000);

// Lock Screen tap
document.getElementById("lock-screen").addEventListener("click", () => {
  if (audioCtx.state === "suspended") audioCtx.resume();
  playSound("select");
  showUnboxingAnimation();
});

let unboxTaps = 0;
function showUnboxingAnimation() {
  currentState = "UNBOXING";
  unboxTaps = 0;
  
  const giftSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" width="80" height="80"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>`;
  
  contentDiv.innerHTML = `
    <div class="boot-screen" style="flex-direction: column; gap: 20px;">
      <div id="gift" class="gift-box" style="margin-top: 40px;">${giftSvg}</div>
      <div id="unbox-hint" style="color: rgba(255,255,255,0.5); font-size: 14px; margin-top:20px;">Tap to open...</div>
    </div>
  `;

  const giftEl = document.getElementById("gift");
  const hintEl = document.getElementById("unbox-hint");
  
  let unboxingFinished = false;
  giftEl.onclick = () => {
    if (unboxingFinished) return;
    playSound("blip");
    unboxTaps++;
    
    // Shake effect
    giftEl.classList.remove("shake");
    void giftEl.offsetWidth; // trigger reflow
    giftEl.classList.add("shake");
    
    if (unboxTaps === 1) hintEl.innerText = "Keep tapping!";
    if (unboxTaps === 3) hintEl.innerText = "Almost there...";
    
    if (unboxTaps >= 5) {
      unboxingFinished = true;
      playSound("win");
      giftEl.style.transform = "scale(2) rotate(10deg)";
      giftEl.style.filter = "drop-shadow(0 0 40px rgba(255,255,255,0.8))";
      giftEl.style.opacity = "0";
      giftEl.style.transition = "all 0.6s cubic-bezier(0.25, 1, 0.5, 1)";
      hintEl.style.opacity = "0";
      
      const flash = document.createElement("div");
      flash.className = "white-flash";
      document.body.appendChild(flash);
      setTimeout(() => flash.remove(), 1000);

      triggerConfetti();
      setTimeout(() => showCake(true), 1600);
    }
  };
}

function triggerConfetti() {
  const colors = ["#ff375f", "#0a84ff", "#30d158", "#bf5af2", "#ff9f0a", "#ffd60a", "#ff9500"];
  const shapes = ["50%", "0%"]; // circle or square
  
  for (let i = 0; i < 80; i++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = "50%";
    c.style.top = "50%";
    c.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    c.style.borderRadius = shapes[Math.floor(Math.random() * shapes.length)];
    
    // Random direction and rotation
    const angle = Math.random() * Math.PI * 2;
    const velocity = 150 + Math.random() * 300;
    const tx = Math.cos(angle) * velocity;
    const ty = Math.sin(angle) * velocity - 100; // slight upward bias
    const rot = Math.random() * 1080 - 540;
    
    c.style.setProperty('--tx', tx + 'px');
    c.style.setProperty('--ty', ty + 'px');
    c.style.setProperty('--rot', rot + 'deg');
    
    const duration = 1 + Math.random() * 1.5;
    c.style.animation = `confettiBurst ${duration}s cubic-bezier(0.25, 1, 0.5, 1) forwards`;
    contentDiv.appendChild(c);
  }
}

// ═══════════════════════════════════
// HOME SCREEN
// ═══════════════════════════════════
function showHome() {
  currentState = "HOME";
  stopMusic();
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }

  contentDiv.innerHTML = `
    <div class="home-screen">
      <div class="app-grid">
        <div class="app-icon-wrapper" id="app-game">
          <div class="app-icon game"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>
          <span class="app-label">Game</span>
        </div>
        <div class="app-icon-wrapper" id="app-message">
          <div class="app-icon message"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></div>
          <span class="app-label">Message</span>
        </div>
        <div class="app-icon-wrapper" id="app-camera">
          <div class="app-icon camera"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></div>
          <span class="app-label">Camera</span>
        </div>
        <div class="app-icon-wrapper" id="app-cake">
          <div class="app-icon cake"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
          <span class="app-label">Cake</span>
        </div>
      </div>
      <div class="dock"><div class="dock-label">Made by Dhafa</div></div>
    </div>`;

  document.getElementById("app-game").onclick = () => { playSound("select"); startGame(); };
  document.getElementById("app-message").onclick = () => { playSound("select"); showMessage(); };
  document.getElementById("app-camera").onclick = () => { playSound("select"); startCamera(); };
  document.getElementById("app-cake").onclick = () => { playSound("select"); showCake(); };
}

// Back button HTML helper
function backBtnHtml(title) {
  return `<div class="app-header">
    <button class="back-btn" id="back-btn">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
      Home
    </button>
    <div class="app-title">${title}</div>
  </div>`;
}

let micStream = null;
let blowCheckInterval;

function stopMic() {
  if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
  clearInterval(blowCheckInterval);
}

function bindBack() {
  const b = document.getElementById("back-btn");
  if (b) b.onclick = () => { playSound("blip"); stopMic(); showHome(); };
}

// ═══════════════════════════════════
// MESSAGE
// ═══════════════════════════════════
function showMessage(isIntro = false) {
  currentState = isIntro ? "MESSAGE_INTRO" : "MESSAGE";
  playBirthdaySong();
  contentDiv.innerHTML = `
    <div class="app-screen message-screen">
      ${isIntro ? '' : backBtnHtml("Message")}
      <div class="app-body">
        <div class="message-card slide-up">
          <p>Happy birthday, to you who means the world.</p>
          <p>In every storm, you were my shelter. In every silence, you were the words I needed.</p>
          <p>May this year return to you all the light you have given me.</p>
          <p class="signature">With gratitude, always.</p>
          ${isIntro ? '<div style="text-align:center; margin-top:20px;"><button class="game-btn primary" id="continue-btn" style="padding:10px 24px; font-size:14px;">Continue to Home</button></div>' : ''}
        </div>
      </div>
    </div>`;
  if (!isIntro) {
    bindBack();
  } else {
    const btn = document.getElementById("continue-btn");
    btn.onclick = () => { 
      btn.onclick = null; // prevent double tap
      playSound("select"); 
      showHome(); 
    };
  }
}

// ═══════════════════════════════════
// SPACE SHOOTER GAME
// ═══════════════════════════════════
let score=0, gameOver=false, gameInterval;
let ship={x:0,y:0,w:16,h:12}, bullets=[], enemies=[], particles=[], stars=[];
let enemyTimer=0, enemySpeed=0.8, difficultyTimer=0;
let gameCanvas, gameCtx, gameW, gameH, keysHeld={};
const SHIP_SPEED=3;
const GB={bg:"#0f380f",dark:"#306230",mid:"#8bac0f",light:"#9bbc0f"};

function startGame() {
  currentState = "GAME";
  score=0; gameOver=false; bullets=[]; enemies=[]; particles=[]; stars=[];
  enemyTimer=0; enemySpeed=0.8; difficultyTimer=0; keysHeld={};

  contentDiv.innerHTML = `
    <div class="app-screen game-screen">
      ${backBtnHtml("Space Shooter")}
      <div class="app-body"><canvas id="game-canvas"></canvas></div>
      <div class="game-controls">
        <button class="game-btn" id="g-left">◀</button>
        <button class="game-btn" id="g-up">▲</button>
        <button class="game-btn" id="g-down">▼</button>
        <button class="game-btn" id="g-right">▶</button>
        <button class="game-btn primary" id="g-fire">FIRE</button>
      </div>
    </div>`;

  document.getElementById("back-btn").onclick = () => { clearInterval(gameInterval); playSound("blip"); showHome(); };

  gameCanvas = document.getElementById("game-canvas");
  gameCanvas.width = 160; gameCanvas.height = 144;
  gameCtx = gameCanvas.getContext("2d");
  gameW = 160; gameH = 144;
  ship.x = gameW/2 - ship.w/2; ship.y = gameH - 20;

  for (let i=0;i<30;i++) stars.push({x:Math.random()*gameW,y:Math.random()*gameH,speed:0.2+Math.random()*0.5,size:Math.random()>0.7?2:1});

  // Touch controls
  const hold = (id, key) => {
    const el = document.getElementById(id);
    const start = () => { keysHeld[key]=true; };
    const end = () => { keysHeld[key]=false; };
    el.addEventListener("mousedown", start); el.addEventListener("mouseup", end); el.addEventListener("mouseleave", end);
    el.addEventListener("touchstart", e=>{e.preventDefault();start();}); el.addEventListener("touchend", e=>{e.preventDefault();end();});
  };
  hold("g-left","ArrowLeft"); hold("g-right","ArrowRight");
  hold("g-up","ArrowUp"); hold("g-down","ArrowDown");

  const fireEl = document.getElementById("g-fire");
  const fireHandler = (e) => { if(e)e.preventDefault(); if(!gameOver) shootBullet(); };
  fireEl.addEventListener("mousedown", fireHandler);
  fireEl.addEventListener("touchstart", fireHandler);

  if (gameInterval) clearInterval(gameInterval);
  gameInterval = setInterval(gameLoop, 1000/30);
}

function gameLoop() {
  if (currentState!=="GAME") { clearInterval(gameInterval); return; }
  if (gameOver) return;
  updateGame(); drawGame();
}

function updateGame() {
  if (keysHeld["ArrowLeft"]) ship.x=Math.max(0,ship.x-SHIP_SPEED);
  if (keysHeld["ArrowRight"]) ship.x=Math.min(gameW-ship.w,ship.x+SHIP_SPEED);
  if (keysHeld["ArrowUp"]) ship.y=Math.max(10,ship.y-SHIP_SPEED);
  if (keysHeld["ArrowDown"]) ship.y=Math.min(gameH-ship.h,ship.y+SHIP_SPEED);

  stars.forEach(s=>{s.y+=s.speed;if(s.y>gameH){s.y=0;s.x=Math.random()*gameW;}});
  for(let i=bullets.length-1;i>=0;i--){bullets[i].y-=5;if(bullets[i].y<-4)bullets.splice(i,1);}

  enemyTimer++;
  if(enemyTimer>=Math.max(15,45-Math.floor(difficultyTimer/300))){
    enemyTimer=0;
    const big=Math.random()>0.7;
    enemies.push({x:Math.random()*(gameW-(big?14:10)),y:-12,w:big?14:10,h:big?10:8,type:big?"big":"small",hp:big?2:1,af:0,md:Math.random()>0.5?1:-1});
  }

  enemies.forEach(e=>{e.y+=enemySpeed;e.x+=e.md*0.3;e.af++;if(e.x<=0||e.x>=gameW-e.w)e.md*=-1;});
  difficultyTimer++;
  if(difficultyTimer%600===0) enemySpeed=Math.min(2.5,enemySpeed+0.2);

  for(let i=bullets.length-1;i>=0;i--){
    for(let j=enemies.length-1;j>=0;j--){
      const b=bullets[i],e=enemies[j];
      if(!b||!e)continue;
      if(b.x>e.x&&b.x<e.x+e.w&&b.y>e.y&&b.y<e.y+e.h){
        e.hp--;bullets.splice(i,1);
        if(e.hp<=0){
          for(let p=0;p<6;p++)particles.push({x:e.x+e.w/2,y:e.y+e.h/2,vx:(Math.random()-0.5)*3,vy:(Math.random()-0.5)*3,life:12});
          score+=e.type==="big"?30:10;playSound("coin");enemies.splice(j,1);
        }else{playSound("blip");}break;
      }
    }
  }

  for(let j=enemies.length-1;j>=0;j--){
    const e=enemies[j];
    if(ship.x<e.x+e.w&&ship.x+ship.w>e.x&&ship.y<e.y+e.h&&ship.y+ship.h>e.y){triggerGameOver();return;}
    if(e.y>gameH+10)enemies.splice(j,1);
  }

  for(let i=particles.length-1;i>=0;i--){particles[i].x+=particles[i].vx;particles[i].y+=particles[i].vy;particles[i].life--;if(particles[i].life<=0)particles.splice(i,1);}
}

function drawGame() {
  const c=gameCtx;
  c.fillStyle=GB.bg;c.fillRect(0,0,gameW,gameH);
  stars.forEach(s=>{c.fillStyle=s.size>1?GB.mid:GB.dark;c.fillRect(Math.floor(s.x),Math.floor(s.y),s.size,s.size);});

  c.fillStyle=GB.light;const sx=Math.floor(ship.x),sy=Math.floor(ship.y);
  c.fillRect(sx+6,sy,4,2);c.fillRect(sx+4,sy+2,8,2);c.fillRect(sx+2,sy+4,12,4);
  c.fillRect(sx,sy+8,4,4);c.fillRect(sx+12,sy+8,4,4);c.fillRect(sx+4,sy+8,8,2);
  c.fillStyle=difficultyTimer%4<2?GB.mid:GB.dark;c.fillRect(sx+6,sy+10,4,2);

  c.fillStyle=GB.light;
  bullets.forEach(b=>{c.fillRect(Math.floor(b.x),Math.floor(b.y),2,4);});

  enemies.forEach(e=>{
    const ex=Math.floor(e.x),ey=Math.floor(e.y);
    c.fillStyle=e.hp>1?GB.light:GB.mid;
    if(e.type==="big"){
      c.fillRect(ex+2,ey,10,2);c.fillRect(ex,ey+2,14,2);c.fillRect(ex+2,ey+4,2,2);c.fillRect(ex+10,ey+4,2,2);
      c.fillRect(ex,ey+6,4,2);c.fillRect(ex+10,ey+6,4,2);
      if(e.af%20<10){c.fillRect(ex,ey+8,2,2);c.fillRect(ex+12,ey+8,2,2);}
      else{c.fillRect(ex+2,ey+8,2,2);c.fillRect(ex+10,ey+8,2,2);}
    }else{
      c.fillRect(ex+2,ey,6,2);c.fillRect(ex,ey+2,10,2);c.fillRect(ex+2,ey+4,6,2);
      c.fillStyle=GB.bg;c.fillRect(ex+2,ey+2,2,2);c.fillRect(ex+6,ey+2,2,2);
      c.fillStyle=e.hp>1?GB.light:GB.mid;
      if(e.af%16<8){c.fillRect(ex,ey+6,2,2);c.fillRect(ex+8,ey+6,2,2);}
      else{c.fillRect(ex+2,ey+6,2,2);c.fillRect(ex+6,ey+6,2,2);}
    }
  });

  particles.forEach(p=>{c.fillStyle=p.life>6?GB.light:GB.mid;c.fillRect(Math.floor(p.x),Math.floor(p.y),2,2);});
  c.fillStyle=GB.light;c.font='8px "Press Start 2P",monospace';c.fillText("SC:"+score,4,10);
}

function shootBullet(){bullets.push({x:ship.x+ship.w/2-1,y:ship.y-4});playSound("blip");}

function triggerGameOver(){
  gameOver=true;clearInterval(gameInterval);playSound("start");
  const body=document.querySelector(".game-screen .app-body");
  if(!body)return;
  const ov=document.createElement("div");
  ov.className="game-over-overlay";
  ov.innerHTML=`<h2>GAME OVER</h2><div class="score-display">Score: ${score}</div><button class="retry-btn" id="retry-btn">Play Again</button>`;
  body.appendChild(ov);
  document.getElementById("retry-btn").onclick=()=>{startGame();};
}

// Keyboard for game
document.addEventListener("keydown",e=>{
  if(currentState!=="GAME")return;
  let k=e.key;
  if(k==="w")k="ArrowUp";if(k==="s")k="ArrowDown";if(k==="a")k="ArrowLeft";if(k==="d")k="ArrowRight";
  keysHeld[k]=true;
  if(k===" "||k==="Enter")shootBullet();
});
document.addEventListener("keyup",e=>{
  let k=e.key;
  if(k==="w")k="ArrowUp";if(k==="s")k="ArrowDown";if(k==="a")k="ArrowLeft";if(k==="d")k="ArrowRight";
  keysHeld[k]=false;
});

// ═══════════════════════════════════
// CAMERA / PHOTO BOOTH
// ═══════════════════════════════════
const filters=["filter-normal","filter-chrome","filter-bw","filter-sepia","filter-cool"];
const filterNames=["Normal","Chrome","B&W","Sepia","Cool"];

async function startCamera() {
  currentState = "CAMERA";
  currentFilterIndex = 0;
  contentDiv.innerHTML = `
    <div class="app-screen camera-screen">
      ${backBtnHtml("Camera")}
      <div class="app-body">
        <video id="camera-feed" autoplay playsinline class="${filters[currentFilterIndex]}"></video>
        <canvas id="photo-canvas"></canvas>
        <div class="filter-label" id="filter-label">${filterNames[currentFilterIndex]}</div>
        <div class="camera-toast" id="camera-toast">Saved</div>
        <div class="camera-toolbar">
          <button class="cam-side-btn" id="cam-filter"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20M2 12h20"/></svg></button>
          <button class="shutter-btn" id="cam-shutter"></button>
          <button class="cam-side-btn" id="cam-gallery"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></button>
        </div>
      </div>
    </div>`;

  document.getElementById("back-btn").onclick = () => { stopCamera(); };
  document.getElementById("cam-shutter").onclick = () => { takePhoto(); };
  document.getElementById("cam-filter").onclick = () => { nextFilter(); };
  document.getElementById("cam-gallery").onclick = () => { showGallery(); };

  try {
    if (!stream) stream = await navigator.mediaDevices.getUserMedia({video: { facingMode: "user" }, audio:false});
    const v = document.getElementById("camera-feed");
    if (v) v.srcObject = stream;
  } catch(e) {
    console.error("Camera error",e);
    contentDiv.querySelector(".app-body").innerHTML = `<div class="gallery-empty"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg><p>Camera not available</p></div>`;
  }
}

function stopCamera() {
  if (stream) { stream.getTracks().forEach(t=>t.stop()); stream=null; }
  playSound("blip"); showHome();
}

function nextFilter() {
  currentFilterIndex = (currentFilterIndex+1) % filters.length;
  const v=document.getElementById("camera-feed"), l=document.getElementById("filter-label");
  if(v) v.className=filters[currentFilterIndex];
  if(l) l.textContent=filterNames[currentFilterIndex];
  playSound("blip");
}

function takePhoto() {
  const v=document.getElementById("camera-feed"), c=document.getElementById("photo-canvas");
  if(!v||!c)return;
  c.width=v.videoWidth;c.height=v.videoHeight;
  const ctx=c.getContext("2d");
  ctx.filter=getComputedStyle(v).filter;
  
  // Flip context horizontally to un-mirror the saved photo
  ctx.save();
  ctx.translate(c.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(v,0,0,c.width,c.height);
  ctx.restore();
  
  photos.push(c.toDataURL("image/png"));
  playSound("shutter");

  const gb=document.getElementById("cam-gallery");
  if(gb)gb.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  const toast=document.getElementById("camera-toast");
  if(toast){toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),1200);}

}

// ═══════════════════════════════════
// GALLERY
// ═══════════════════════════════════
function showGallery() {
  currentState = "GALLERY";
  if(photos.length===0){
    contentDiv.innerHTML=`
      <div class="app-screen gallery-screen">
        ${backBtnHtml("Photos")}
        <div class="app-body"><div class="gallery-empty"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg><p>No photos yet</p></div></div>
      </div>`;
    bindBack(); return;
  }

  const grid = photos.map((src,i) => `<div class="gallery-thumb" data-idx="${i}"><img src="${src}"></div>`).join("");
  contentDiv.innerHTML=`
    <div class="app-screen gallery-screen">
      ${backBtnHtml("Photos")}
      <div class="app-body">
        <div class="gallery-grid">${grid}</div>
      </div>
    </div>`;
  bindBack();

  document.querySelectorAll(".gallery-thumb").forEach(el => {
    el.onclick = () => viewPhoto(parseInt(el.dataset.idx));
  });
}

function viewPhoto(idx) {
  currentState = "PHOTO_VIEW";
  const src = photos[idx];
  contentDiv.innerHTML=`
    <div class="app-screen">
      ${backBtnHtml("Photos")}
      <div class="app-body">
        <div class="photo-viewer">
          <img src="${src}" id="current-photo">
          <div class="photo-actions">
            <button class="photo-action-btn download" id="dl-btn">Download</button>
            <button class="photo-action-btn" id="collage-btn">Collage</button>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById("back-btn").onclick=()=>{playSound("blip");showGallery();};
  document.getElementById("dl-btn").onclick=()=>{
    const a=document.createElement("a");a.href=src;a.download=`bday-photo-${Date.now()}.png`;
    document.body.appendChild(a);a.click();document.body.removeChild(a);playSound("win");
  };
  document.getElementById("collage-btn").onclick=()=>showCollageMenu();
}

function showCollageMenu(){
  currentState="COLLAGE";
  contentDiv.innerHTML=`
    <div class="app-screen">
      ${backBtnHtml("Photos")}
      <div class="app-body">
        <div class="collage-menu">
          <h3>Choose Layout</h3>
          <button class="collage-option" id="col-grid">Grid (4:3)</button>
          <button class="collage-option" id="col-strip">Photo Strip</button>
        </div>
      </div>
    </div>`;
  document.getElementById("back-btn").onclick=()=>{playSound("blip");showGallery();};
  document.getElementById("col-grid").onclick=()=>{downloadCollage("GRID");showGallery();};
  document.getElementById("col-strip").onclick=()=>{downloadCollage("STRIP");showGallery();};
}

function downloadCollage(type) {
  if(photos.length===0)return;
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d"),count=photos.length;
  const tmp=new Image();tmp.src=photos[0];
  tmp.onload=()=>{
    const iW=tmp.naturalWidth,iH=tmp.naturalHeight;
    let cols,rows,cW=400,cH=cW*(iH/iW);
    if(type==="GRID"){cols=Math.ceil(Math.sqrt(count));rows=Math.ceil(count/cols);canvas.width=cols*cW;canvas.height=rows*cH+80;}
    else{cols=1;rows=count;canvas.width=cW+40;canvas.height=rows*cH+rows*20+100;}
    ctx.fillStyle="#111";ctx.fillRect(0,0,canvas.width,canvas.height);
    let loaded=0;
    photos.forEach((src,i)=>{
      const img=new Image();
      img.onload=()=>{
        let x,y;
        if(type==="GRID"){x=(i%cols)*cW;y=Math.floor(i/cols)*cH;}
        else{x=20;y=20+i*(cH+20);}
        ctx.drawImage(img,x,y,cW,cH);ctx.strokeStyle="#fff";ctx.lineWidth=5;ctx.strokeRect(x,y,cW,cH);
        loaded++;
        if(loaded===count){
          ctx.fillStyle="#fff";ctx.font='24px Inter,sans-serif';ctx.textAlign="center";
          ctx.fillText(type==="GRID"?"HAPPY BIRTHDAY!":"BDAY "+new Date().toLocaleDateString(),canvas.width/2,canvas.height-25);
          const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download=`collage-${type}-${Date.now()}.png`;
          document.body.appendChild(a);a.click();document.body.removeChild(a);playSound("win");
        }
      };img.src=src;
    });
  };
}

// ═══════════════════════════════════
// BIRTHDAY SONG
// ═══════════════════════════════════
const NOTES={C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46,G5:783.99};
const song=[
  {n:"G4",d:0.3},{n:"G4",d:0.1},{n:"A4",d:0.4},{n:"G4",d:0.4},{n:"C5",d:0.4},{n:"B4",d:0.8},
  {n:"G4",d:0.3},{n:"G4",d:0.1},{n:"A4",d:0.4},{n:"G4",d:0.4},{n:"D5",d:0.4},{n:"C5",d:0.8},
  {n:"G4",d:0.3},{n:"G4",d:0.1},{n:"G5",d:0.4},{n:"E5",d:0.4},{n:"C5",d:0.4},{n:"B4",d:0.4},{n:"A4",d:0.4},
  {n:"F5",d:0.3},{n:"F5",d:0.1},{n:"E5",d:0.4},{n:"C5",d:0.4},{n:"D5",d:0.4},{n:"C5",d:0.8},
];

function playBirthdaySong() {
  let idx=0; stopMusic();
  function next() {
    if(currentState!=="MESSAGE" && currentState!=="CAKE" && currentState!=="MESSAGE_INTRO" && currentState!=="CAKE_INTRO"){stopMusic();return;}
    const{n,d}=song[idx]; if(NOTES[n])playTone(NOTES[n],d);
    const last=idx===song.length-1; idx=(idx+1)%song.length;
    musicInterval=setTimeout(next,d*1000+(last?2000:100));
  }
  next();
}
function stopMusic(){clearTimeout(musicInterval);}

// ═══════════════════════════════════
// VIRTUAL CAKE
// ═══════════════════════════════════
async function showCake(isIntro = false) {
  currentState = isIntro ? "CAKE_INTRO" : "CAKE";
  
  const cakeSvg = `<svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <path d="M4 15v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4"/>
    <line x1="12" y1="7" x2="12" y2="7.01" stroke-width="4"/>
  </svg>`;
  
  contentDiv.innerHTML = `
    <div class="app-screen cake-screen">
      ${currentState === "CAKE_INTRO" ? '' : backBtnHtml("Cake")}
      <div class="app-body">
        <div style="position:relative;">
          <div id="flame" class="candle-flame" style="position:absolute; top:-25px; left:50%; transform:translateX(-50%); width:12px; height:20px; background:var(--warning); border-radius:50% 50% 20% 20%; box-shadow:0 0 15px var(--warning);"></div>
          ${cakeSvg}
        </div>
        <div id="blow-hint" style="margin-top:20px; color:rgba(255,255,255,0.6); font-size:13px;">Blow into microphone or tap the flame</div>
        <div id="cake-msg" class="cake-msg">Make a wish! ✨</div>
      </div>
    </div>
  `;
  if (currentState !== "CAKE_INTRO") bindBack();

  const flame = document.getElementById("flame");
  flame.onclick = extinguishCandle;

  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const source = ac.createMediaStreamSource(micStream);
    const analyser = ac.createAnalyser();
    source.connect(analyser);
    analyser.fftSize = 256;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    
    blowCheckInterval = setInterval(() => {
      if (currentState !== "CAKE" && currentState !== "CAKE_INTRO") { stopMic(); return; }
      analyser.getByteFrequencyData(dataArray);
      // Average low frequencies for blowing noise
      let sum = 0;
      for (let i = 0; i < 20; i++) sum += dataArray[i];
      const avg = sum / 20;
      
      if (avg > 180) {
        extinguishCandle();
      }
    }, 100);
  } catch (err) {
    console.log("Mic access denied, using tap fallback");
  }
}

function extinguishCandle() {
  if (currentState !== "CAKE" && currentState !== "CAKE_INTRO") return;
  const oldState = currentState;
  currentState = "EXTINGUISHED"; // Prevent double triggering
  
  stopMic();
  const flame = document.getElementById("flame");
  const msg = document.getElementById("cake-msg");
  const hint = document.getElementById("blow-hint");
  
  if (flame) flame.style.display = "none";
  if (hint) hint.style.opacity = "0";
  
  playSound("win");
  triggerConfetti();
  
  if (msg) {
    msg.innerText = "Happy Birthday! 🎉";
    msg.classList.add("show");
  }
  
  if (oldState === "CAKE_INTRO") {
    setTimeout(() => { showMessage(true); }, 2500);
  } else {
    setTimeout(() => { playBirthdaySong(); }, 1000);
  }
}
