// This gate controls the normal browser experience, not access to public static
// GitHub Pages files. Confidential project data must be served by protected APIs.
const root = document.documentElement;
let latest = 0;
const el = (tag, label, cls) => {
  const x = document.createElement(tag);
  if(label) x.textContent = label;
  if(cls) x.className = cls;
  return x;
};
function failure(message, restart) {
  root.dataset.supAuth = "failed";
  document.getElementById("sup-auth-error")?.remove();
  const layer = el("div", "", "sup-auth-error");
  layer.id = "sup-auth-error";
  const box = el("div", "", "sup-auth-error-card");
  box.append(el("h2","無法進入監造管理平台"), el("p", message));
  const retry = el("button", "重新整理"); retry.type="button";
  retry.onclick=()=>location.reload(); box.append(retry);
  if (restart) {
    const change=el("button","切換 Google 帳號");
    change.type="button"; change.onclick=restart; box.append(change);
  }
  layer.append(box); document.body.append(layer);
}
(async () => {
  try {
    const api = await import("./firebase.js");
    api.onAuthStateChanged(api.auth, async user => {
      const run = ++latest;
      root.dataset.supAuth = "pending";
      document.getElementById("sup-auth-error")?.remove();
      document.getElementById("sup-account")?.remove();
      if (!user) {
        location.replace(api.loginURL(location.href));
        return;
      }
      try {
        await api.recordSession(user);
        if (run !== latest || api.auth.currentUser?.uid !== user.uid) return;
        delete root.dataset.supAuth;
        if (window.self === window.top) {
          const panel=el("div","","sup-account"); panel.id="sup-account";
          const toggle=el("button","帳號 ▾","sup-account-toggle"); toggle.type="button";
          toggle.setAttribute("aria-expanded","false");
          const menu=el("div","","sup-account-menu"); menu.hidden=true;
          menu.append(el("strong",user.displayName || "Google 使用者"), el("small",user.email || ""));
          const out=el("button","登出"); out.type="button";
          out.onclick=async()=>{try{await api.logout();}catch(e){alert(api.errorText(e));}};
          menu.append(out);
          toggle.onclick=()=>{menu.hidden=!menu.hidden;toggle.setAttribute("aria-expanded",String(!menu.hidden));};
          panel.append(menu,toggle); document.body.append(panel);
          api.isAdmin(user).then(admin=>{
            if(admin && panel.isConnected) {
              const a=el("a","管理員後台"); a.href=api.urlFor("admin.html"); menu.insertBefore(a,out);
            }
          }).catch(()=>{});
        }
      } catch (e) {
        if(run === latest) failure(api.errorText(e),()=>api.logout().then(()=>location.replace(api.loginURL(location.href))).catch(()=>location.reload()));
      }
    }, e=>failure(api.errorText(e)));
  } catch(e) { failure("Firebase 元件載入失敗，請確認網路連線後重新整理。"); }
})();
