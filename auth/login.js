const button=document.getElementById("google"), status=document.getElementById("status"), change=document.getElementById("switch");
const say = s => status.textContent=s;
(async()=>{
  try{
    const api=await import("./firebase.js");
    const next=api.safeNext(new URLSearchParams(location.search).get("next"));
    let version=0;
    api.onAuthStateChanged(api.auth, async user=>{
      const run=++version;
      if(!user){button.disabled=false;change.hidden=true;say("");return;}
      button.disabled=true;change.hidden=false;say("正在確認登入並儲存紀錄…");
      try {
        await api.recordSession(user);
        if(run===version && api.auth.currentUser?.uid===user.uid) location.replace(next);
      } catch(e){if(run===version){say(api.errorText(e));button.disabled=false;}}
    },e=>{say(api.errorText(e));button.disabled=false;});
    button.onclick=async()=>{
      if(api.auth.currentUser) { location.reload(); return; }
      button.disabled=true;say("請在 Google 視窗完成登入。");
      try{await api.googleLogin();}catch(e){say(api.errorText(e));button.disabled=false;}
    };
    change.onclick=async()=>{try{await api.logout();}catch(e){say(api.errorText(e));}};
  }catch(e){say("登入服務載入失敗，請檢查網路後重新整理。");}
})();
