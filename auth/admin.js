const $=id=>document.getElementById(id);
const say=s=>$("status").textContent=s;
const pageSize=50;
const state={
  member:{collection:"members",sort:"lastAuthTime",rows:[],last:null,more:true,busy:false},
  log:{collection:"loginLogs",sort:"authTime",rows:[],last:null,more:true,busy:false}
};
const formatter=new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",dateStyle:"short",timeStyle:"medium",hourCycle:"h23"});
const date=t=>Number.isFinite(t)?formatter.format(new Date(t*1000)):"—";
const text=v=>typeof v==="string"?v:"";
function render(key){
  const s=state[key],term=$(key+"-search").value.trim().toLowerCase(),body=$(key==="member"?"members":"logs");
  body.replaceChildren();
  const found=s.rows.filter(r=>[r.name,r.email,r.device].some(v=>text(v).toLowerCase().includes(term)));
  for(const r of found){
    const values=key==="member"?[r.name||"—",r.email,date(r.firstAuthTime),date(r.lastAuthTime)]:[r.name||"—",r.email,date(r.authTime),r.recordedAt?.toDate?formatter.format(r.recordedAt.toDate()):"—",r.device||"—"];
    const tr=document.createElement("tr");
    for(const value of values){const td=document.createElement("td");td.textContent=value??"—";tr.append(td);}
    body.append(tr);
  }
  if(!found.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=key==="member"?4:5;td.textContent="沒有符合的紀錄";tr.append(td);body.append(tr);}
  $(key+"-shown").textContent="顯示 "+found.length+" 筆，已載入 "+s.rows.length+" 筆";
  $(key+"-more").hidden=!s.more;$(key+"-more").disabled=s.busy;
}
(async()=>{
  try{
    const api=await import("./firebase.js");
    let generation=0;
    let permitted=false;
    function reset(){for(const s of Object.values(state)){s.rows=[];s.last=null;s.more=true;s.busy=false;}}
    function clear(){permitted=false;$("dashboard").hidden=true;reset();$("members").replaceChildren();$("logs").replaceChildren();$("member-count").textContent="—";$("login-count").textContent="—";}
    async function load(key,gen){
      const s=state[key];
      if(!permitted || s.busy || !s.more)return;
      s.busy=true;render(key);
      try{
        const constraints=[api.orderBy(s.sort,"desc")];
        if(s.last)constraints.push(api.startAfter(s.last));
        constraints.push(api.limit(pageSize));
        const list=await api.getDocs(api.query(api.collection(api.db,s.collection),...constraints));
        if(gen!==generation||!permitted)return;
        s.rows.push(...list.docs.map(d=>d.data()));s.last=list.docs.at(-1)||s.last;s.more=list.size===pageSize;
      }catch(e){if(gen===generation)say(api.errorText(e));}
      finally{if(gen===generation){s.busy=false;render(key);}}
    }
    async function refresh(){
      if(!permitted)return;
      const gen=++generation;reset();say("");
      await Promise.all([load("member",gen),load("log",gen),
        Promise.all(["members","loginLogs"].map(c=>api.getCountFromServer(api.collection(api.db,c)))).then(([m,l])=>{
          if(gen===generation&&permitted){$("member-count").textContent=m.data().count;$("login-count").textContent=l.data().count;}
        }).catch(e=>{if(gen===generation)say(api.errorText(e));})]);
    }
    $("refresh").onclick=refresh;
    for(const key of Object.keys(state)){
      $(key+"-search").oninput=()=>render(key);
      $(key+"-more").onclick=()=>load(key,generation);
    }
    $("logout").onclick=()=>api.logout().catch(e=>say(api.errorText(e)));
    api.onAuthStateChanged(api.auth, async user=>{
      const gen=++generation;clear();say("");$("logout").hidden=!user;
      if(!user){location.replace(api.loginURL(location.href));return;}
      $("who").textContent="正在確認管理員權限…";
      try{
        await api.recordSession(user);
        const allowed=await api.isAdmin(user);
        if(gen!==generation||api.auth.currentUser?.uid!==user.uid)return;
        if(!allowed){$("who").textContent="目前帳號未取得管理員權限。";say("請使用管理員帳號，或請 Firebase 專案擁有者設定管理員 UID。");return;}
        permitted=true;$("who").textContent="管理員："+(user.email||user.displayName||"");
        $("dashboard").hidden=false;await refresh();
      }catch(e){if(gen===generation){clear();$("who").textContent="無法確認管理員權限。";say(api.errorText(e));}}
    },e=>{clear();say(api.errorText(e));});
  }catch(e){say("Firebase 服務載入失敗，請重新整理。");}
})();
