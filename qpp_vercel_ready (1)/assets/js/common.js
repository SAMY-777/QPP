// Theme toggle
(function(){
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  if(saved === "light") root.classList.add("light");
  document.getElementById("themeToggle")?.addEventListener("click", ()=>{
    root.classList.toggle("light");
    localStorage.setItem("theme", root.classList.contains("light")?"light":"dark");
  });

  // Social links
  const fb = localStorage.getItem("social_fb") || "https://facebook.com/";
  const ig = localStorage.getItem("social_ig") || "https://instagram.com/";
  const yt = localStorage.getItem("social_yt") || "https://youtube.com/";
  const fbEl = document.getElementById("fbLink"); if (fbEl) fbEl.href = fb;
  const igEl = document.getElementById("igLink"); if (igEl) igEl.href = ig;
  const ytEl = document.getElementById("ytLink"); if (ytEl) ytEl.href = yt;
})();

// Country code helper
window.fillCountryCodes = function(selectId){
  const list = [
    {code:"+91", name:"India"},
    {code:"+1", name:"United States"},
    {code:"+44", name:"United Kingdom"},
    {code:"+61", name:"Australia"},
    {code:"+81", name:"Japan"},
    {code:"+49", name:"Germany"},
  ];
  const sel = document.getElementById(selectId);
  if(!sel) return;
  list.forEach(it=>{
    const opt = document.createElement("option");
    opt.value = it.code; opt.textContent = it.code + " ("+it.name+")";
    sel.appendChild(opt);
  });
};


// ----- Directory helpers -----
// directory = { promoter: {<id>:{email,password,name}}, affiliate: {<id>:{...}} }
window.loadDirectory = function(){ try{ return JSON.parse(localStorage.getItem("user_directory")) || {promoter:{}, affiliate:{}} }catch(e){ return {promoter:{}, affiliate:{}} };
};
window.saveDirectory = function(dir){ localStorage.setItem("user_directory", JSON.stringify(dir)); publish("data_changed", {key:"user_directory"}); };

// Enhanced appLogin with directory validation

window.appLogin = function(email, pass, role){
  if(!email || !pass){ alert("Enter email & password"); return; }
  if(role === "admin"){ localStorage.setItem("user", JSON.stringify({ email, role, userId:"ADMIN" })); location.href="admin.html"; return; }
  const dir = window.loadDirectory();
  const pool = role==="promoter" ? dir.promoter : role==="affiliate" ? dir.affiliate : null;
  if(!pool){ alert("Select role: promoter or affiliator"); return; }
  const e = (email||"").trim().toLowerCase();
  let matchedId = null;
  Object.entries(pool).forEach(([id, rec])=>{
    if((rec.email||"").toLowerCase() === e && rec.password === pass){ matchedId = id; }
  });
  if(!matchedId){ alert("No approved user found or password incorrect."); return; }
  localStorage.setItem("user", JSON.stringify({ email, role, userId: matchedId }));
  if(role==="promoter") location.href="promoter.html";
  if(role==="affiliate") location.href="affiliate.html";
};


// Real-time sync using BroadcastChannel
const ch = new BroadcastChannel("qpp_sync");
function publish(topic, payload){
  ch.postMessage({topic, payload});
}
ch.onmessage = (ev)=>{
  const {topic, payload} = ev.data || {};
  if(topic === "data_changed"){
    if(window.refreshData) window.refreshData();
  }
};

// Data store
function load(key, fallback){ try{ return JSON.parse(localStorage.getItem(key)) || fallback; }catch(e){ return fallback; } }
function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); publish("data_changed", {key}); }

// Seed sample data if absent

(function seed(){
  if(!localStorage.getItem("promoters")) localStorage.setItem("promoters","[]");
  if(!localStorage.getItem("affiliates")) localStorage.setItem("affiliates","[]");
  if(!localStorage.getItem("kyc_reqs")) localStorage.setItem("kyc_reqs","[]");
  if(!localStorage.getItem("user_payloads")) localStorage.setItem("user_payloads", JSON.stringify({promoters:{}, affiliates:{}}));
  if(!localStorage.getItem("user_directory")) localStorage.setItem("user_directory", JSON.stringify({promoter:{}, affiliate:{}}));
  if(!localStorage.getItem("leaderboard")) localStorage.setItem("leaderboard", JSON.stringify([]));
})();

// Export helpers
window.downloadJSON = function(filename, data){
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
};

// Save KYC
window.saveKyc = function(rec){
  const arr = load("kyc_reqs", []);
  arr.push(rec);
  save("kyc_reqs", arr);
};

// Simple ROI value helper
window.computeROI = function(){
  const promoters = JSON.parse(localStorage.getItem("promoters")||"[]");
  const affiliates = JSON.parse(localStorage.getItem("affiliates")||"[]");
  const sales = promoters.reduce((a,b)=>a+b.totalSales,0) + affiliates.reduce((a,b)=>a+b.totalSales,0);
  const cost = sales * 0.6; // demo
  return Math.round(((sales - cost)/cost)*100);
};

// Particles network
// Particles (skin switcher: 'constellation' | 'vortex')
(function particles(){
  let canvas = document.getElementById("particles");
  if(!canvas){
    canvas = document.createElement("canvas");
    canvas.id = "particles";
    // Insert at top so it sits behind everything per CSS (#particles{position:fixed; inset:0; z-index:-1})
    document.body.insertBefore(canvas, document.body.firstChild);
  }
  const ctx = canvas.getContext("2d");
  let w, h, dpr = window.devicePixelRatio || 1;

  const css = () => getComputedStyle(document.documentElement);
  const col = (k, fallback="#7aa2ff") => {
    const v = css().getPropertyValue(k).trim();
    return v || fallback;
  };
  const BRAND = () => col("--brand","#7aa2ff");
  const ACCENT = () => col("--accent","#22d3ee");
  const YELLOW = () => col("--yellow","#ffd60a");
  const GREEN  = () => col("--green","#43d17a");

  // Rich color palette (6+ colors). Uses CSS variables if present, else hex fallbacks.
  const PURPLE = () => col("--purple", "#b388ff");
  const PINK   = () => col("--pink",   "#ff6ac1");
  const ORANGE = () => col("--orange", "#ff9f43");
  const CYAN   = () => col("--cyan",   "#22d3ee");
  const PALETTE = () => [BRAND(), ACCENT(), YELLOW(), GREEN(), PURPLE(), PINK(), ORANGE(), CYAN()];


  const prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize(){
    const cssW = window.innerWidth, cssH = window.innerHeight;
    w = canvas.width = Math.floor(cssW * dpr);
    h = canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    ctx.setTransform(1,0,0,1,0,0);
    ctx.scale(dpr, dpr);
  }
  resize();
  window.addEventListener("resize", resize);

  const mode = (document.documentElement.getAttribute("data-particles") || localStorage.getItem("qpp_particles") || "constellation").toLowerCase();

  // Common mouse state
  const mouse = { x: 0, y: 0, inside: false };
  canvas.addEventListener("mouseenter", e => { mouse.inside = true; });
  canvas.addEventListener("mouseleave", e => { mouse.inside = false; });
  window.addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  // ===== CONSTELLATION+ =====
  function runConstellation(){
    let count = Math.round((window.innerWidth * window.innerHeight) / 15000);
    count = Math.max(40, Math.min(140, count));
    if (prefersReduce) count = Math.max(20, Math.min(70, Math.round(count*0.5)));
    const pts = Array.from({length: count}, () => ({
      x: Math.random()*window.innerWidth,
      y: Math.random()*window.innerHeight,
      vx: (Math.random()-0.5)*0.6,
      vy: (Math.random()-0.5)*0.6
    }));
    const linkDist = 140;
    const nearDist = 70;
    function step(){
      ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
      // move
      for(const p of pts){
        // soft hover gravity
        if(mouse.inside){
          const dx = mouse.x - p.x, dy = mouse.y - p.y;
          const d = Math.hypot(dx,dy);
          if(d < 160 && d > 1){
            const pull = (1 - d/160) * 0.06;
            p.vx += (dx/d)*pull;
            p.vy += (dy/d)*pull;
          }
        }
        p.x += p.vx; p.y += p.vy;
        // bounds reflect
        if(p.x < 0 || p.x > window.innerWidth) p.vx *= -1;
        if(p.y < 0 || p.y > window.innerHeight) p.vy *= -1;
        // friction
        p.vx *= 0.995; p.vy *= 0.995;
      }
      // dots
      ctx.fillStyle = ACCENT();
      for(const p of pts){
        ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI*2); ctx.fill();
      }
      // links
      for(let i=0;i<count;i++){
        for(let j=i+1;j<count;j++){
          const a=pts[i], b=pts[j];
          const dx=a.x-b.x, dy=a.y-b.y; const dist = Math.hypot(dx,dy);
          if(dist < linkDist){
            ctx.globalAlpha = 1 - (dist/linkDist);
            ctx.strokeStyle = dist < nearDist ? GREEN() : BRAND();
            ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      requestAnimationFrame(step);
    }
    step();
  }

  // ===== VORTEX GALAXY =====
  function runVortex(){
    const center = { x: window.innerWidth/2, y: window.innerHeight/2 };
    let zoom = 1;
    const starsCount = prefersReduce ? 120 : Math.min(480, Math.round((window.innerWidth*window.innerHeight)/3500));
    const stars = Array.from({length: starsCount}, () => {
      const r = Math.random()*Math.min(center.x, center.y);
      return {
        angle: Math.random()*Math.PI*2,
        radius: r,
        depth: 0.3 + Math.random()*0.7, // 0.3..1
        speed: (0.001 + Math.random()*0.002), // base
        tw: Math.random()*Math.PI*2 // twinkle phase
      };
    });

    canvas.addEventListener("wheel", (e)=>{
      e.preventDefault();
      const delta = Math.sign(e.deltaY);
      zoom *= delta>0 ? 0.95 : 1.05;
      zoom = Math.max(0.6, Math.min(1.8, zoom));
    }, { passive:false });

    window.addEventListener("mousemove", (e)=>{
      // light nudge of center
      const nx = (e.clientX - window.innerWidth/2)/window.innerWidth;
      const ny = (e.clientY - window.innerHeight/2)/window.innerHeight;
      center.x = window.innerWidth/2 + nx*30;
      center.y = window.innerHeight/2 + ny*20;
    });

    function step(t=0){
      ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
      // star trail faint bg
      // draw stars
      for(const s of stars){
        s.angle += s.speed * (1.5 - s.depth); // far stars move slower
        // radial drift for spiral
        s.radius += Math.sin(t*0.0002 + s.angle)*0.05 * (s.depth);
        // position
        const r = s.radius * zoom;
        const x = center.x + Math.cos(s.angle)*r;
        const y = center.y + Math.sin(s.angle)*r*0.88; // slight elliptic
        // twinkle
        s.tw += 0.06 + 0.02*(1-s.depth);
        const a = 0.35 + 0.25*Math.sin(s.tw);
        ctx.globalAlpha = a;
        ctx.fillStyle = Math.random()<0.5 ? BRAND() : ACCENT();
        ctx.beginPath(); ctx.arc(x, y, 1.2 + (1-s.depth)*1.5, 0, Math.PI*2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // subtle center glow
      const grad = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, 180);
      grad.addColorStop(0, ACCENT()+"33");
      grad.addColorStop(1, "#0000");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(center.x, center.y, 180, 0, Math.PI*2); ctx.fill();

      requestAnimationFrame(step);
    }
    step();
  }

  // Decide and run
  if(prefersReduce){
    // still render but lighter constellation
    runConstellation();
  }else{
    if(mode === "vortex" || mode === "galaxy" || mode === "vortex-galaxy"){
      runVortex();
    }else{
      runConstellation();
    }
  }
})();

// Logout: clear session and return to index
document.getElementById("logoutBtn")?.addEventListener("click", ()=>{
  try{
    localStorage.removeItem("user");
    // Keep other app data intact; only session cleared
  }catch(e){}
  location.href = "index.html";
});
