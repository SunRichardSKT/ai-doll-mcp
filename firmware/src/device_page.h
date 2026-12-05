#pragma once
static const char PAGE[] PROGMEM=R"HTML(<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>共感娃娃设置</title>
<style>body{font:16px system-ui;background:#f3f1e9;color:#263e33;max-width:820px;margin:24px auto;padding:16px}section{background:white;padding:22px;border-radius:16px;margin:16px 0}input,select,button{font:inherit;box-sizing:border-box;padding:10px;margin:6px 0;border:1px solid #bdcbc0;border-radius:8px;width:100%}input[type=checkbox]{width:auto}button{background:#2b6249;color:white;cursor:pointer}button:disabled{opacity:.5}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}small{color:#63736a}pre,code{white-space:pre-wrap;overflow-wrap:anywhere}#error{color:#a1372a}li{margin:10px 0}a{color:#2b6249}body{box-sizing:border-box;padding-top:max(22px,env(safe-area-inset-top));padding-bottom:max(24px,env(safe-area-inset-bottom));padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}button,input:not([type=checkbox]),select,a.action{min-height:48px}button{touch-action:manipulation}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #839f8d;outline-offset:2px}#scanHint,#joinResult{line-height:1.65;overflow-wrap:anywhere}#joinResult:not(:empty){padding:14px;border:1px solid #b7c8bd;border-radius:12px;background:#e8f0e9}#joinResult[data-tone=warning],#scanHint[data-tone=warning]{color:#705315}#joinResult[data-tone=error],#scanHint[data-tone=error]{color:#a1372a}#joinResult[data-tone=success],#scanHint[data-tone=success]{color:#245d3e}button.secondary{background:transparent;color:#2b6249}#wifiForm:focus-within{padding-bottom:min(30vh,300px)}@media(prefers-color-scheme:dark){body{background:#131b17;color:#edf3ee}section{background:#202c25}input,select{background:#142019;color:#edf3ee;border-color:#65776b}small{color:#becfc2}a,button.secondary{color:#a5d5b6}#joinResult:not(:empty){background:#25382b;border-color:#65776b}#joinResult[data-tone=warning],#scanHint[data-tone=warning]{color:#f0d48d}#joinResult[data-tone=error],#scanHint[data-tone=error],#error{color:#ffb7ae}#joinResult[data-tone=success],#scanHint[data-tone=success]{color:#b1e0c2}}</style>
<h1>共感娃娃 · 设置</h1><p id="state">读取设备状态…</p><p>设备局域网 IP：<a id="deviceIP">未连接</a>（手机与设备需在同一家庭网络）</p><p>固定连接名：<a id="deviceName">等待读取</a>（同一家庭网络支持 .local 解析时可用，IP 改变后名称不变）</p><p id="error" role="alert"></p>
<p><a id="firmwareUpdateNotice" href="#firmwareUpdate" hidden></a></p>
<section><h2>配网热点</h2><p id="hotspotStatus" role="status"></p><label><input id="keepHotspot" type="checkbox" role="switch" disabled>热点常开（重启后保持）</label><button id="openHotspot">临时开启热点（10分钟）</button><button id="closeHotspot">立即关闭热点</button><input id="hotspotPassword" type="password" maxlength="63" placeholder="可选热点密码，8～63字节"><button id="saveHotspotPassword">保存下次热点密码</button><button id="clearHotspotPassword">下次热点不设密码</button><small>临时热点最长10分钟，新配网成功后约90秒关闭。长按 BOOT 约3秒可开启配网或重新授权。热点密码与网页登录密码分别保存；忘记热点密码可通过USB重设。</small></section><section><h2>Wi-Fi 配网</h2><p id="setupNote"></p><button id="scan">扫描附近 Wi-Fi</button><select id="networks"><option value="">请选择网络</option></select><small id="scanHint">只支持 2.4 GHz；隐藏网络可手动填写。</small><input id="ssid" maxlength="32" placeholder="Wi-Fi 名称"><input id="password" type="password" maxlength="63" placeholder="Wi-Fi 密码（开放网络留空）"><button id="join">保存并连接</button><p id="joinResult" role="status" aria-live="polite"></p><button id="checkWifi" type="button" class="secondary" hidden>检查连接状态</button><small>联网尝试和配网阶段都可能闪烁，请以页面状态和家庭 IP 确认联网；联网且热点关闭时常亮，热点开启时快闪。运行中长按 BOOT 约 3 秒重新配网。</small></section>
<section><h2>连接 Operit 手机</h2><p>在 Operit 的 AI Doll 面板点「连接娃娃」，按向导连接设备。也可用二维码、连接码或文件导入。</p><button id="showOperitPairing" disabled>获取 Operit 连接</button><p id="operitHelp" role="status"></p><div id="operitPairing"></div></section>
<section><h2>传感器端口</h2><p>按主板上的 J 编号找插口。选类型、填写位置名称，接好后选“已接入”，再保存此端口。</p><div id="parts" class="grid"></div><details id="channelTools"><summary>高级端口管理</summary><button id="addChannel">添加模拟通道</button><button id="saveParts">保存全部端口</button></details><p id="partResult" role="status"></p></section>
<section><h2>模拟输入</h2><p id="sensorMode"></p><select id="channel"></select><label id="inputUnit">压力原始值</label><input id="pressure" type="number" value="3200" aria-label="模拟输入值"><button id="press">发送模拟输入（压力 5 秒释放）</button><button id="release">释放当前压力通道</button><details><summary>原始采样数据</summary><label><input id="physical" type="checkbox">已接好传感器，启用真实输入</label><button id="sensors">应用输入开关</button><pre id="raw"></pre></details><pre id="values"></pre><pre id="result"></pre></section>
<section><h2>震动输出测试</h2><select id="vibrationChannel" aria-label="震动通道"></select><label>强度（%）<input id="intensity" type="number" min="0" max="100" value="40"></label><label>持续时间（ms，最长 5000）<input id="duration" type="number" min="1" max="5000" value="500"></label><button id="vibrate">发送震动命令</button><button id="stopVibration">立即停止</button><label><input id="outputEnabled" type="checkbox">已确认电机驱动／LED限流电阻，允许真实 PWM 输出</label><button id="saveOutput">应用输出开关</button><small>仅模拟接口会记录命令，不驱动硬件。真实输出上电、重启和保存通道配置后均关闭；超时自动停止。日志表示命令，不表示实际电机反馈。</small></section>
<section><h2>直连服务器</h2><p>从接收服务器管理页复制连接配置，在这里粘贴并保存。配置生效后，娃娃会将记录上传到这台服务器。</p><textarea id="serverPairing" rows="3" aria-label="服务器连接配置" placeholder="粘贴服务器生成的连接配置" style="font:inherit;width:100%;box-sizing:border-box;padding:10px;resize:vertical"></textarea><details><summary>手动设置、关闭直传或配置证书</summary><input id="serverURL" placeholder="https://doll.example.com" aria-label="服务器地址"><input id="serverToken" type="password" placeholder="服务器生成的设备连接令牌（已保存可留空）" aria-label="服务器设备令牌"><label><input id="serverEnabled" type="checkbox">启用设备直连服务器</label><br><label><input id="serverLocalHTTP" type="checkbox">本地测试：允许局域网 IP 的 HTTP</label><details><summary>自有根证书（可选）</summary><label><input id="serverUseCA" type="checkbox">使用自有根证书（关闭后恢复固件证书包）</label><textarea id="serverCA" rows="5" placeholder="PEM 根证书；普通可信 HTTPS 留空" style="width:100%;box-sizing:border-box"></textarea><small>证书和主机名校验保持开启。新证书在保存后生效。</small></details></details><button id="saveServer" disabled>保存服务器连接</button><p id="serverStatus" role="status"></p><button id="checkServer" class="secondary">检查上传状态</button><small>直传启用后，请停止电脑采集与 Operit 的设备直连自动同步。使用服务器连接继续查询记录；前端绑定互动目标后可触发回复。</small></section>
<section><h2>设置页登录保护</h2><p>默认免登录。可按需开启账号密码保护；此开关不改变 Wi-Fi 密码和 MCP 配对令牌。</p><label><input id="adminAuth" type="checkbox">要求账号密码登录</label><input id="adminUser" maxlength="32" autocomplete="username" placeholder="账号（字母、数字、下划线或短横线）"><input id="adminPass" type="password" maxlength="64" autocomplete="new-password" placeholder="设置密码（8～64 字节，已设置可留空）"><button id="saveAdminAuth">保存登录设置</button><p id="adminAuthStatus" role="status"></p><small>开启后重新登录。忘记密码时，长按 BOOT 进入配网热点，在热点设置页关闭保护或重设密码。</small></section><section><h2>MCP 设置</h2><label><input id="enabled" type="checkbox">允许设备局域网 MCP</label><button id="saveMcp">保存 MCP 开关</button><p>设备端点：<code id="endpoint"></code></p><details><summary>查看 MCP 令牌</summary><p>Bearer Token：<code id="token"></code></p></details><small>电脑模式由 Companion 保存长期历史；直连模式由你部署的服务器保存。设备令牌与服务器连接令牌不同。</small></section>
<section><h2>离线记录状态</h2><p id="storageStatus"></p><small>Flash 最多缓存 256 条事件。电脑成功保存后才确认清除；满后覆盖最早记录并累计提示。设备重启后尚未校时的记录不能断言属于今天。补传仅记录事件，不执行旧震动命令。</small></section>
<style>.channel-card{border:1px solid #dce3db;padding:12px;border-radius:10px}.channel-card textarea{width:100%;box-sizing:border-box}.channel-card input[type=checkbox]{width:auto}</style>
<section id="firmwareUpdate"><h2>无线固件升级</h2>
<p>当前版本 <strong id="firmwareVersion">等待读取</strong></p>
<button id="checkFirmwareVersion" type="button" class="secondary" disabled>检查更新</button>
<p id="firmwareVersionResult" role="status">设备连上家庭网络后可检查更新。</p>
<p><a id="firmwareRelease" target="_blank" rel="noopener noreferrer" hidden>查看 GitHub 发布页</a></p>
<p>在家庭局域网中升级。开启登录保护时请先登录。选择同一固件包中的两份文件，设备会校验芯片型号、文件大小和 SHA-256。</p>
<label>应用固件 firmware.bin<input id="otaFile" type="file" accept=".bin"></label><label>清单 FLASH_MANIFEST.json<input id="otaManifest" type="file" accept=".json"></label><button id="upgradeFirmware">检查并安装固件</button>
<progress id="otaProgress" max="100" value="0" hidden style="width:100%"></progress><p id="otaResult" role="status"></p>
<small>升级时请保持供电。此时设备会暂停触摸采样并关闭震动输出。上传取消或超时会保留原固件。新固件稳定运行约 30 秒后确认启动。无法开机或配网时可用 USB 修复。请使用可信来源的固件。</small></section>
<script src="/wifi-feedback.js"></script><script src="/channel-editor.js"></script><script src="/pairing.js"></script><script src="/ota-manager.js"></script><script>
let cfg={token:sessionStorage.getItem("aidoll_setup_token")||""},polling=false,lastDeviceStatus=null;const $=id=>document.getElementById(id);
const supplied=new URLSearchParams(location.hash.slice(1)).get('setup_token');if(supplied){cfg.token=supplied;sessionStorage.setItem('aidoll_setup_token',supplied);history.replaceState(null,'',location.pathname+location.search);}
async function api(path,data,allowDiagnostic=false){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);try{const r=await fetch(path,{method:data?'POST':'GET',signal:controller.signal,headers:{'Content-Type':'application/json','X-Setup-Token':cfg.token||''},body:data?JSON.stringify(data):undefined});const raw=await r.text();let d;try{d=JSON.parse(raw)}catch(e){throw Error('设备暂时不可用，请检查供电和网络后刷新当前页面；192.168.4.1 仅在连接娃娃热点时可用。')}if(!r.ok||(d.error&&!allowDiagnostic))throw Error(typeof d.error==='string'?d.error:JSON.stringify(d.error||d));return d}finally{clearTimeout(timer)}}
async function tool(name,args={}){const r=await api('/api/tool',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});return JSON.parse(r.result.content[0].text)}
function bind(id,fn){$(id).onclick=async()=>{$(id).disabled=true;try{$('error').textContent='';await fn()}catch(e){$('error').textContent=e.message}finally{$(id).disabled=false}}}
const wifiFeedback=createWifiFeedback(api,s=>{wifiFeedback.observe(s);});
function renderHotspot(s){
 const always=s.setup_hotspot_always_on===true,apOpen=s.config_ap_open;
 if(!hotspotSaving)$('keepHotspot').checked=always;
 $('keepHotspot').disabled=typeof s.setup_hotspot_always_on!=='boolean'||hotspotSaving;
 $('hotspotStatus').textContent=always?(apOpen?'热点常开已开启':'热点常开已开启，正在启动热点。'):
  apOpen?'热点剩余 '+s.setup_remaining_sec+' 秒':'热点已关闭';
 $('closeHotspot').disabled=!apOpen&&!always;
 $('closeHotspot').textContent=always?'关闭常开与热点':'立即关闭热点';
 $('openHotspot').disabled=always||location.hostname==='192.168.4.1';
 $('setupNote').textContent=apOpen?(always?'常开热点 ':'临时热点 ')+s.ap_ssid+'，配网地址 http://192.168.4.1/setup。':'配置热点已关闭；可在这里修改网络。';
}
let hotspotSaving=false;
function renderOperitAccess(s){
 const reason=s.remote_server?.enabled?'设备正在直传，请到服务器管理页获取 Operit 连接。':
  !s.wifi_connected?'娃娃连上家庭 Wi-Fi 后可生成连接。':!cfg.enabled?'开启设备 MCP 后可生成连接。':'';
 $('showOperitPairing').disabled=!!reason;
 if($('operitHelp').textContent!==reason)$('operitHelp').textContent=reason;
 if(reason)$('operitPairing').replaceChildren();
}
async function status(){const s=await api('/api/status');lastDeviceStatus=s;
window.dispatchEvent(new CustomEvent('aidoll:device-status',{detail:s}));
wifiFeedback.observe(s);renderOperitAccess(s);$('deviceName').textContent=s.hostname||'当前固件未提供';if(s.hostname)$('deviceName').href='http://'+s.hostname+'/#setup_token='+encodeURIComponent(cfg.token);const validIP=s.wifi_connected&&s.ip&&s.ip!=='0.0.0.0';$('deviceIP').textContent=validIP?s.ip:'未连接';if(validIP)$('deviceIP').href='http://'+s.ip+'/#setup_token='+encodeURIComponent(cfg.token);else $('deviceIP').removeAttribute('href');$('state').textContent=s.wifi_connected?'已联网：'+s.ssid+' · '+s.ip:'网络状态：'+s.network_mode;renderHotspot(s);$('endpoint').textContent='http://'+(s.wifi_connected?s.ip:s.ap_ip)+'/mcp';const es=s.event_storage;$('storageStatus').textContent=(es.available?'缓存可用':'缓存不可用：'+es.error)+' · 待补传 '+es.pending_records+'/'+es.max_records+' · 覆盖 '+es.lost_records+' · 损坏 '+es.corrupt_records+' · 写入失败 '+es.write_failures_since_boot+' · '+(es.clock_synced?'已校时':'尚未校时');$('sensorMode').textContent=s.sensor_mode==='sensor'?'真实输入采样已启用':'真实输入当前未采样，请核对各端口的关闭／模拟／已接入状态'}
async function parts(){await loadChannels()}
$('networks').onchange=()=>{$('ssid').value=$('networks').value};
bind('openHotspot',async()=>{await api('/api/hotspot',{action:'open'});await status()});
$('closeHotspot').onclick=async()=>{
 $('closeHotspot').disabled=true;$('error').textContent='';
 try{
  await api('/api/hotspot',{action:'close'});
  lastDeviceStatus={...lastDeviceStatus,config_ap_open:false,setup_hotspot_always_on:false};
  renderHotspot(lastDeviceStatus);$('hotspotStatus').textContent='已安排关闭热点。';
 }catch(e){$('error').textContent=e.message;renderHotspot(lastDeviceStatus);}
};
$('keepHotspot').onchange=async()=>{
 const enabled=$('keepHotspot').checked;
 hotspotSaving=true;$('keepHotspot').disabled=true;$('error').textContent='';
 try{const result=await api('/api/hotspot',{action:'always_on',enabled});lastDeviceStatus={...lastDeviceStatus,...result};}
 catch(e){$('error').textContent=e.message;}
 finally{hotspotSaving=false;renderHotspot(lastDeviceStatus);}
};
bind('saveHotspotPassword',async()=>{const p=$('hotspotPassword').value;if(new TextEncoder().encode(p).length<8)throw Error('请输入8～63字节热点密码');await api('/api/hotspot',{action:'password',password:p});$('hotspotPassword').value='';$('hotspotStatus').textContent='密码已保存，下次开启生效。'});
bind('clearHotspotPassword',async()=>{await api('/api/hotspot',{action:'password',password:''});$('hotspotStatus').textContent='下次热点不设密码，仍限时开放。'});
bind('saveAdminAuth',async()=>{const enabled=$('adminAuth').checked;await api('/api/security',{enabled,username:$('adminUser').value,password:$('adminPass').value});$('adminPass').value='';$('adminAuthStatus').textContent=enabled?'已开启，请使用设置的账号密码重新登录':'已关闭，无需登录';if(enabled)location.reload()});
bind('saveParts',async()=>{await saveChannelEditor();$('physical').checked=false;$('outputEnabled').checked=false;await status()});
bind('press',async()=>{$('result').textContent=JSON.stringify(await simulateSelected(),null,2)});
bind('release',async()=>{await tool('simulate_channel_input',{channel:Number($('channel').value),value:0,unit:'adc_raw'})});
bind('sensors',async()=>{await tool('set_input_enabled',{enabled:$('physical').checked});await status()});
bind('saveOutput',async()=>{await tool('set_output_enabled',{enabled:$('outputEnabled').checked,external_driver_confirmed:$('outputEnabled').checked});await status()});
bind('vibrate',async()=>{$('result').textContent=JSON.stringify(await runVibration(),null,2)});bind('stopVibration',async()=>{await runVibration(0)});$('channel').onchange=inputTypeChanged;
bind('showOperitPairing',async()=>{await status();AIDollPairing.render($('operitPairing'),AIDollPairing.deviceConnection(lastDeviceStatus,cfg))});
bind('saveMcp',async()=>{await api('/api/mcp',{enabled:$('enabled').checked});cfg.enabled=$('enabled').checked;await status();$('result').textContent='设备 MCP 开关已保存'});
async function serverState(fill=false){const d=await api('/api/uplink',undefined,true);if(fill){$('serverURL').value=d.server_url||'';$('serverEnabled').checked=d.enabled;$('serverLocalHTTP').checked=d.local_http;$('serverUseCA').checked=d.custom_ca_saved;$('serverToken').placeholder=d.token_saved?'已保存；留空保留':'设备连接令牌'}$('serverStatus').textContent=!d.enabled?'未启用服务器上传；可由电脑采集器或 Operit 手机直接读取':d.connected?'设备已直连服务器；HTTP '+d.last_http_status:d.error?'等待连接：'+d.error:'正在连接服务器…'}
let serverLoaded=false;
async function refreshServer(){
 try{await serverState(!serverLoaded);serverLoaded=true;$('saveServer').disabled=false}
 catch(error){$('serverStatus').textContent=error.message}
}
$('saveServer').onclick=async()=>{
 const button=$('saveServer'), pairing=$('serverPairing'), pasted=pairing.value.trim();
 button.disabled=true;
 try{
  const d={enabled:$('serverEnabled').checked,server_url:$('serverURL').value.trim(),device_token:$('serverToken').value.trim(),local_http:$('serverLocalHTTP').checked};
  if(pasted){
   let entry;
   try{entry=JSON.parse(pasted)}catch{}
   if(typeof entry?.server_url!=='string'||!entry.server_url.trim()||typeof entry.device_token!=='string'||!entry.device_token.trim())throw Error('请粘贴服务器生成的完整连接配置。');
   d.enabled=true;
   d.server_url=entry.server_url.trim();
   d.device_token=entry.device_token.trim();
   d.local_http=d.server_url.startsWith('http://');
  }
  if(!$('serverUseCA').checked)d.root_ca='';
  else if($('serverCA').value.trim())d.root_ca=$('serverCA').value.trim();
  $('serverStatus').textContent='正在保存服务器连接…';
  await api('/api/uplink',d);
  pairing.value='';
  $('serverToken').value='';
  $('serverCA').value='';
  await serverState(true);
 }catch(error){$('serverStatus').textContent=error.message}
 finally{button.disabled=false}
};
$('checkServer').onclick=refreshServer;
refreshServer();
(async()=>{try{cfg=await api('/api/setup');sessionStorage.setItem('aidoll_setup_token',cfg.token);$('token').textContent=cfg.token;$('adminAuth').checked=cfg.auth_enabled;$('adminUser').value=cfg.admin_user||'admin';$('adminAuthStatus').textContent=cfg.auth_enabled?'已开启登录保护':'免登录，保护已关闭';$('enabled').checked=cfg.enabled;await parts();const v=await updateChannelReadings();$('physical').checked=v.physical_inputs_enabled;$('outputEnabled').checked=v.physical_outputs_enabled;await status()}catch(e){$('error').textContent=e.message}setInterval(async()=>{if(polling)return;polling=true;try{await status()}catch(e){window.dispatchEvent(new CustomEvent('aidoll:device-status'));wifiFeedback.disconnected();$('state').textContent='连接已中断。如刚配网成功，请切回家庭网络访问设备。';$('deviceIP').textContent='尚未确认（连接中断）';$('deviceIP').removeAttribute('href');$('endpoint').textContent='连接中断，请重新确认设备地址'}finally{polling=false}},2500)})();
</script></html>)HTML";
