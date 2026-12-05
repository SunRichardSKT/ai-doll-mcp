#pragma once
static const char SETUP_PAGE[] PROGMEM=R"HTML(<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<title>给娃娃联网</title>
<style>
:root{color-scheme:light;--bg:#f3f1e9;--card:#fffefa;--input:#fff;--ink:#213c31;--muted:#50665b;--accent:#285b46;--hover:#204c3a;--button-text:#fff;--line:#cad5ca;--field-line:#879b8e;--wash:#e7efe7;--error:#95372a;--warn:#f5eee0;--warn-text:#674b20}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,sans-serif}
main{max-width:520px;margin:auto;padding:max(25px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.brand{margin:0 0 20px;font-size:.875rem;font-weight:700;letter-spacing:.06em}
.steps{display:flex;list-style:none;margin:0 0 18px;padding:0;gap:10px}
.steps li{flex:1;min-width:0;border-top:3px solid var(--line);padding:7px 0 0;color:var(--muted);font-size:.8125rem}
.steps li[aria-current=step]{border-color:var(--accent);color:var(--ink);font-weight:750}
.steps li.done{border-color:var(--accent)}
.card{padding:clamp(20px,5vw,32px);background:var(--card);border:1px solid var(--line);border-radius:20px}
h1{margin:0;font-size:clamp(1.55rem,6vw,1.9rem);line-height:1.28;letter-spacing:-.025em}
p{margin:0;overflow-wrap:anywhere}
.lead{color:var(--muted);margin:8px 0 22px}
.field{margin:0 0 16px;min-width:0}
label{display:block;font-weight:650;font-size:.9375rem;margin:0 0 6px}
input:not([type=checkbox]),select{display:block;width:100%;min-height:48px;padding:10px 12px;color:var(--ink);background:var(--input);border:1px solid var(--field-line);border-radius:10px;font:inherit}
input[aria-invalid=true],select[aria-invalid=true]{border-color:var(--error)}
input::placeholder{color:var(--muted);opacity:1}
.toggle{display:flex;align-items:center;gap:8px;min-height:44px;margin:2px 0 0;font-size:.875rem;font-weight:500}
.toggle input{margin:0;inline-size:16px;block-size:16px;accent-color:var(--accent)}
.primary,.link,summary{font:inherit;cursor:pointer;touch-action:manipulation}
.primary{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;border:1px solid transparent;border-radius:11px;padding:10px 12px;font-weight:680;background:var(--accent);color:var(--button-text);text-align:center;text-decoration:none}
.primary:not(:disabled):hover{background:var(--hover)}
.primary:disabled{background:var(--wash);color:var(--muted);cursor:default}
.link,.alt-link,summary{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.link{border:0;background:transparent;padding:8px 0;min-height:44px;font-size:.875rem;text-align:left}
.link:disabled{color:var(--muted);cursor:default}
.actions{display:flex;flex-wrap:wrap;column-gap:18px;margin:4px 0 0}
:focus-visible{outline:3px solid var(--field-line);outline-offset:3px}
h1:focus{outline:0}
.hint,.error{margin-top:7px;font-size:.875rem;color:var(--muted)}
.error{color:var(--error);margin:0 0 12px}
.hint:empty,.error:empty{display:none}
.statusbox{border-radius:12px;padding:12px 14px;background:var(--wash);margin:0 0 18px;color:var(--ink);font-size:.9375rem}
.statusbox.warning{background:var(--warn);color:var(--warn-text)}
.statusbox strong{display:block;overflow-wrap:anywhere}
.signal{border-radius:50%;width:40px;height:40px;margin:0 0 15px;background:var(--wash);display:grid;place-items:center;color:var(--accent)}
.signal::before{content:"";display:block}
.signal.waiting::before{width:16px;height:16px;border:2px solid var(--field-line);border-top-color:var(--accent);border-radius:50%;animation:spin 1s linear infinite}
.signal.complete::before{width:13px;height:7px;border:solid currentColor;border-width:0 0 2px 2px;transform:translateY(-2px) rotate(-45deg)}
@keyframes spin{to{transform:rotate(1turn)}}
@media(prefers-reduced-motion:reduce){.signal.waiting::before{animation:none}}
details{margin-top:14px;font-size:.875rem}
summary{padding:9px 0;min-height:44px;width:fit-content}
.alt-link{display:inline-flex;align-items:center;min-height:44px}
#entry{font-size:.8125rem}
.hotspot-panel{margin-top:12px;padding:8px 14px 12px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.hotspot-panel label{display:flex;align-items:center;justify-content:space-between;min-height:44px;margin:0;gap:12px;cursor:pointer}
.hotspot-panel p{margin:0}
.hotspot-switch{appearance:none;flex:none;width:42px;height:24px;margin:0;border:1px solid var(--field-line);border-radius:20px;background:var(--wash);padding:3px;cursor:pointer}
.hotspot-switch::before{content:"";display:block;width:16px;height:16px;border-radius:50%;background:var(--muted)}
.hotspot-switch:checked{background:var(--accent);border-color:var(--accent)}
.hotspot-switch:checked::before{transform:translateX(18px);background:var(--button-text)}
.hotspot-switch:disabled{opacity:.65;cursor:default}
footer{margin-top:10px;font-size:.875rem}
@media(prefers-color-scheme:dark){
 :root{color-scheme:dark;--bg:#141c18;--card:#1e2a23;--input:#162019;--ink:#edf3ed;--muted:#bbcdc1;--accent:#a9d7b8;--hover:#c2e8cc;--button-text:#163222;--line:#42564a;--field-line:#88a090;--wash:#293e32;--error:#ffb6a8;--warn:#403625;--warn-text:#f1d6a7}
}
</style>
</head>
<body>
<main>
 <p class="brand">共感娃娃 · 配网</p>
 <ol class="steps" aria-label="配网进度">
  <li aria-current="step">1. 选网络</li>
  <li>2. 连接</li>
  <li>3. 完成</li>
 </ol>
 <div class="card">
  <section id="loading">
   <h1 tabindex="-1">正在读取设备</h1>
   <p class="hint" role="status">请保持连接娃娃热点。</p>
  </section>
  <section id="problem" hidden>
   <h1 tabindex="-1">暂时无法读取设备</h1>
   <p class="lead" id="loadError" role="alert"></p>
   <button class="primary" id="reload" type="button">重新读取设备</button>
  </section>
  <section id="choose" hidden>
   <h1 tabindex="-1">连接家庭 Wi-Fi</h1>
   <p class="lead">选择娃娃平时使用的 2.4 GHz 网络。</p>
   <p class="error" id="networkError" role="status"></p>
   <form id="wifiForm" novalidate>
    <div class="field">
     <div id="networkList">
      <label for="networks">家庭 Wi-Fi</label>
      <select id="networks" aria-describedby="scanHint" disabled><option value="">正在查找附近的 Wi-Fi…</option></select>
     </div>
     <div id="manualNetwork" hidden>
      <label for="ssid">Wi-Fi 名称</label>
      <input id="ssid" maxlength="32" autocomplete="off" placeholder="输入家庭 Wi-Fi 名称">
     </div>
     <p class="hint" id="scanHint" role="status"></p>
     <div class="actions">
      <button class="link" id="toggleManual" type="button">手动输入网络</button>
      <button class="link" id="scan" type="button">重新查找</button>
     </div>
    </div>
    <div class="field" id="passwordField" hidden>
     <label for="password">Wi-Fi 密码</label>
     <input id="password" type="password" maxlength="63" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="formError">
     <label class="toggle"><input id="showPassword" type="checkbox">显示密码</label>
    </div>
    <p class="error" id="formError" role="alert"></p>
    <button class="primary" id="join" type="submit" disabled>连接 Wi-Fi</button>
   </form>
  </section>
  <section id="connecting" hidden>
   <span class="signal waiting" aria-hidden="true"></span>
   <h1 tabindex="-1">正在连接 Wi-Fi</h1>
   <p class="lead" id="waitHint"></p>
   <div class="statusbox" id="waitBox">
    <strong id="target"></strong>
    <p id="joinResult" role="status"></p>
   </div>
   <button class="primary" id="checkWifi" type="button" hidden>检查连接状态</button>
   <button class="link" id="editWifi" type="button" hidden>修改 Wi-Fi</button>
  </section>
  <section id="complete" hidden>
   <span class="signal complete" aria-hidden="true"></span>
   <h1 tabindex="-1">娃娃已联网</h1>
   <p class="lead" id="nextHint" role="status"></p>
   <div class="statusbox">已连接<strong id="connectedNetwork"></strong></div>
   <p class="error" id="exitError" role="alert"></p>
   <button class="primary" id="finishWifi" type="button" hidden>完成并退出热点</button>
   <a class="primary" id="openDevice" hidden>打开设备设置</a>
   <details id="entryOptions" hidden>
    <summary>备用设备入口</summary>
    <a class="alt-link" id="openFixed" hidden>使用设备固定名称</a>
    <div><button class="link" id="copyEntry" type="button">复制设备入口</button></div>
    <input id="entry" readonly aria-label="设备入口" hidden>
    <p class="hint" id="copyNote" role="status"></p>
   </details>
   <button class="link" id="changeWifi" type="button">更换 Wi-Fi</button>
  </section>
 </div>
 <div class="hotspot-panel" id="hotspotPanel" hidden>
  <label for="keepHotspot">热点常开<input class="hotspot-switch" id="keepHotspot" type="checkbox" role="switch" aria-describedby="hotspotHelp" disabled></label>
  <p class="hint" id="hotspotHelp">开启后，配网完成和重启后都会保留娃娃热点。</p>
  <p class="error" id="hotspotError" role="alert"></p>
 </div>
 <footer id="advancedFooter" hidden><a class="alt-link" id="advanced" href="/settings">设备设置</a></footer>
</main>
<script src="/wifi-feedback.js"></script>
<script>
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.slice(1));
const operit=params.get('client')==='operit',fromHotspot=location.hostname==='192.168.4.1';
const supplied=fragment.get('setup_token'),expected=fragment.get('device_id');
const steps=Array.from(document.querySelectorAll('.steps li'));
const panes={loading:0,problem:0,choose:0,connecting:1,complete:2};
let view='loading',token='',identity=null,lastStatus=null,pending=null;
let polling=false,offline=false,scanning=false,manual=false,changing=false,justConnected=false,hotspotExit=false,networks=[];
let hotspotSaving=false;
if(supplied)history.replaceState(null,'',location.pathname+location.search);

function show(name,focus=false){
 const changed=view!==name;
 if(changed){
  $(view).hidden=true;$(name).hidden=false;view=name;
  steps.forEach((step,i)=>{
   if(i===panes[name])step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
   step.classList.toggle('done',i<panes[name]);
  });
 }
 $('advancedFooter').hidden=name!=='choose'||operit;
 renderHotspotSwitch();
 if(changed&&focus)$(name).querySelector('h1').focus();
}

async function api(path,data){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
 try{
  const r=await fetch(path,{method:data?'POST':'GET',cache:'no-store',
   headers:{'Content-Type':'application/json','X-Setup-Token':path==='/api/identity'?'':token},
   body:data?JSON.stringify(data):undefined,signal:controller.signal});
  if(r.status===401||r.status===403)throw Error(fromHotspot?
   '请长按娃娃 BOOT 约 3 秒后松开，再重新读取设备。':'请从已配对的客户端打开设备。');
  const result=await r.json();
  if(!r.ok||result.error)throw Error(result.error||'操作未完成');
  return result;
 }finally{clearTimeout(timer);}
}

function entry(host){
 const hash=new URLSearchParams({setup_token:token,device_id:identity.device_id});
 return 'http://'+host+'/setup?next=settings#'+hash;
}
function settingsEntry(){return '/settings#setup_token='+encodeURIComponent(token);}

function renderHotspotSwitch(){
 const enabled=lastStatus?.setup_hotspot_always_on;
 $('hotspotPanel').hidden=typeof enabled!=='boolean'||(view!=='choose'&&view!=='complete')||hotspotExit;
 $('keepHotspot').disabled=hotspotSaving||offline;
 if(!hotspotSaving)$('keepHotspot').checked=enabled===true;
}

function renderComplete(status){
 const ip=/^(\d{1,3}\.){3}\d{1,3}$/.test(status.ip||'')&&status.ip!=='0.0.0.0'?status.ip:null;
 const hostname=/^ai-doll-[a-f0-9]{12}\.local$/.test(status.hostname||'')?status.hostname:null;
 const primary=ip||hostname;
 const stayOnHotspot=fromHotspot&&status.setup_hotspot_always_on===true&&!offline;
 const canFinish=fromHotspot&&!operit&&!stayOnHotspot&&status.config_ap_open&&primary&&!offline&&!hotspotExit;
 $('connectedNetwork').textContent=status.ssid||'家庭 Wi-Fi';
 const hint=operit?'请在 Operit 上方点「返回向导并检查联网」，然后按提示切换手机网络。':
  stayOnHotspot?'热点会继续开启，你可以直接打开设备设置。':
  canFinish?'点下方按钮关闭临时热点，手机会尝试回到已保存的 Wi-Fi。':
  fromHotspot?'手机会尝试自动回连。若未切回，请在手机的 Wi-Fi 设置中选择下方网络。':'你现在可以打开设备设置。';
 if($('nextHint').textContent!==hint)$('nextHint').textContent=hint;
 $('finishWifi').hidden=!canFinish;
 $('changeWifi').hidden=offline||operit||justConnected||hotspotExit;
 if(!operit){
  $('openDevice').href=fromHotspot&&!stayOnHotspot&&primary?entry(primary):settingsEntry();
  $('openDevice').hidden=!!canFinish||(fromHotspot&&!stayOnHotspot&&!primary);
  const alternate=stayOnHotspot?primary:(hostname!==primary?hostname:null);
  $('openFixed').hidden=!alternate;
  $('openFixed').textContent=stayOnHotspot?'从家庭 Wi-Fi 打开设备':'使用设备固定名称';
  if(alternate)$('openFixed').href=entry(alternate);
  $('entryOptions').hidden=!primary;
  if(primary)$('entry').value=entry(hostname||ip);
 }
 show('complete',view==='connecting');
}

function renderWait(){
 const delayed=Date.now()-pending.started>=30000;
 const canCheck=offline||pending.uncertain||delayed;
 const message=pending.saving?'正在保存 Wi-Fi 信息…':
  offline?(fromHotspot?'暂时读不到设备。请确认手机仍连着娃娃热点，再检查。':'暂时读不到设备。请确认手机和娃娃在同一个 Wi-Fi，再检查。'):
  pending.uncertain?'暂未确认保存结果。请先检查连接状态。':
  delayed?'连接时间较长。可以继续等待，或核对 Wi-Fi 名称和密码。':
  lastStatus?.wifi_associated&&lastStatus.ssid===pending.ssid?'已连上路由器，正在获取网络地址。':
  '娃娃正在尝试连接。';
 $('waitHint').textContent=fromHotspot?'先保持手机连接娃娃热点，页面会自动检查。':'页面会自动检查连接状态。';
 $('target').textContent=pending.ssid;
 if($('joinResult').textContent!==message)$('joinResult').textContent=message;
 $('waitBox').classList.toggle('warning',canCheck&&!pending.saving);
 $('checkWifi').hidden=!canCheck||pending.saving;
 $('editWifi').hidden=!canCheck||pending.saving;
 show('connecting',view==='choose');
}

function updateForm(){
 const ssid=manual?$('ssid').value:$('networks').value;
 const security=manual?undefined:networks.find(network=>network.ssid===ssid)?.secure;
 const open=security===false;
 $('passwordField').hidden=!ssid||open;
 $('join').disabled=!ssid||scanning||offline;
 return {ssid,password:open?'':$('password').value,secured:security===true};
}
function clearFormError(){
 $('formError').textContent='';
 for(const id of ['networks','ssid','password'])$(id).removeAttribute('aria-invalid');
}
function clearPassword(){
 $('password').value='';$('password').type='password';$('showPassword').checked=false;
}
function setManual(value,focus=false){
 manual=value;
 $('networkList').hidden=manual;$('manualNetwork').hidden=!manual;
 $('toggleManual').textContent=manual?'从列表选择':'手动输入网络';
 clearPassword();clearFormError();updateForm();
 if(focus)(manual?$('ssid'):$('networks')).focus();
}

async function scan(){
 if(scanning)return;
 scanning=true;$('scan').disabled=true;$('networks').disabled=true;
 $('scanHint').textContent=networks.length||manual?'正在查找附近的 Wi-Fi…':'';
 updateForm();
 try{
  const previous=$('networks').value;
  networks=await scanWifiNetworks(api);
  $('networks').replaceChildren(new Option('选择一个网络',''),
   ...networks.map(network=>new Option(network.ssid+(network.secure===false?' · 无密码':''),network.ssid)));
  if(networks.some(network=>network.ssid===previous))$('networks').value=previous;
  $('scanHint').textContent=networks.length?'':'没有找到网络。你可以手动输入名称。';
 }catch(error){
  $('scanHint').textContent='暂时无法查找网络。可以重试或手动输入名称。';
 }finally{
  scanning=false;$('scan').disabled=false;$('networks').disabled=!networks.length;
  if(!networks.length&&!manual)setManual(true);else updateForm();
 }
}
function choose(focus=false){
 show('choose',focus);
 if(!networks.length&&!scanning)void scan();
}

function observe(status){
 lastStatus=status;offline=false;
 if($('networkError').textContent){$('networkError').textContent='';updateForm();}
 if(pending){
  if(!pending.saving&&wifiConnectedTo(status,pending.ssid)){
   pending=null;changing=false;justConnected=true;clearPassword();renderComplete(status);
  }else renderWait();
 }else if(!changing&&wifiConnectedTo(status))renderComplete(status);
 else if(view!=='choose')choose(view==='problem');
 else renderHotspotSwitch();
}
async function refresh(){
 if(!identity||polling||hotspotExit||document.hidden)return;
 polling=true;
 try{observe(await api('/api/status'));}
 catch(error){
  offline=true;
  if(pending)renderWait();
  else if(view==='complete')renderComplete(lastStatus);
  else if(view==='choose'){
   $('networkError').textContent=fromHotspot?'连接暂时中断。请确认手机仍连着娃娃热点。':'连接暂时中断。请检查手机当前的 Wi-Fi。';
   updateForm();renderHotspotSwitch();
  }
  else{
   $('loadError').textContent=error.name==='AbortError'||error instanceof TypeError?'请确认手机已连接娃娃热点。':error.message;
   show('problem');
  }
 }finally{polling=false;}
}

$('scan').onclick=()=>void scan();
$('toggleManual').onclick=()=>setManual(!manual,true);
$('networks').onchange=()=>{clearPassword();clearFormError();updateForm();};
$('ssid').oninput=()=>{clearFormError();updateForm();};
$('password').oninput=clearFormError;
$('showPassword').onchange=()=>{$('password').type=$('showPassword').checked?'text':'password';};
$('reload').onclick=initialize;
$('keepHotspot').onchange=async()=>{
 hotspotSaving=true;
 renderHotspotSwitch();
 $('hotspotError').textContent='';
 try{
  const result=await api('/api/hotspot',{action:'always_on',enabled:$('keepHotspot').checked});
  if(fromHotspot&&result.setup_hotspot_always_on===false&&result.setup_remaining_sec===0&&wifiConnectedTo(lastStatus))hotspotExit=true;
  observe({...lastStatus,...result});
 }catch(error){
  $('hotspotError').textContent='暂未确认热点设置。请稍后重试。';
 }finally{
  hotspotSaving=false;
  renderHotspotSwitch();
 }
};
$('checkWifi').onclick=async()=>{
 $('checkWifi').disabled=true;
 try{await refresh();}finally{$('checkWifi').disabled=false;}
};
$('finishWifi').onclick=async()=>{
 const button=$('finishWifi');
 if(button.hidden||button.disabled)return;
 button.disabled=true;
 button.textContent='正在关闭热点…';
 $('exitError').textContent='';
 try{
  await api('/api/hotspot',{action:'close',after_wifi:true});
  hotspotExit=true;
  renderComplete(lastStatus);
  $('openDevice').focus();
 }catch(error){
  $('exitError').textContent='暂未确认热点关闭。你可以重试，或在手机设置里手动切换 Wi-Fi。';
  await refresh();
  if(lastStatus?.setup_hotspot_always_on)$('exitError').textContent='';
 }finally{
  button.disabled=false;
  button.textContent='完成并退出热点';
 }
};
function edit(){
 changing=true;pending=null;choose(true);
}
$('editWifi').onclick=edit;
$('changeWifi').onclick=edit;
$('wifiForm').onsubmit=async event=>{
 event.preventDefault();
 if(pending||view!=='choose'||scanning||offline)return;
 const {ssid,password,secured}=updateForm();
 const invalid=wifiInputError(ssid,password)||(secured&&!password?{field:'password',message:'请输入此网络的 Wi-Fi 密码。'}:null);
 if(invalid){
  const field=$(invalid.field==='ssid'&&!manual?'networks':invalid.field);
  $('formError').textContent=invalid.message;field.setAttribute('aria-invalid','true');field.focus();return;
 }
 pending={ssid,started:Date.now(),saving:true,uncertain:false};
 offline=false;renderWait();
 try{await api('/api/wifi',{ssid,password});clearPassword();}
 catch(error){pending.uncertain=true;}
 finally{pending.saving=false;renderWait();}
 await refresh();
};
$('copyEntry').onclick=async()=>{
 const input=$('entry');
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(input.value);
  else{
   input.hidden=false;input.select();
   if(!document.execCommand('copy'))throw Error();
   $('copyEntry').focus();input.hidden=true;
  }
  $('copyNote').textContent='设备入口已复制，仅供自己使用。';
 }catch(error){
  input.hidden=false;input.select();$('copyNote').textContent='请长按复制这个设备入口。';
 }
};

async function initialize(){
 show('loading');identity=null;
 try{
  const device=await api('/api/identity');
  if(expected&&expected!==device.device_id)throw Error('这个入口对应另一台设备，请从配对客户端重新打开。');
  const savedId=sessionStorage.getItem('aidoll_wifi_device');
  token=supplied||(savedId===device.device_id?sessionStorage.getItem('aidoll_wifi_token'):'')||'';
  const cfg=await api('/api/setup');
  token=cfg.token;identity=device;
  sessionStorage.setItem('aidoll_wifi_device',device.device_id);
  sessionStorage.setItem('aidoll_wifi_token',token);
  $('advanced').href=settingsEntry();
  if(!fromHotspot&&!operit&&params.get('next')==='settings'){location.replace(settingsEntry());return;}
  await refresh();
 }catch(error){
  $('loadError').textContent=error.name==='AbortError'||error instanceof TypeError?'请连接娃娃热点后重试。':error.message;
  show('problem');
 }
}
void initialize();
setInterval(refresh,2500);
document.addEventListener('visibilitychange',refresh);
</script>
</body>
</html>)HTML";

