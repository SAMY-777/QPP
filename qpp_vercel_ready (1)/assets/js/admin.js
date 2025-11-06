(function(){
  const $ = (s)=>document.querySelector(s);
  const load = (k,f)=>{ try{return JSON.parse(localStorage.getItem(k))||f;}catch(e){return f;} };
  // Safety: define computeROI if common.js hasn't yet set it (load-order guard)
  if (typeof window.computeROI !== 'function') {
    window.computeROI = function(){
      const promoters = JSON.parse(localStorage.getItem("promoters")||"[]");
      const affiliates = JSON.parse(localStorage.getItem("affiliates")||"[]");
      const sales = promoters.reduce((a,b)=>a+b.totalSales,0) + affiliates.reduce((a,b)=>a+b.totalSales,0);
      const cost = sales * 0.6;
      return cost ? Math.round(((sales - cost)/cost)*100) : 0;
    };
  }

  const save = (k,v)=>{ localStorage.setItem(k, JSON.stringify(v)); new BroadcastChannel("qpp_sync").postMessage({topic:"data_changed"}); };
  function loadDirectory(){ try{return JSON.parse(localStorage.getItem('user_directory'))||{promoter:{},affiliate:{}}}catch(e){return {promoter:{},affiliate:{}}} }
  function saveDirectory(d){ localStorage.setItem('user_directory', JSON.stringify(d)); new BroadcastChannel('qpp_sync').postMessage({topic:'data_changed'}); }

  function fmt(n){ return n.toLocaleString("en-IN"); }

  function refreshKpis(){
    const promoters = load("promoters",[]);
    const affiliates = load("affiliates",[]);
    const roleFocus = $("#roleFocus").value;
    let sales=0, paid=0, hold=0;
    const pick = (roleFocus==="promoter")?promoters:(roleFocus==="affiliate")?affiliates:promoters.concat(affiliates);
    sales = pick.reduce((a,b)=>a+b.totalSales,0);
    paid = Math.round(sales * 0.12);
    hold = Math.round(sales * 0.03);
    $("#kpiTotalSales").innerHTML = "Total Sales<br><strong>\u20B9"+fmt(sales)+"</strong>";
    $("#kpiPaid").innerHTML = "Commission Paid<br><strong>\u20B9"+fmt(paid)+"</strong>";
    $("#kpiHold").innerHTML = "Commission On Hold<br><strong>\u20B9"+fmt(hold)+"</strong>";
    const roi = window.computeROI();
    $("#kpiRoi").innerHTML = "ROI<br><strong>"+roi+"%</strong>";
    $("#roiValue").textContent = roi+"%";
    $(".gauge").style.background = "conic-gradient(#43d17a 0% "+Math.min(roi,100)+"%, #444 "+Math.min(roi,100)+"% 100%)";
  }

  let revChart, payoutChart, couponChart, growthChart;
  function buildCharts(){
    const ctx1 = document.getElementById("revChart");
    const ctx2 = document.getElementById("payoutChart");
    const ctx3 = document.getElementById("couponChart");
    const ctx4 = document.getElementById("growthChart");
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const r1 = months.map(()=>Math.floor(Math.random()*500)+100);
    const r2 = months.map(()=>Math.floor(Math.random()*300)+50);

    revChart = new Chart(ctx1, {
      type:"line",
      data:{ labels:months, datasets:[
        {label:"Promoter (Yellow)", data:r1, borderColor:"#ffd60a", backgroundColor:"rgba(255,214,10,0.25)"},
        {label:"Affiliator (Green)", data:r2, borderColor:"#43d17a", backgroundColor:"rgba(67,209,122,0.25)"}
      ]},
      options:{ responsive:true, plugins:{legend:{position:"bottom"}}, scales:{x:{title:{text:"Month",display:true}}, y:{title:{text:"Revenue",display:true}}}}
    });

    payoutChart = new Chart(ctx2, {
      type:"bar",
      data:{ labels:months.slice(0,6), datasets:[
        {label:"Promoter", data:months.slice(0,6).map(()=>Math.floor(Math.random()*100)), backgroundColor:"#ffd60a"},
        {label:"Affiliator", data:months.slice(0,6).map(()=>Math.floor(Math.random()*100)), backgroundColor:"#43d17a"}
      ]},
      options:{ plugins:{legend:{position:"bottom"}}, scales:{x:{title:{display:true,text:"Month"}},y:{title:{display:true,text:"Payouts"}}} }
    });

    couponChart = new Chart(ctx3, {
      type:"bar",
      data:{ labels:months, datasets:[
        {label:"Promoter", data:months.map(()=>Math.floor(Math.random()*200)), backgroundColor:"#ffd60a"},
        {label:"Affiliator", data:months.map(()=>Math.floor(Math.random()*200)), backgroundColor:"#43d17a"}
      ]},
      options:{ plugins:{legend:{position:"bottom"}}, scales:{x:{title:{display:true,text:"Month"}},y:{title:{display:true,text:"Coupons"}}} }
    });

    growthChart = new Chart(ctx4, {
      type:"line",
      data:{ labels:months, datasets:[
        {label:"Total Sales Growth", data:months.map(()=>Math.floor(Math.random()*1000)), borderColor:"#7aa2ff", fill:false}
      ]},
      options:{ plugins:{legend:{position:"bottom"}}, scales:{x:{title:{display:true,text:"Month"}},y:{title:{display:true,text:"Sales"}}} }
    });
  }

  function buildHeat(){
    const wrap = document.getElementById("heat");
    wrap.innerHTML = "";
    for(let i=0;i<24;i++){
      const v = Math.random();
      const cell = document.createElement("div");
      cell.className = "heat-cell";
      const color = v>0.6? "var(--green)" : (v>0.3? "var(--yellow)" : "#555");
      cell.style.background = color;
      wrap.appendChild(cell);
    }
  }

  function renderTable(el, columns, rows){
    el.innerHTML = "";
    const thead = document.createElement("thead");
    const htr = document.createElement("tr");
    columns.forEach(c=>{ const th=document.createElement("th"); th.textContent=c; htr.appendChild(th); });
    thead.appendChild(htr);
    const tbody = document.createElement("tbody");
    rows.forEach(r=>{
      const tr = document.createElement("tr");
      columns.forEach(c=>{
        const td = document.createElement("td");
        td.textContent = r[c] ?? "";
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    el.appendChild(thead); el.appendChild(tbody);
  }

  
  function refreshLists(){
    const dir = loadDirectory();
    const pCols = ["User ID","Email","Tier","Commission","Rewards","Progress"];
    const aCols = ["User ID","Email","Tier","Commission","Rewards","Progress"];

    function rowsFrom(role){
      const payloads = JSON.parse(localStorage.getItem('user_payloads')||'{}')[role+'s'] || {};
      const users = dir[role] || {};
      return Object.keys(users).map(uid=>{
        const ov = (payloads[uid]||{}).overview || {};
        return {"User ID":uid,"Email":users[uid].email,"Tier":ov.tier||"Newbie","Commission":ov.commission||0,"Rewards":ov.rewards||0,"Progress":(ov.progress||0)+'%'};
      });
    }
    renderTable(document.getElementById("promoterTable"), pCols, rowsFrom('promoter'));
    renderTable(document.getElementById("affiliateTable"), aCols, rowsFrom('affiliate'));

    // Assets tables left as-is (demo), or clear:
    renderTable(document.getElementById("promoterAssets"), ["Promoter ID","Name","Asset Type","Link"], []);
    renderTable(document.getElementById("affiliateAssets"), ["Affiliator ID","Name","Asset Type","Link"], []);

    // Populate Manage dropdown users
    const ps = document.getElementById("downloadPromoterSelect"); if(ps){ ps.innerHTML=""; Object.keys(dir.promoter||{}).forEach(id=>{ const o=document.createElement('option'); o.value=id; o.textContent=id; ps.appendChild(o); }); }
    const as = document.getElementById("downloadAffiliateSelect"); if(as){ as.innerHTML=""; Object.keys(dir.affiliate||{}).forEach(id=>{ const o=document.createElement('option'); o.value=id; o.textContent=id; as.appendChild(o); }); }

    // Also populate Manage User Data selector
    const roleSel = document.getElementById("mgrRole");
    const userSel = document.getElementById("mgrUser");
    if(roleSel && userSel){
      const role = roleSel.value;
      const pool = role==="promoter" ? (dir.promoter||{}) : (dir.affiliate||{});
      userSel.innerHTML = "";
      Object.keys(pool).forEach(id=>{ const o=document.createElement('option'); o.value=id; o.textContent=id; userSel.appendChild(o); });
    }
  }
  function renderLeaderboard(){
    const cols = ["Rank","Name","Points"];
    const rows = load("leaderboard",[]).map(x=>({"Rank":x.rank,"Name":x.name,"Points":x.points}));
    renderTable(document.getElementById("leaderboardTable"), cols, rows);
    const ctx = document.getElementById("leaderboardChart");
    const labels = rows.map(r=>r.Name);
    const data = rows.map(r=>r.Points);
    if(window.leaderboardChart) window.leaderboardChart.destroy?.();
    window.leaderboardChart = new Chart(ctx, {
      type:"bar", data:{labels, datasets:[{label:"Points", data, backgroundColor:"#7aa2ff"}]},
      options:{ indexAxis:"y", plugins:{legend:{display:false}} }
    });
  }

  function addRec(type){
    const name = prompt("Enter name");
    if(!name) return;
    const arr = load(type, []);
    const idPrefix = type==="promoters"?"P":"A";
    arr.push({
      serial: arr.length+1, id:idPrefix+(2000+arr.length+1), name,
      gender:"Male", doj:new Date().toISOString().slice(0,10),
      region:"North", totalSales: Math.floor(Math.random()*100000),
      tier:"Newbie", badge:"None", email: name.toLowerCase().replace(/\s+/g,".")+"@mail.com",
      country:"India", phone:"+91-98"+(100000+arr.length), address:"Added by admin"
    });
    save(type, arr);
    alert("Added!");
  }
  function editRec(type){
    const id = prompt("Enter ID to edit");
    if(!id) return;
    const arr = load(type, []);
    const rec = arr.find(r=>r.id===id);
    if(!rec){ alert("Not found"); return; }
    const field = prompt("Field to change (name, totalSales, tier)");
    const val = prompt("New value");
    if(!field) return;
    rec[field] = field==="totalSales" ? Number(val) : val;
    save(type, arr);
    alert("Updated!");
  }
  function delRec(type){
    const id = prompt("Enter ID to delete");
    if(!id) return;
    let arr = load(type, []);
    arr = arr.filter(r=>r.id!==id);
    save(type, arr);
    alert("Deleted!");
  }

  document.getElementById("downloadPromoter").addEventListener("click", ()=>{
    const id = document.getElementById("downloadPromoterSelect").value;
    const p = load("promoters",[]).find(x=>x.id===id);
    if(p) window.downloadJSON(id+".json", p); else alert("Select a promoter");
  });
  document.getElementById("downloadAffiliate").addEventListener("click", ()=>{
    const id = document.getElementById("downloadAffiliateSelect").value;
    const a = load("affiliates",[]).find(x=>x.id===id);
    if(a) window.downloadJSON(id+".json", a); else alert("Select an affiliator");
  });

  document.getElementById("addPromoter").addEventListener("click", ()=>addRec("promoters"));
  document.getElementById("editPromoter").addEventListener("click", ()=>editRec("promoters"));
  document.getElementById("delPromoter").addEventListener("click", ()=>delRec("promoters"));

  document.getElementById("addAffiliate").addEventListener("click", ()=>addRec("affiliates"));
  document.getElementById("editAffiliate").addEventListener("click", ()=>editRec("affiliates"));
  document.getElementById("delAffiliate").addEventListener("click", ()=>delRec("affiliates"));

  document.getElementById("exportReport").addEventListener("click", ()=>{
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text("QPP Admin Report", 10, 10);
    doc.text("Timeframe: "+document.getElementById("timeframe").value, 10, 20);
    doc.text("Role Focus: "+document.getElementById("roleFocus").value, 10, 30);
    doc.text("KPIs exported (demo)", 10, 40);
    doc.save("qpp_report.pdf");
  });


  // ---------- KYC Approval Logic ----------
  function renderKyc(){
    const cols = ["id","name","gender","dob","program","phone","status"];
    const rows = load("kyc_reqs",[]);
    renderTable(document.getElementById("kycTable"), cols.map(c=>c.toUpperCase()), rows.map(r=>({"ID":r.id,"NAME":r.name,"GENDER":r.gender,"DOB":r.dob,"PROGRAM":r.program,"PHONE":r.phone,"STATUS":r.status||"Pending"})));
  }
  function getSelectedKycId(){
    const tr = document.querySelector("#kycTable tbody tr.selected");
    if(!tr) return null;
    return tr.children[0].textContent;
  }
  function approveKyc(asRole){
    const kid = getSelectedKycId();
    if(!kid){ alert("Select a KYC row."); return; }
    const list = load("kyc_reqs",[]);
    const rec = list.find(r=>r.id===kid);
    if(!rec){ alert("KYC not found"); return; }
    const email = prompt("Set login email for "+rec.name, (rec.name||'user').toLowerCase().replace(/\s+/g,'.')+"@mail.com");
    const pwd = prompt("Set password for "+rec.name, "Pass@123");
    if(!email || !pwd){ alert("Email/Password required"); return; }

    // Create user ID
    const uid = (asRole==='promoter' ? 'P' : 'A') + Math.floor(Math.random()*9000 + 1000);
    const dir = loadDirectory();
    if(asRole==='promoter'){ dir.promoter[uid] = {email:email,password:pwd,name:rec.name}; }
    else { dir.affiliate[uid] = {email:email,password:pwd,name:rec.name}; }
    saveDirectory(dir);

    // Create empty payload for this user
    const payloads = JSON.parse(localStorage.getItem("user_payloads")||"{}");
    const bucket = (asRole==='promoter') ? (payloads.promoters || (payloads.promoters={})) : (payloads.affiliates || (payloads.affiliates={}));
    bucket[uid] = {
      overview:{commission:0,tier:"Newbie",rewards:0,progress:0},
      promotions:[], achievements:[], events:[],
      perf:{notes:"", required:0, care:0, payout:"Pending"},
      earn:{payout:"Pending", progress:0, required:0},
      coupons:[], products:[], leads:[]
    };
    localStorage.setItem("user_payloads", JSON.stringify(payloads));
    new BroadcastChannel("qpp_sync").postMessage({topic:"data_changed"});

    // Update KYC status
    rec.status = "Approved as " + (asRole=='promoter'?'Promoter':'Affiliator') + " ("+uid+")";
    localStorage.setItem("kyc_reqs", JSON.stringify(list));
    alert("Approved! User ID: "+uid+" ("+asRole+"). They can now login.");
    renderKyc(); refreshLists(); // reflect in lists & manage dropdowns
  }

  document.getElementById("approveAsPromoter").addEventListener("click", ()=>approveKyc('promoter'));
  document.getElementById("approveAsAffiliate").addEventListener("click", ()=>approveKyc('affiliate'));
  document.getElementById("rejectKyc").addEventListener("click", ()=>{
    const kid = getSelectedKycId(); if(!kid){ alert("Select a KYC row."); return; }
    const list = load("kyc_reqs",[]); const rec = list.find(r=>r.id===kid); if(!rec){alert("Not found");return;}
    rec.status = "Rejected"; localStorage.setItem("kyc_reqs", JSON.stringify(list)); renderKyc();
  });

  function init(){
    renderKyc();
    refreshKpis();
    buildCharts();
    buildHeat();
    refreshLists();
    renderLeaderboard();
  }
  init();
  window.refreshData = ()=>{ refreshKpis(); refreshLists(); renderLeaderboard(); };
  // ---------------------- User-centric Data Model ----------------------
  // Store detailed per-user payloads that Promoter/Affiliator dashboards will read.
  // Structure: user_payloads = { promoters: {<id>: {...}}, affiliates: {<id>: {...}} }
  function loadPayloads(){
    const j = localStorage.getItem("user_payloads");
    if(!j){
      // Seed a few demo users with mock data
      const base = {
        promoters: {
          "P1001": {
            overview: { commission: 25000, tier:"Silver", rewards: 8, progress: 45 },
            promotions: ["Summer Push", "Festival Blast"],
            achievements: ["10 Sales Badge", "Silver Tier Achieved"],
            events: [
              {Date:"2025-10-05", Time:"18:00", Topic:"Promo Basics", Link:"https://example.com/event1", Timezone:"Asia/Kolkata"}
            ],
            perf: { notes:"Stable upward trend", required: 3, care: 4.6 },
            earn: { payout:"Processed", progress: 55, required: 2 },
            coupons: [{Code:"PROMO10", Discount:"10%", Status:"Active"}],
            products: [{name:"Desk Lamp",brand:"QWERTY",category:"Lighting",product:"Aurora",SKU:"DL-001",prices:"\u20B92,499","commission rate":"7.5%"}],
            leads: [{Lead:"John D.", Query:"Bulk order?", Status:"Open"}]
          },
          "P1002": {
            overview: { commission: 12000, tier:"Bronze", rewards: 3, progress: 20 },
            promotions: ["Welcome Week"],
            achievements: ["5 Sales"],
            events: [], perf: { notes:"Needs coaching", required: 5, care: 3.8 },
            earn: { payout:"Pending", progress: 30, required: 4 },
            coupons: [], products: [], leads: []
          }
        },
        affiliates: {
          "A2001": {
            overview: { commission: 18000, tier:"Gold", rewards: 12, progress: 70 },
            promotions: ["Blog Roundup","Newsletter #42"],
            achievements: ["Gold Tier", "Top CTR"],
            events: [
              {Date:"2025-10-08", Time:"16:30", Topic:"Affiliate Kickoff", Link:"https://example.com/aff1", Timezone:"Asia/Kolkata"}
            ],
            perf: { notes:"High conversions", required: 1, care: 4.9, payout:"Processed" },
            earn: { payout:"Processed", progress: 80, required: 1 },
            coupons: [{Code:"GREEN15", Discount:"15%", Status:"Active"}],
            products: [{name:"Standing Desk",brand:"QWERTY",category:"Furniture",product:"RiseUp",SKU:"SD-777",prices:"\u20B912,999","commission rate":"10%"}],
            leads: [{Customer:"Pooja R.", Query:"Warranty?", Status:"Open"}]
          },
          "A2002": {
            overview: { commission: 6000, tier:"Newbie", rewards: 1, progress: 10 },
            promotions: [], achievements: [], events: [], perf: { notes:"New account", required: 6, care: 3.0, payout:"Pending" },
            earn: { payout:"Pending", progress: 15, required: 5 },
            coupons: [], products: [], leads: []
          }
        }
      };
      localStorage.setItem("user_payloads", JSON.stringify(base));
      return base;
    }
    return JSON.parse(j);
  }
  function savePayloads(obj){
    localStorage.setItem("user_payloads", JSON.stringify(obj));
    new BroadcastChannel("qpp_sync").postMessage({topic:"data_changed"});
  }
  let payloads = loadPayloads();

  // Populate user dropdown
  function refreshMgrUsers(){
    const role = document.getElementById("mgrRole").value;
    const users = role==="promoter" ? payloads.promoters : payloads.affiliates;
    const sel = document.getElementById("mgrUser");
    sel.innerHTML = "";
    Object.keys(users).forEach(id=>{
      const opt = document.createElement("option");
      opt.value = id; opt.textContent = id;
      sel.appendChild(opt);
    });
  }
  document.getElementById("mgrRole").addEventListener("change", refreshMgrUsers);
  refreshMgrUsers();

  // Tables helper
  function renderTableSimple(el, cols, rows){
    el.innerHTML = "";
    const thead = document.createElement("thead");
    const htr = document.createElement("tr");
    cols.forEach(c=>{ const th=document.createElement("th"); th.textContent=c; htr.appendChild(th); });
    thead.appendChild(htr);
    const tbody = document.createElement("tbody");
    rows.forEach((r,idx)=>{
      const tr = document.createElement("tr");
      cols.forEach(c=>{
        const td = document.createElement("td");
        td.textContent = r[c] ?? r[c.toLowerCase()] ?? "";
        tr.appendChild(td);
      });
      tr.dataset.index = idx;
      tbody.appendChild(tr);
    });
    el.appendChild(thead); el.appendChild(tbody);
  }

  // Load selected user into editor
  function mgrLoad(){
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    if(!id) return;
    const data = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];

    document.getElementById("ov_commission").value = data.overview.commission ?? 0;
    document.getElementById("ov_tier").value = data.overview.tier ?? "Newbie";
    document.getElementById("ov_rewards").value = data.overview.rewards ?? 0;
    document.getElementById("ov_progress").value = data.overview.progress ?? 0;

    renderTableSimple(document.getElementById("tblPromotions"), ["Name"], (data.promotions||[]).map(x=>({Name:x})));
    renderTableSimple(document.getElementById("tblAchievements"), ["Name"], (data.achievements||[]).map(x=>({Name:x})));

    renderTableSimple(document.getElementById("tblEvents"), ["Date","Time","Topic","Link","Timezone"], data.events||[]);

    document.getElementById("pi_notes").value = data.perf?.notes ?? "";
    document.getElementById("pi_required").value = data.perf?.required ?? 0;
    document.getElementById("pi_care").value = data.perf?.care ?? "";

    document.getElementById("es_payout").value = (data.earn?.payout ?? data.perf?.payout) ?? "";
    document.getElementById("es_progress").value = data.earn?.progress ?? 0;
    document.getElementById("es_required").value = data.earn?.required ?? 0;

    renderTableSimple(document.getElementById("tblCoupons"), ["Code","Discount","Status"], data.coupons||[]);
    renderTableSimple(document.getElementById("tblProducts"), ["name","brand","category","product","SKU","prices","commission rate"], data.products||[]);
    renderTableSimple(document.getElementById("tblLeads"), ["Lead","Customer","Query","Status"], data.leads||[]);
  }
  document.getElementById("mgrRefresh").addEventListener("click", mgrLoad);
  setTimeout(()=>{ refreshLists(); mgrLoad(); }, 100);

  // Save overview
  document.getElementById("saveOverview").addEventListener("click", ()=>{
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    tgt.overview = {
      commission: Number(document.getElementById("ov_commission").value||0),
      tier: document.getElementById("ov_tier").value,
      rewards: Number(document.getElementById("ov_rewards").value||0),
      progress: Number(document.getElementById("ov_progress").value||0)
    };
    savePayloads(payloads); alert("Overview saved.");
  });

  // Simple add/del for promotions & achievements
  function addRow(list, key){
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    const val = prompt("Enter "+key+" name");
    if(!val) return;
    tgt[list] = tgt[list] || [];
    tgt[list].push(val);
    savePayloads(payloads); mgrLoad();
  }
  function delRow(list, tableId){
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    const idx = Number((document.querySelector("#"+tableId+" tbody tr.selected")?.dataset.index) || prompt("Enter row index to delete (0-based)"));
    if(isNaN(idx)) return;
    (tgt[list]||[]).splice(idx,1);
    savePayloads(payloads); mgrLoad();
  }
  document.getElementById("addPromotion").addEventListener("click", ()=>addRow("promotions", "promotion"));
  document.getElementById("delPromotion").addEventListener("click", ()=>delRow("promotions","tblPromotions"));
  document.getElementById("addAchievement").addEventListener("click", ()=>addRow("achievements", "achievement"));
  document.getElementById("delAchievement").addEventListener("click", ()=>delRow("achievements","tblAchievements"));

  // Generic table edit helpers for events, coupons, products, leads
  function addObj(tableId, listKey, template){
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    const obj = {};
    Object.keys(template).forEach(k=>{ obj[k] = prompt("Enter "+k, template[k]) || ""; });
    tgt[listKey] = tgt[listKey] || [];
    tgt[listKey].push(obj);
    savePayloads(payloads); mgrLoad();
  }
  function editObj(tableId, listKey){
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    const idx = Number((document.querySelector("#"+tableId+" tbody tr.selected")?.dataset.index) || prompt("Row index to edit (0-based)"));
    if(isNaN(idx)) return;
    const item = (tgt[listKey]||[])[idx];
    if(!item) return;
    Object.keys(item).forEach(k=>{ item[k] = prompt("Edit "+k, item[k]) ?? item[k]; });
    savePayloads(payloads); mgrLoad();
  }
  function delObj(tableId, listKey){
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    const idx = Number((document.querySelector("#"+tableId+" tbody tr.selected")?.dataset.index) || prompt("Row index to delete (0-based)"));
    if(isNaN(idx)) return;
    (tgt[listKey]||[]).splice(idx,1);
    savePayloads(payloads); mgrLoad();
  }

  document.getElementById("addEvent").addEventListener("click", ()=>addObj("tblEvents","events",{Date:"2025-10-05",Time:"18:00",Topic:"",Link:"https://",Timezone:"Asia/Kolkata"}));
  document.getElementById("editEvent").addEventListener("click", ()=>editObj("tblEvents","events"));
  document.getElementById("delEvent").addEventListener("click", ()=>delObj("tblEvents","events"));

  document.getElementById("addCoupon").addEventListener("click", ()=>addObj("tblCoupons","coupons",{Code:"",Discount:"",Status:"Active"}));
  document.getElementById("editCoupon").addEventListener("click", ()=>editObj("tblCoupons","coupons"));
  document.getElementById("delCoupon").addEventListener("click", ()=>delObj("tblCoupons","coupons"));

  document.getElementById("addProduct").addEventListener("click", ()=>addObj("tblProducts","products",{name:"",brand:"",category:"",product:"",SKU:"",prices:"", "commission rate":""}));
  document.getElementById("editProduct").addEventListener("click", ()=>editObj("tblProducts","products"));
  document.getElementById("delProduct").addEventListener("click", ()=>delObj("tblProducts","products"));

  document.getElementById("addLead").addEventListener("click", ()=>addObj("tblLeads","leads",{Lead:"",Customer:"",Query:"",Status:"Open"}));
  document.getElementById("editLead").addEventListener("click", ()=>editObj("tblLeads","leads"));
  document.getElementById("delLead").addEventListener("click", ()=>delObj("tblLeads","leads"));

  // Save Performance Insights + Earn&Scale
  document.getElementById("savePI").addEventListener("click", ()=>{
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    tgt.perf = {
      notes: document.getElementById("pi_notes").value,
      required: Number(document.getElementById("pi_required").value||0),
      care: Number(document.getElementById("pi_care").value||0),
      payout: tgt.perf?.payout || tgt.earn?.payout || "Pending"
    };
    savePayloads(payloads); alert("Performance insights saved.");
  });

  document.getElementById("saveES").addEventListener("click", ()=>{
    const role = document.getElementById("mgrRole").value;
    const id = document.getElementById("mgrUser").value;
    const tgt = (role==="promoter"?payloads.promoters:payloads.affiliates)[id];
    tgt.earn = {
      payout: document.getElementById("es_payout").value,
      progress: Number(document.getElementById("es_progress").value||0),
      required: Number(document.getElementById("es_required").value||0)
    };
    savePayloads(payloads); alert("Earn & Scale saved.");
  });

  // Row select helper for tables
  document.addEventListener("click", (e)=>{
    if(e.target.tagName==="TD"){
      const tr = e.target.closest("tr");
      const tbody = tr.parentElement;
      Array.from(tbody.children).forEach(r=>r.classList.remove("selected"));
      tr.classList.add("selected");
    }
  });

})();
