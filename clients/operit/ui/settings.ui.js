// Native Operit settings. Writes only follow explicit user actions.
async function Screen(ctx) {
 const UI=ctx.UI,colors=ctx.MaterialTheme?.colorScheme||{};
 const [page,setPage]=ctx.useState('page','home'),[message,setMessage]=ctx.useState('message','首次连接后绑定原聊天，之后从这里开关陪伴。');
 const [busy,setBusy]=ctx.useState('busy',false),[loaded,setLoaded]=ctx.useState('loaded',false);
 const [savedState,setState]=ctx.useState('status',{}),[savedPanel,setPanel]=ctx.useState('panel',{});
 let state=savedState,panel=savedPanel;
 const [duration,setDuration]=ctx.useState('duration',60),[continuous,setContinuous]=ctx.useState('continuous',false);
 const [manualAddress,setManualAddress]=ctx.useState('manualAddress',false),[host,setHost]=ctx.useState('deviceHost','');
 const [computerHost,setComputerHost]=ctx.useState('computerHost',''),[token,setToken]=ctx.useState('deviceToken','');
 const [advanced,setAdvanced]=ctx.useState('advanced',false),[developer,setDeveloper]=ctx.useState('developer',false);
 const [chats,setChats]=ctx.useState('chats',[]),[candidate,setCandidate]=ctx.useState('candidate',null);
 const [names,setNames]=ctx.useState('names',{}),[personaText,setPersonaText]=ctx.useState('personaText','');
 const [replyPrompt,setReplyPrompt]=ctx.useState('replyPrompt','');
 const [comboName,setComboName]=ctx.useState('comboName','拥抱'),[comboPorts,setComboPorts]=ctx.useState('comboPorts',[]);
 const [waitText,setWaitText]=ctx.useState('responseWait','1');
 const [historyDate,setHistoryDate]=ctx.useState('historyDate',''),[history,setHistory]=ctx.useState('history',{events:[]});
 const [diagnostic,setDiagnostic]=ctx.useState('diagnostic',''),[webUrl,setWebUrl]=ctx.useState('webUrl','');
 const [pairingDraft,setPairingDraft]=ctx.useState('pairingDraft',null),[connectionCode,setConnectionCode]=ctx.useState('connectionCode','');
 const [webReturn,setWebReturn]=ctx.useState('webReturn','device'),[qrReady,setQrReady]=ctx.useState('qrReady',false);
 const qrRun=ctx.useRef('qrRun',0),pairRun=ctx.useRef('pairRun',0),operation=ctx.useRef('operation',0);
 const [pairStep,setPairStep]=ctx.useState('pairStep',1);
 const [hotspotExitAttempt,setHotspotExitAttempt]=ctx.useState('hotspotExitAttempt','');
 const qrController=page==='qr'&&typeof ctx.createWebViewController==='function'?ctx.createWebViewController('ai-doll-pairing-qr'):null;
 async function call(name,params={}) {
  let r=await ctx.callTool('ai_doll_companion:'+name,params);
  if(r?.success===false)throw Error(r.error||r.message||'操作未完成');
  if(r?.data!==undefined&&!r.configured&&!r.saved)r=r.data;
  if(typeof r==='string'){try{r=JSON.parse(r);}catch(_){throw Error(r);}}
  return r;
 }
 async function action(fn){if(busy)return;const run=++operation.current;setBusy(true);try{await fn();}catch(e){if(run===operation.current)setMessage(String(e.message||e));}finally{if(run===operation.current)setBusy(false);}}
 const text=(value,extra={})=>UI.Text({text:value,color:colors.onSurface,fontSize:14,...extra});
 const title=value=>text(value,{fontSize:20,fontWeight:'bold'});
 const note=value=>text(value,{color:colors.onSurfaceVariant,fontSize:13});
 const button=(label,fn,enabled=true)=>UI.Button({text:label,enabled:!busy&&enabled,onClick:()=>action(fn),fillMaxWidth:true});
 const back=(label,value)=>UI.Button({text:label,enabled:true,fillMaxWidth:true,onClick:()=>go(value)});
 const row=children=>UI.Row({spacing:8,fillMaxWidth:true,verticalAlignment:'CenterVertically'},children);
 const card=(heading,children)=>UI.Card({containerColor:colors.surfaceContainer,contentColor:colors.onSurface,fillMaxWidth:true},[
  UI.Column({padding:16,spacing:10,fillMaxWidth:true},[title(heading),...children])]);
 async function refresh(withPanel=true,live=true){
  if(live&&state.configured)setState({...state,connection_state:'checking'});
  const s=await call('status',{refresh:live&&!withPanel});state=s;
  setPairingDraft(s.pairing||null);
  if(s.panel){panel=s.panel;setPanel(panel);}
  if(s.configured&&withPanel){panel=await call('get_panel');setPanel(panel);s.connection_state=panel.overview?.online?'online':'device_offline';}
  setState(s);setDuration(s.duration_sec||60);setContinuous(!!s.continuous);setWaitText(String(s.response_wait_sec??1));
  if(s.storage_recovery)setMessage(s.storage_recovery);
  setComputerHost(s.connection?.computer_host||'');
  if(s.connection?.device_host)setHost(s.connection.device_host);
  setPersonaText(panel.persona||'');setReplyPrompt(s.reply_prompt||'');return s;
 }
 async function onEnter(){
  // Operit dispatches the root onLoad once for each opened page instance.
  try{await refresh(false,true);}catch(e){setMessage(String(e.message||e));}
 }
 if(!loaded){try{await refresh(false,false);}catch(e){setMessage(String(e.message||e));}setLoaded(true);}
 async function go(value){
  pairRun.current++;operation.current++;setBusy(false);
  if(page==='qr'&&value!=='qr'){qrRun.current++;await require('../core/qr.js').cancel(qrController);setQrReady(false);}
  if(value==='qr')setQrReady(false);
  setPage(value);
  if(['body','persona','device'].includes(value))await refresh();
  else if(['home','settings'].includes(value))await refresh(false,true);
 }
 async function loadHistory(append=false,date=historyDate){
  date=append?(history.filter_date||''):date.trim().replace(/－/g,'-');
  if(!append&&date!=='unknown')setHistoryDate(date);
  setPage('history');
  const previous=append?history:{events:[]};setHistory({...previous,loading:true,error:null});
  try{const r=await call('view_history',{...(date?{date}:{}),after:append?history.next_cursor||0:0,limit:50});
   setHistory({...r,filter_date:date,events:[...previous.events,...r.events],loading:false});
  }catch(e){setHistory({...previous,loading:false,error:String(e.message||e)});throw e;}
 }
 const phases={scheduled:'等待手机启动',running:'正在陪伴',handoff:'正在续接',completed:'本次已结束',expired:'手机未及时启动，等待恢复',
  interrupted:'手机任务已暂停',failed:'需要检查连接',stopped:'已关闭',stopping:'停止待核对'};
 const source={device:'电脑采集',simulation:'电脑模拟',server:'服务器直传',phone:'手机直连'};
 const active=state.job?.kind==='interaction'&&['scheduled','running','handoff'].includes(state.job?.phase),on=active||!!state.continuous_enabled;
 const feedbackState=state.job?.kind==='interaction'?(phases[state.job.phase]||'尚未开启'):(on?'等待互动任务启动':'已关闭');
 const ports=panel.channels||[];
 async function toggle(enabled){
  if(!enabled){const r=await call('set_experience',{enabled:false});await refresh(false);setMessage(r.message||'已关闭触摸主动回复。');return;}
  await call('set_experience',{enabled:true,continuous,duration_sec:duration});
  const r=await call('schedule',{kind:'interaction'});await refresh(false);
  setMessage(r.message+(continuous?' 常开会自动续接，直到你关闭。':''));
 }
 async function stopTasks(){const r=await call('stop');await refresh(false);setMessage(r.message);}
 async function pickConnection(){
  const r=await ctx.openFilePicker({picker:'document',mimeTypes:['application/json'],allowMultiple:false});
  if(r?.cancelled)return;if(!r?.files?.[0]?.path)throw Error('文件选择器未提供可读文件。');
  const saved=await call('setup',{connection_file:r.files[0].path});await refresh();setMessage('连接已保存：'+saved.label+'。请选择原聊天。');
 }
 function openWifiSetup(){
  setWebReturn('pairing');setWebUrl('http://192.168.4.1/setup?client=operit');setPage('web');
 }
 async function readHotspot(openSetup=false){
  const run=++pairRun.current;setMessage('正在读取热点设备、核对身份和联网状态……');
  const candidate=await call('read_hotspot_pairing');if(run!==pairRun.current)return;
  setPairingDraft(candidate);setPairStep(candidate.step);setHotspotExitAttempt('');
  if(candidate.step===2&&openSetup){setMessage('');openWifiSetup();return;}
  setPage('pairing');
  setMessage(candidate.connected_to_home?'':'娃娃还在联网。可稍等片刻，或返回配网页检查。');
 }
 async function finishPairing(exitHotspot=false){
  const run=++pairRun.current;
  if(exitHotspot)setHotspotExitAttempt(pairingDraft.candidate_id);
  setMessage(exitHotspot?'正在退出临时热点，等待手机回连并核对设备……':'正在核对家庭网络中的设备……');
  const saved=await call('finish_pairing',{candidate_id:pairingDraft.candidate_id,...(exitHotspot?{exit_hotspot:true}:{})});
  if(run!==pairRun.current)return;
  setPairingDraft(null);const current=await refresh(false,false);if(run!==pairRun.current)return;
  setPage('paired');setMessage('已连接 '+saved.label+'。自动同步记录'+(current.sync_paused?'保持暂停':current.auto_sync_enabled?'已开启':'保持关闭')+'；触摸主动回复保持原有选择，首次连接默认关闭。');
 }
 async function returnFromSetup(){
  setPage('pairing');setPairStep(2);
  const run=pairRun.current+1;
  try{await readHotspot();}catch(e){if(run===pairRun.current)setMessage('暂未取得家庭地址。若仍连接娃娃热点，请等待联网或修改网络；若已切回家庭网络，可直接尝试核对。 '+e.message);}
 }
 function resumePairing(){setMessage('');setPairStep(pairingDraft&&!pairingDraft.expired?pairingDraft.step:1);return go('pairing');}
 async function importCode(code=connectionCode){
  const saved=await call('import_connection_code',{connection_code:code});setConnectionCode('');await refresh(false);setPage('home');
  setMessage('连接已保存：'+saved.label+'。选择原聊天即可陪伴，不需要发送测试消息。');
 }
 async function scanImage(picker){
  const run=++qrRun.current;
  const selected=await ctx.openFilePicker({picker,allowMultiple:false});if(selected?.cancelled)return;
  if(run!==qrRun.current)return;
  const file=selected?.files?.[0];if(!file?.path)throw Error('未取得二维码图片，请重新选择。');
  const code=await require('../core/qr.js').decode(qrController,file.path,{cancelled:()=>run!==qrRun.current});
  if(run!==qrRun.current)return;
  await importCode(code);
 }
 async function setRecordSync(enabled){const result=await call('set_record_sync',{enabled});await refresh(false);setMessage(result.message|| (enabled?'已开启自动同步记录。':'已停止自动同步记录。'));}
 async function syncNow(){const result=await call('sync_now');await refresh(false);setMessage(result.message||'本次记录同步已完成。');}
 async function check(){
  const r=await call('check_connection');await refresh(false,false);
  setMessage('连接、原聊天、存储和工作流检查通过。设备'+(r.overview.online?'在线。':'当前离线，需检查供电与网络。')+
   ' 可以直接开启陪伴；发送诊断消息仅用于排查。');
 }
 async function chooseDuration(c,seconds){
  await call('set_experience',{continuous:c,...(seconds?{duration_sec:seconds}:{})});setContinuous(c);if(seconds)setDuration(seconds);
  setMessage(c?'已选择常开，开启后自动续接，直到关闭。':'已选择限时，下次开启生效。');
 }
 async function touchTest(){setMessage('请现在按压已接入的传感器，正在等待真实输入……');const r=await call('test_sensor');setMessage(r.message);await refresh();}
 if(page==='web')return UI.Column({fillMaxSize:true,spacing:8},[
  ...(webReturn==='pairing'?[button('返回向导并检查联网',returnFromSetup),back('退出配网，稍后继续','home')]:[back('返回 AI Doll 设置',webReturn)]),
  UI.WebView({url:webUrl,javaScriptEnabled:true,allowFileAccess:false,allowContentAccess:false,fillMaxWidth:true,weight:1})]);
 if(page==='qr')return UI.Column({fillMaxSize:true,padding:16,spacing:10,background:colors.background},[
  title('读取连接二维码'),note('可拍摄设置页显示的二维码，也可选择本手机保存的二维码图片。'),
  UI.Button({text:'取消并返回连接',enabled:true,fillMaxWidth:true,onClick:async()=>{qrRun.current++;await require('../core/qr.js').cancel(qrController);setQrReady(false);setPage('connection');setBusy(false);}}),
  ...(qrController?[
   UI.WebView({key:'ai-doll-qr-reader',controller:qrController,html:require('../core/qr.js').html(),baseUrl:'https://aidoll.invalid/',
    javaScriptEnabled:true,allowFileAccess:false,allowContentAccess:false,onPageFinished:()=>setQrReady(true),fillMaxWidth:true,weight:1}),
   button('拍照读取二维码',()=>scanImage('camera'),qrReady),button('从相册选择二维码',()=>scanImage('image'),qrReady)
  ]:[note('当前 Operit 没有提供本地二维码页面控制器。请改用热点读取、连接文件。')]),
  text(message)
 ]);
 let content=[];
 if(page==='home')content=[
  card('连接与聊天',[
   text(state.configured?'✓ 已保存连接':'请先连接设备或导入电脑／服务器连接'),
   ...(pairingDraft?[button(pairingDraft.expired?'上次设置已过期，重新连接':'继续上次设置 · '+pairingDraft.label,resumePairing)]:
    !state.configured?[button('连接娃娃',resumePairing)]:[]),
   ...(!state.configured?[button('其他连接方式',()=>go('connection_other'))]:[]),
   ...(state.configured&&['unreachable','device_offline','stale','checking'].includes(state.connection_state)?[note('正在重连已保存的设备；地址变化时会核对固定名称。'),button('重试连接',()=>refresh(false,true)),button('找回设备',resumePairing)]:[]),
   text(state.chat?'回复到：'+state.chat.title:'尚未选择原聊天'),
   ...(!state.chat?[button('选择原聊天',()=>go('chat'))]:[]),
   note('保存连接并绑定聊天后即可开启。进入面板自动检查连接，不会向聊天发送测试消息。'),
   button('一键检查',check),button('发送诊断消息（可选）',()=>go('tests'))
  ]),
  card('原聊天陪伴',[
   text('回复到：'+(state.chat?.title||'尚未绑定聊天')),text('人设：'+(panel.preferences?.persona_source==='doll'?'娃娃人设':'跟随当前聊天')),
   row([text('触摸主动回复',{weight:1,fontSize:17}),UI.Switch({checked:on,enabled:!busy&&(on||!!state.configured&&!!state.chat),onCheckedChange:v=>action(()=>toggle(v))})]),
   text(feedbackState+(state.continuous_enabled?' · 常开已启用':'')),
   ...(state.queued_touches?[note('上一条回复进行中，'+state.queued_touches+'次触摸正在排队，随后合并回应。')]:[]),
   note(continuous?'常开：不设自动结束时间，可随时关闭。':'限时：'+(duration===900?'15分钟':'1分钟')+'，到期结束。'),
   button('触摸合并：停止按压后 '+(state.response_wait_sec??1)+' 秒',()=>go('batching')),
   button('陪伴方式：'+(continuous?'常开':duration===900?'15分钟':'1分钟测试'),()=>go('duration')),
   ...(state.uncertain_delivery?[note('上次发送结果待核对，已暂停继续发送。'),button('核对原聊天的发送结果',()=>go('recovery'))]:[]),
   button('刷新状态',()=>refresh())
  ]),
  ...(state.connection?.mode==='phone'?[card('历史同步',[
   row([text('自动同步记录',{weight:1,fontSize:17}),UI.Switch({checked:!!state.auto_sync_enabled&&!state.sync_paused,enabled:!busy,onCheckedChange:v=>action(()=>setRecordSync(v))})]),
   text(state.sync_paused?'同步已暂停':state.auto_sync_enabled?'自动同步已开启':'自动同步已关闭'),
   note('待补传 '+(state.sync_state?.pending_records??'待检查')+' 条 · '+(state.sync_state?.last_sync?'上次同步 '+new Date(state.sync_state.last_sync*1000).toLocaleString():'尚未同步')),
   ...(state.sync_state?.lease_owner?[note('主归档端：'+({phone:'本手机',computer:'电脑采集',server:'直传服务器'}[state.sync_state.lease_owner]||'其他采集端'))]:[]),
   ...(state.sync_state?.compatibility_copy_only?[note('旧固件兼容：仅复制记录，不清空设备缓存。完整补传需要配套固件的归档租约。')]:[]),
   ...(state.sync_state?.last_error?[note('同步提示：'+state.sync_state.last_error)]:[]),
   ...((state.sync_state?.lost_records||state.sync_state?.corrupt_records||state.sync_state?.write_failures_since_boot)?[note('设备缓存覆盖 '+(state.sync_state.lost_records||0)+' · 损坏 '+(state.sync_state.corrupt_records||0)+' · 写失败 '+(state.sync_state.write_failures_since_boot||0))]:[]),
   button('立即同步记录',syncNow),note('关闭触摸主动回复仍可同步。手机暂停 Operit 时同步也会暂停，恢复后只补设备尚保留的记录。')
  ])]:[]),
  card('常用操作',[button('试摸一下',touchTest),
   button('身体与传感器 · '+ports.filter(c=>c.mode==='connected').length+' 路已接入',()=>go('body')),
   button('查看互动记录',()=>loadHistory())])
 ];
 else if(page==='settings')content=[card('设置',[
  button('身体与传感器',()=>go('body')),button('人设与反馈',()=>go('persona')),button('对话窗口绑定',()=>go('chat')),
  button('设备与连接',()=>go('connection')),button('触摸合并与等待',()=>go('batching')),button('一键检查',check),button('测试与帮助',()=>go('tests')),
  row([text('开发者选项',{weight:1}),UI.Switch({checked:developer,enabled:!busy,onCheckedChange:v=>setDeveloper(v)})]),
  ...(developer?[button('进入开发者工具',()=>go('developer'))]:[])
 ])];
 else if(page==='duration')content=[card('陪伴方式',[
  button('常开，直到我关闭',()=>chooseDuration(true)),button('15 分钟陪伴',()=>chooseDuration(false,900)),button('1 分钟测试',()=>chooseDuration(false,60)),
  note('常开自动续接后台任务，不必反复开始。手机暂停Operit时会中断，恢复任务会继续检查，不补发过期触摸。')
 ])];
 else if(page==='batching')content=[card('触摸合并与等待',[
  note('每次按压都会保存。AI正在思考时继续收集；回复完成后，将之后的多次触摸合并到下一条回应。'),
  UI.TextField({label:'停止按压后等待（秒）',value:waitText,singleLine:true,onValueChange:setWaitText}),
  button('保存等待时间',async()=>{if(!waitText.trim())throw Error('请输入0～30秒。');const r=await call('set_experience',{response_wait_sec:Number(waitText)});setState({...state,response_wait_sec:r.response_wait_sec});setMessage('已保存，运行中的任务会在几秒内使用新设置。');}),
  note('默认1秒，可设0～30秒，支持小数。0为立即触发；大于0时等待松开并安静相应时间。连续按压只合并回复，不删除触摸记录。')
 ])];
 else if(page==='history')content=[
  card('互动记录',[
   UI.TextField({label:'日期（可选，YYYY-MM-DD）',value:historyDate,singleLine:true,onValueChange:setHistoryDate}),
   button('按日期查询',()=>loadHistory(false)),button('查看近期记录',async()=>{setHistoryDate('');await loadHistory(false,'');}),
   ...(state.connection?.mode==='phone'?[button('查看时间未确认的记录',()=>loadHistory(false,'unknown'))]:[]),
   note(history.loading?'正在读取记录……':history.error?'读取失败：'+history.error:history.events.length?'已显示'+history.events.length+'条记录。':'没有找到记录；可换日期查询。'),
   ...(history.scope==='recent_index'?[note('当前为手机近期索引。按日期查询可读取已经归档的记录，设备离线也可查看。')]:[])
  ]),
  ...history.events.map((e,i)=>card((e.body_part||'未命名部位')+' · '+({start:'按下',end:'松开',summary:'持续按压',wet:'感应片湿润',dry:'感应片干燥',wipe:'擦眼泪',sample:'采样',baseline:'温度基线',fault:'探头异常'}[e.phase]||e.sensor_type||'事件'),[
   text(Number.isFinite(e.at)?new Date(e.at*1000).toLocaleString():'时间未确认'),
   note('CH'+(e.channel??'?')+' · '+(e.source==='simulation'?'模拟测试':e.source==='sensor'?'真实传感器':e.source||'来源未知')+
    (Number.isFinite(e.duration_ms)?' · 持续 '+(e.duration_ms/1000).toFixed(2)+' 秒':''))
  ])),
  ...(history.has_more?[button('加载下一页',()=>loadHistory(true))]:[])
 ];
 else if(page==='body')content=[
  card('身体与传感器',[note('“已接入”是内核保存的安装状态。修改保留校准与其他端口。'),
   ...(!panel.port_writes?[note('当前固件不支持直接修改端口三态。可先打开设备设置，或升级固件后在此操作。')]:[]),
   button('刷新端口与读数',()=>refresh()),button('打开设备设置',()=>go('device'))]),
  card('扩展传感器回复',[note('默认只保存记录。允许回复后仍需开启主动回复并绑定聊天；生成期间的事件继续排队。开关打开和姿态初始样本不另行回应。'),
   ...[['temperature_enabled','温度变化'],['wetness_enabled','擦眼泪'],['motion_enabled','朝向变化与摇晃'],['switch_enabled','开关闭合']].map(([key,label])=>button(label+' · '+(panel.input_policy?.[key]?'允许回复':'只记录'),async()=>{await call('set_sensor_rules',{[key]:!panel.input_policy?.[key]});await refresh();setMessage('扩展回复规则已保存。');})),note('温度默认相差1℃才回应；第一条样本建立基线，不是体温或发热判断。')]),
  card('多个部位组合',[note('选择至少两个压力部位，1.5秒内按下且同时保持，按你设置的名称提供给 AI。例如前胸＋后背＝拥抱。'),
   ...(panel.preferences?.body_combinations||[]).map(r=>row([text(r.name+'：'+r.channels.map(c=>ports.find(p=>p.channel===c)?.name||'CH'+c).join('＋')),button('删除',async()=>{await call('set_sensor_rules',{body_combinations:panel.preferences.body_combinations.filter(x=>x.name!==r.name)});await refresh();})])),
   UI.TextField({label:'动作名称',value:comboName,singleLine:true,onValueChange:setComboName}),
   ...ports.filter(c=>c.type==='pressure'&&c.mode!=='off').map(c=>button((comboPorts.includes(c.channel)?'✓ ':'')+'CH'+c.channel+' · '+c.name,()=>{setComboPorts(comboPorts.includes(c.channel)?comboPorts.filter(x=>x!==c.channel):[...comboPorts,c.channel]);})),
   button('保存组合',async()=>{await call('set_sensor_rules',{body_combinations:[...(panel.preferences?.body_combinations||[]),{name:comboName,channels:comboPorts,window_ms:1500}]});setComboPorts([]);await refresh();setMessage('部位组合已保存。');},comboPorts.length>=2),note('修改组合可先删除再添加。原始按压记录与校准保留。')]),
  ...ports.filter(c=>c.direction!=='output'&&!['vibration','light'].includes(c.type)).map(c=>{
   const v=(panel.overview?.values||[]).find(x=>x.channel===c.channel);
   return card('CH'+c.channel+(c.mux_port!==undefined?' · J'+(c.mux_port+1):'')+' · '+({off:'关闭',simulation:'模拟',connected:'已接入'}[c.mode]||'待核对'),[
    UI.TextField({label:'对应部位',value:names[c.channel]??c.name,singleLine:true,onValueChange:value=>setNames({...names,[c.channel]:value})}),
    button('保存 CH'+c.channel+' 部位',async()=>{await call('update_port',{channel:c.channel,name:names[c.channel]??c.name});await refresh();setMessage('部位已保存，旧历史名称保持原样。');},panel.port_writes),
    ...[['off','关闭'],['connected','已接入'],['simulation','模拟（开发者）']].map(([m,label])=>button((c.mode===m?'✓ ':'')+label,
     async()=>{await call('update_port',{channel:c.channel,mode:m});await refresh();setMessage('CH'+c.channel+' 已设为'+label+'，重启后保留。');},
     panel.port_writes&&(m!=='simulation'||developer))),
    note(c.mode==='off'?'不采样、不触发回复。':c.mode==='simulation'?'只接受明确标记的模拟测试。':v?.quality==='ok'?'当前读数：'+v.value+' '+v.unit:'等待有效读数；扩展硬件与参数从设备设置配置。')
   ]);
  })
 ];
 else if(page==='persona')content=[card('触摸反馈的人设',[
  button((panel.preferences?.persona_source!=='doll'?'✓ ':'')+'跟随当前聊天（默认）',async()=>{await call('set_persona_source',{source:'chat'});await refresh();setMessage('触摸反馈跟随当前聊天人设。');}),
  UI.TextField({label:'娃娃人设',value:personaText,minLines:4,maxLines:10,singleLine:false,onValueChange:setPersonaText}),
  button('保存并使用娃娃人设',async()=>{if(!personaText.trim())throw Error('请先填写娃娃人设。');await call('set_persona_source',{source:'doll',text:personaText});await refresh();setMessage('娃娃人设已保存，仅用于身体互动反馈。');}),
  note('沿用原模型与话题，不改写原聊天的设置。不同连接各自保存娃娃人设。')
 ]),card('触摸回应方式',[
  UI.TextField({label:'触摸回应提示词',value:replyPrompt,minLines:4,maxLines:12,singleLine:false,onValueChange:setReplyPrompt}),
  note('可设置语气、长短、是否提及触摸次数，以及连续触摸的回应方式。只影响本机 Operit 后续的触摸反馈，不修改原聊天人设。'),
  button('保存回应方式',async()=>{await call('set_experience',{reply_prompt:replyPrompt});await refresh(false,false);setMessage('回应方式已保存，用于后续触摸反馈。');}),
  button('恢复默认回应方式',async()=>{await call('set_experience',{reply_prompt:''});await refresh(false,false);setMessage('已恢复默认回应方式。');})
 ])];
 else if(page==='chat')content=[card('回复到哪个聊天',[
  text('当前：'+(state.chat?.title||'尚未绑定')),
  button('选择已有聊天',async()=>{const r=await call('list_chats');setChats((r.chats||[]).map(c=>({...c,isCurrent:c.id===r.currentChatId})));setCandidate(null);setMessage('选择聊天标题后确认绑定。');}),
  ...chats.map(c=>button((c.isCurrent?'当前 · ':'')+(c.title||'未命名聊天'),async()=>setCandidate(c))),
  ...(candidate?[button('确认绑定：'+candidate.title,async()=>{await call('bind_chat',{chat_id:candidate.id});setChats([]);setCandidate(null);await refresh(false);setMessage('已绑定，可直接回陪伴首页开启；发送诊断为可选。');})]:[]),
  note('确认绑定后即可回陪伴页开启主动回复。发送自检在“测试与帮助”。')
 ])];
 else if(page==='pairing'){
  const canExit=pairingDraft?.can_exit_hotspot&&hotspotExitAttempt!==pairingDraft.candidate_id;
  const family=pairingDraft?.home_ssid?'「'+pairingDraft.home_ssid+'」':'娃娃所在的家庭 Wi-Fi';
  const headings=['连接娃娃热点','配置家庭 Wi-Fi','完成连接'];
  return UI.LazyColumn({key:'ai-doll-pairing',padding:16,spacing:12,fillMaxSize:true,background:colors.background},[
   card(headings[pairStep-1],[
    note('连接娃娃 · 第 '+pairStep+' 步／共 3 步'),
    ...(pairStep>1&&pairingDraft?[text(pairingDraft.label)]:[]),
    ...(pairStep===1?[
     note('到手机 Wi-Fi 设置连接娃娃热点。看到「没有互联网」时，选择保持连接。'),
     note('找不到热点时，长按娃娃 BOOT 约 3 秒后松开。'),
     button('已连接热点，读取设备',()=>readHotspot(true))
    ]:pairStep===2?[
     note('让娃娃连接家里的 2.4 GHz Wi-Fi。看到已联网后，点击配网页上方的「返回向导并检查联网」。'),
     button('打开家庭 Wi-Fi 配网页',openWifiSetup),
     ...(pairingDraft?.hostname?[button('已切回家庭 Wi-Fi，检查连接',()=>finishPairing())]:[])
    ]:[
     note(canExit?'娃娃已连接 '+family+'。退出临时热点后，手机会尝试自动回连。':
      (pairingDraft?.hotspot_always_on?'娃娃热点会继续开启。':'')+'请在手机设置切回 '+family+'，再检查连接。'),
     ...(canExit&&pairingDraft.hotspot_recovery_sec?[note('若 '+pairingDraft.hotspot_recovery_sec+' 秒内还未配对，娃娃会重新开启临时热点。')]:[]),
     button(canExit?'退出热点并完成连接':'检查并完成连接',()=>finishPairing(!!canExit),!!pairingDraft&&!pairingDraft.expired),
     ...(!canExit?[button('重新读取娃娃热点',async()=>{setPairStep(1);setMessage('');})]:[])
    ]),
    ...(message?[text(message)]:[])
   ]),
   ...(pairStep===1?[back('其他连接方式','connection_other')]:[]),
   back('退出向导，稍后继续','home')
  ]);
 }
 else if(page==='paired')content=[card('连接完成',[
  note('可以先查看记录，也可以选择聊天后开启触摸回复。'),
  button('选择聊天，开启触摸回复',()=>go('chat')),button('先查看记录',()=>loadHistory()),button('进入陪伴首页',()=>go('home'))
 ])];
 else if(page==='connection')content=[card('设备与连接',[
  text(state.connection?.label||'尚未保存连接'),
  button(pairingDraft&&!pairingDraft.expired?'继续上次设置':'连接娃娃／找回设备',resumePairing),
  button('其他连接方式',()=>go('connection_other')),button('设备状态与设置网页',()=>go('device'))
 ])];
 else if(page==='connection_other')content=[card('其他连接方式',[
  button('使用热点配对向导',resumePairing),
  button(manualAddress?'收起手动连接':'手动填写设备地址',async()=>setManualAddress(!manualAddress)),
  ...(manualAddress?[
   UI.TextField({label:'设备家庭 IP',value:host,placeholder:'IP 或设备设置页的固定 .local 名称',singleLine:true,onValueChange:setHost}),
   note('新版固件保存固定的 .local 连接名；家庭 IP 变化后优先按这个名称重连。手机无法解析时仍可填写当前 IP。'),
   button('连接家庭设备',async()=>{const r=await call('setup_device',{host,token:token||undefined});setToken('');await refresh();setMessage('已连接 '+r.label);}),
   button('高级：设备开启了登录保护',async()=>setAdvanced(!advanced)),
   ...(advanced?[UI.TextField({label:'设备页中的MCP令牌',value:token,isPassword:true,singleLine:true,onValueChange:setToken})]:[])
  ]:[]),
  button('导入连接文件',pickConnection),button('拍照／相册读取连接二维码',()=>go('qr')),
  UI.TextField({label:'粘贴连接码或连接 JSON',value:connectionCode,minLines:2,maxLines:4,onValueChange:setConnectionCode}),
  button('核对并导入连接码',()=>importCode(),!!connectionCode.trim()),
  ...(state.connection?.computer_host&&!manualAddress?[
   UI.TextField({label:'电脑 IP（电脑重启后可修改）',value:computerHost,singleLine:true,onValueChange:setComputerHost}),
   button('检查并保存电脑 IP',async()=>{const r=await call('update_computer_address',{host:computerHost});await refresh();setMessage(r.message);})
  ]:[]),
  button('设备状态与设置网页',()=>go('device')),note('电脑IP与设备IP不同。192.168.4.1仅在连接设备热点时有效。')
 ])];
 else if(page==='device')content=[card('设备状态与设置',[
  text('设备：'+(panel.overview?.device_id||'尚未读取')),text('状态：'+(panel.overview?.online?'在线':'离线或尚未确认')),
  text('设备家庭IP：'+(panel.overview?.device_ip||'暂无已确认地址')),
  ...(panel.overview?.device_hostname?[text('固定连接名：'+panel.overview.device_hostname)]:[]),
  text('已接入 '+ports.filter(c=>c.mode==='connected').length+' 路 · 模拟 '+ports.filter(c=>c.mode==='simulation').length+' 路'),
   ...(panel.settings_entries||[]).map(e=>button('打开'+(e.scope==='device_lan'?'设备设置页':'服务设置页'),async()=>{setWebReturn('device');setWebUrl(e.url);setPage('web');})),
  ...(panel.settings_entries||[]).map(e=>note(e.access||'')),
  button('设备热点设置（需先连接热点）',async()=>{setWebReturn('device');setWebUrl('http://192.168.4.1/setup');setPage('web');}),
  button('从设备热点重新获取家庭地址',resumePairing),button('刷新状态',()=>refresh())
 ])];
 else if(page==='tests')content=[card('测试与帮助',[
  button('项目源码与许可（AGPLv3）',async()=>{setWebReturn('tests');setWebUrl('https://github.com/SunRichardSKT/ai-doll-mcp/blob/main/LICENSING.md');setPage('web');}),
  button('试摸一下',touchTest),button('一键检查',check),
  button('原聊天发送自检',async()=>{const r=await call('schedule',{kind:'probe'});setMessage(r.message);}),
  button('我已看到自检输入和回复',async()=>{await call('confirm_probe');await refresh(false);setMessage('确认已保存。');}),
  button('核对上次发送结果',()=>go('recovery')),note('发送自检为可选诊断。真实输入测试不发送聊天，模拟在开发者选项。')
 ])];
 else if(page==='recovery')content=[card('核对原聊天',[
  note('请先查看原聊天。结果不明时不自动重发。'),
  ...[['delivered','确认已收到'],['not_sent','确认未发送'],['discard','放弃本次反馈']].map(([decision,label])=>
   button(label,async()=>{const r=await call('recover',{decision});await refresh(false,false);setMessage(r.message);}))
 ])];
 else if(page==='developer'&&developer)content=[card('开发者工具',[
  button('读取实时数值、端口与任务诊断',async()=>setDiagnostic(JSON.stringify(await call('diagnostics'),null,2))),
  button('模拟测试与硬件高级设置（设备页）',()=>go('device')),
  button('升级：选择旧发送记录（可选）',async()=>{
   const r=await ctx.openFilePicker({picker:'document',mimeTypes:['application/json'],allowMultiple:false});if(r?.cancelled)return;
   if(!r?.files?.[0]?.path)throw Error('未取得旧记录文件。');await call('import_legacy_state',{legacy_file:r.files[0].path});setMessage('旧记录已导入，原文件保留。');
  }),text(diagnostic||'只读诊断。开发者选项开启后，可在端口页选择模拟。',{fontFamily:'monospace',fontSize:12})
 ])];
 const connectionLabels={unconfigured:'尚未配置连接',checking:'正在重连',stale:'上次状态，正在重新检查',unreachable:'当前连接不可达',online:'● 在线',device_offline:'服务已连接 · 设备离线'};
 return UI.LazyColumn({key:'ai-doll-settings',onLoad:onEnter,padding:16,spacing:12,fillMaxSize:true,background:colors.background},[
  title('AI Doll'),note((connectionLabels[state.connection_state]||'正在检查连接')+' · '+(source[state.connection?.mode]||'尚未连接')),
  row(['陪伴','设置'].map((name,i)=>UI.Button({text:name,enabled:!busy,onClick:()=>action(()=>go(i?'settings':'home')),weight:1}))),
  button('停止后台任务',stopTasks),
  ...(!['home','settings'].includes(page)?[back('返回设置','settings')]:[]),
  ...(busy?[note('正在处理，请稍候。操作按钮暂不可用，可返回退出当前步骤。')]:[]),
  ...(message?[text(message)]:[]),...content,
  note('常开依赖Operit后台运行。')
 ]);
}
exports.default=Screen;

