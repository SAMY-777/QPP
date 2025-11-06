(function(){
  const $ = (s)=>document.querySelector(s);

  function getCurrentId(){
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user.userId;
  }

  function getPayload(){
    const id = getCurrentId();
    if(!id) return {};
    const db = JSON.parse(localStorage.getItem("user_payloads") || "{}").affiliates || {};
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
    const ac1 = document.getElementById("ac1"); if(ac1) ac1.textContent = rupee + (ov.commission||0).toLocaleString("en-IN");
    const ac2 = document.getElementById("ac2"); if(ac2) ac2.textContent = ov.tier || "Newbie";
    const ac3 = document.getElementById("ac3"); if(ac3) ac3.textContent = ov.rewards || 0;
    const ac4 = document.getElementById("ac4"); if(ac4) ac4.textContent = (ov.progress||0) + "%";

    if(window.__ap) try{ window.__ap.destroy(); }catch(e){}
    const ap = document.getElementById("affiliateProgress");
    if(ap){
      window.__ap = new Chart(ap, {
        type:"doughnut",
        data:{ labels:["Earned","Remaining"], datasets:[{ data:[ov.progress||0, 100-(ov.progress||0)] }]},
        options:{ cutout:"60%", plugins:{ legend:{ position:"bottom"} } }
      });
    }

    if(window.__af) try{ window.__af.destroy(); }catch(e){}
    const af = document.getElementById("affiliatePerf");
    if(af){
      window.__af = new Chart(af, {
        type:"line",
        data:{ labels:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
          datasets:[{label:"Sales", data:Array.from({length:12}, (_,i)=>(ov.commission||0)/12 + Math.random()*50 ) }]},
        options:{ plugins:{legend:{position:"bottom"}} }
      });
    }

    renderTable(document.getElementById("affiliateEvents"), ["Date","Time","Topic","Link","Timezone"], data.events||[]);
    renderTable(document.getElementById("affiliateCoupons"), ["Code","Discount","Status"], data.coupons||[]);
    renderTable(document.getElementById("affiliateProducts"), ["name","brand","category","product","SKU","prices","commission rate"], data.products||[]);
    renderTable(document.getElementById("affiliateLeads"), ["Customer","Query","Status"], data.leads||[]);

    const img = localStorage.getItem("kyc_selfie");
    const avatar = document.getElementById("affiliateAvatar");
    if(avatar){ avatar.src = img || "https://placehold.co/64x64"; }
  }

  function init(){ render(); }
  init();
  const ch = new BroadcastChannel("qpp_sync");
  ch.onmessage = (ev)=>{ if((ev.data||{}).topic==="data_changed"){ render(); } };
})();