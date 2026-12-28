/* 全班一起玩：平板的匿名登入和「坐座號」，class-live.js 和 nmth-quest.html 共用（2026-12-24 資安修正）。
   學生不用帳號，也不送名字。平板先向 Firebase 匿名登入，進度紀錄的 cid 就是登入編號，
   資料庫規則（nmth-host.html 的 RULES）靠它認出這個座號是哪一台的：別台看不到、也改不了。
   登入失敗時 cid 用本機的隨機代號。 */
window.ClassSeat=(function(){
'use strict';
const denied=e=>!!e&&/permission.denied/i.test(String(e.code||e.message||''));
/* 回登入編號；失敗或超過 8 秒回空字串。用另外的 app 名字，不會動到老師在同一台瀏覽器的 Google 登入 */
function signIn(app){const go=new Promise((ok,no)=>{const a=app.auth(),stop=a.onAuthStateChanged(u=>{stop();u?ok(u):a.signInAnonymously().then(r=>ok(r.user),no);},no);}).then(u=>u.uid);
 return Promise.race([go,new Promise(ok=>setTimeout(()=>ok(''),8000))]).catch(()=>'');}
const blank=(sid,seat,cid)=>({sid,seat,cid,mode:'c',cur:'lobby',d:'[]',done:0,stars:0,miss:0,t:0,notes:0});
const slow=p=>Promise.race([p,new Promise(ok=>setTimeout(()=>ok({st:'err'}),10000))]);
/* 坐一個座號：先試「只換平板、進度不動」，沒有這一格才新增。回 {st:'ok',v:那一格的內容}、{st:'taken'}（別台正在用）、{st:'err'}（網路或額度） */
function claimFs(db,sid,seat,cid){const r=db.collection('nmth_live').doc(sid+'_'+seat),at=()=>firebase.firestore.FieldValue.serverTimestamp();
 return slow(r.update({cid,cur:'lobby',at:at()}).catch(e=>{if(!denied(e)&&!(e&&e.code==='not-found'))throw e;return r.set(Object.assign(blank(sid,seat,cid),{at:at()}));})
  .then(()=>r.get()).then(d=>({st:'ok',v:d.data()||null}),e=>({st:denied(e)?'taken':'err'})));}
function claimRt(rt,sid,seat,cid){if(!rt)return Promise.resolve({st:'err'});const r=rt.ref('cl_live/'+sid+'/'+seat),at=firebase.database.ServerValue.TIMESTAMP;
 return slow(r.once('value').then(s=>s.exists()?s.val():null,()=>undefined)
  .then(v=>v===null?r.set(Object.assign(blank(sid,seat,cid),{at})):r.update({cid,cur:'lobby',at}))
  .then(()=>r.once('value')).then(s=>({st:'ok',v:s.val()}),e=>({st:denied(e)?'taken':'err'})));}
return {signIn,denied,claimFs,claimRt};
})();
