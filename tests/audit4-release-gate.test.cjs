const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const ui=fs.readFileSync(path.join(__dirname,'../assets/baseball/bb-ui.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../baseball.html'),'utf8');
const gate=ui.match(/const onlineDev = [\s\S]*?const onlineCtrl = [^\n]+;/)[0];
function tryGate(hostname,search){let calls=0; const root={location:{hostname,search},BBOnline:{createController(){calls++;return {};}}};let result=vm.runInNewContext(gate+'\nBoolean(onlineCtrl)',{root,URLSearchParams});return [result,calls];}
test('Public and preview origins never construct online controller, even with opt-in',()=>{for(const host of ['geo.twranger.com','twranger.github.io','app.local','preview.example.com']){assert.deepEqual(tryGate(host,''),[false,0]);assert.deepEqual(tryGate(host,'?bbOnlineDev=1'),[false,0]);}});
test('Local development requires explicit opt-in',()=>{for(const host of ['localhost','127.0.0.1','[::1]']){assert.deepEqual(tryGate(host,''),[false,0]);assert.deepEqual(tryGate(host,'?bbOnlineDev=1'),[true,1]);}});
test('Online button starts disabled and offline manager binding is outside the network gate (source checks)',()=>{assert.match(html,/<button[^>]*id="bbOnlineBtn"[^>]*\bdisabled\b/);assert.match(ui,/}\s*\/\/ 球隊經理不依賴線上連線。\s*\{\s*\/\/ 球隊經理養成與輪值介面/);assert.match(ui,/}\s*if \(onlineCtrl\) \{\s*if \(\$\('bbOnlineCloseBtn'\)\)/);});
