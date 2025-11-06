(function(){
  const $ = (s)=>document.querySelector(s);

  function getCurrentId(){
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user.userId;
  }

  function getPayload(){
    const id = getCurrentId();
    if(!id) return {};
    const db = JSON.parse(localStorage.getItem("user_payloads") || "{}").promoters || {};
    return db[id] || {};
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
        td.textContent = r[c] ?? r[c.toLowerCase()] ?? "";
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    el.appendChild(thead); el.appendChild(tbody);
  }

  function render(){
    const data = getPayload();
    const ov = data.overview || {};
    const rupee = "";
    const pc1 = document.getElementById("pc1"); if(pc1) pc1.textContent = rupee + (ov.commission||0).toLocaleString("en-IN");
    const pc2 = document.getElementById("pc2"); if(pc2) pc2.textContent = ov.tier || "Newbie";
    const pc3 = document.getElementById("pc3"); if(pc3) pc3.textContent = ov.rewards || 0;
    const pc4 = document.getElementById("pc4"); if(pc4) pc4.textContent = (ov.progress||0) + "%";

    if(window.__pp) try{ window.__pp.destroy(); }catch(e){}
    const pg = document.getElementById("promoterProgress");
    if(pg){
      window.__pp = new Chart(pg, {
        type:"doughnut",
        data:{ labels:["Earned","Remaining"], datasets:[{ data:[ov.progress||0, 100-(ov.progress||0)] }]},
        options:{ cutout:"60%", plugins:{ legend:{ position:"bottom"} } }
      });
    }

    if(window.__pf) try{ window.__pf.destroy(); }catch(e){}
    const pf = document.getElementById("promoterPerf");
    if(pf){
      window.__pf = new Chart(pf, {
        type:"line",
        data:{ labels:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
          datasets:[{label:"Sales", data:Array.from({length:12}, (_,i)=>(ov.commission||0)/12 + Math.random()*50 ) }]},
        options:{ plugins:{legend:{position:"bottom"}} }
      });
    }

    renderTable(document.getElementById("promoterEvents"), ["Date","Time","Topic","Link","Timezone"], data.events||[]);
    renderTable(document.getElementById("promoterCoupons"), ["Code","Discount","Status"], data.coupons||[]);
    renderTable(document.getElementById("promoterProducts"), ["name","brand","category","product","SKU","prices","commission rate"], data.products||[]);
    const leadsCols = ["Lead","Query","Status"];
    const leadsRows = (data.leads||[]).map(x=>({Lead: x.Lead || x.Customer || "", Query: x.Query, Status: x.Status}));
    renderTable(document.getElementById("promoterLeads"), leadsCols, leadsRows);

    const img = localStorage.getItem("kyc_selfie");
    const avatar = document.getElementById("promoterAvatar");
    if(avatar){ avatar.src = img || "https://placehold.co/64x64"; }
  }

  function init(){ render(); }
  init();
  const ch = new BroadcastChannel("qpp_sync");
  ch.onmessage = (ev)=>{ if((ev.data||{}).topic==="data_changed"){ render(); } };
})();