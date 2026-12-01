// Shared by the ESP32 portal and the computer page; labels are always rendered as text.
let channelDraft=[],channelCapabilities={};
const channelTypeLabels={pressure:'压力输入',wetness:'擦眼泪感应片',temperature:'温度（NTC）',vibration:'振动输出',motion:'姿态与摇晃',light:'单色灯输出',switch:'开关输入'};
const channelDriverLabels={simulation:'仅模拟',mux_adc:'4051 模拟输入',gpio_adc:'独立 ADC',gpio_pwm:'独立 GPIO PWM',ds18b20:'DS18B20 数字温度',lis3dh:'LIS3DH 加速度',gpio_switch:'干接点开关'};
const ntcProbe={model:'ntc',r25_ohm:10000,beta:3950};
let savingPorts=false;

function resistiveDefaults(type,channel){
 return type==='temperature'?{...ntcProbe,pull_down_ohm:10000,series_ohm:4700,supply_mv:3300,offset_c:0,change_c:1,sample_ms:1000,report_ms:30000}:
  type==='wetness'?{wet_threshold:500,dry_threshold:250,hold_ms:600,dry_ms:1000,pressure_channel:channelCapabilities.wetness_standalone?-1:(channelDraft.find(c=>c.channel!==channel&&c.type==='pressure')?.channel??0)}:{};
}
function readTemperatureCurve(text,maxPoints){
 const rows=text.split('\n').map(row=>row.trim()).filter(Boolean);
 if(!rows.length)return [];
 if(rows.length<2||rows.length>maxPoints)throw Error('请填写 2～'+maxPoints+' 个温度标定点。');
 return rows.map((row,index)=>{
  const pair=row.split(/[,，]/).map(value=>value.trim());
  if(pair.length!==2||pair.some(value=>!value||!Number.isFinite(Number(value))))throw Error('第 '+(index+1)+' 行请填写温度和阻值，用逗号分隔。');
  const [temp_c,resistance_ohm]=pair.map(Number);
  return {temp_c,resistance_ohm};
 });
}
function wetnessThresholds(dryHigh,wetLow){
 if(![dryHigh,wetLow].every(n=>Number.isInteger(n)&&n>=0&&n<=4095))throw Error('请填写 0～4095 的干布最高值和湿布最低值。');
 const gap=wetLow-dryHigh;
 if(gap<3)throw Error('干湿读数太接近。请重新分开采样，并检查无纺布是否同时贴住两条电极。');
 return {dry_threshold:dryHigh+Math.floor(gap/3),wet_threshold:dryHigh+Math.ceil(gap*2/3)};
}
const isOutput=c=>c.type==='vibration'||c.type==='light';
const portModeLabels={off:'关闭',simulation:'模拟',connected:'已接入'};
function portMode(c){return c.mode||(!c.enabled?'off':c.driver==='simulation'?'simulation':'connected');}
function readChannelRow(c){
 const ch=c.channel,enteredName=$('part'+ch).value;
 const name=enteredName===c.name?c.name:enteredName.trim();
 if(!name.trim())throw Error('请填写位置名称。');
 if(new TextEncoder().encode(name).length>96)throw Error('位置名称太长，请缩短后保存。');
 const type=$('type'+ch).value,driver=$('driver'+ch).value,mode=$('portMode'+ch).value;
 let options;
 try{options=JSON.parse($('options'+ch).value||'{}');}catch(e){throw Error('请检查高级设置中的参数格式。');}
 if(!options||typeof options!=='object'||Array.isArray(options))throw Error('传感器参数应为 JSON 对象。');
 if(type==='temperature'&&channelCapabilities.ntc_curve_max_points){
  const curve=readTemperatureCurve($('ntcCurve'+ch).value,channelCapabilities.ntc_curve_max_points);
  if(curve.length)options.curve=curve;else delete options.curve;
 }
 if(type==='wetness'&&channelCapabilities.wetness_standalone)options.pressure_channel=Number($('wetPressure'+ch).value);
 const result={channel:ch,name,type,driver,enabled:mode!=='off',mode,options};
 if(driver==='mux_adc')result.mux_port=Number($('binding'+ch).value);
 if(['gpio_adc','gpio_pwm','ds18b20','gpio_switch'].includes(driver))result.gpio=Number($('binding'+ch).value);
 if(driver==='lis3dh')result.address=Number($('binding'+ch).value);
 if(driver==='ds18b20')result.rom=$('rom'+ch).value.trim();
 return result;
}
function readChannelDraft(){return channelDraft.map(readChannelRow);}

function addPortDraft(fields){
 const id=Array.from({length:channelCapabilities.max_channels},(_,i)=>i).find(i=>!channelDraft.some(c=>c.channel===i));
 if(id===undefined)throw Error('已达到通道数量上限。');
 const row={channel:id,name:'CH'+id,...fields,draft:true};
 const next=channelDraft.find(c=>c.channel>id);
 channelDraft.push(row);channelDraft.sort((a,b)=>a.channel-b.channel);
 $('parts').insertBefore(renderPort(row),next?$('part'+next.channel).closest('.channel-card'):null);
 $('part'+id).focus();
}

async function savePort(c){
 if(savingPorts)return;
 const row=readChannelRow(c),changes={channel:c.channel};
 if(row.name!==c.name)changes.name=row.name;
 if(row.mode!==portMode(c))changes.mode=row.mode;
 if(row.type!==c.type)changes.type=row.type;
 if(row.type!==c.type||JSON.stringify(row.options)!==JSON.stringify(c.options||{}))changes.options=row.options;
 const changedBinding=['driver','mux_port','gpio','address','rom'].some(key=>row[key]!==c[key]);
 if(!c.draft&&!changedBinding&&Object.keys(changes).length===1)return c;
 savingPorts=true;
 try{
  let saved;
  if(!c.draft&&!changedBinding&&channelCapabilities.port_state_model==='per_port_v1'&&
     (channelCapabilities.port_type_update||(!changes.type&&!changes.options))){
   saved=await tool('set_channel_state',changes);
  }else{
   // Older firmware needs the full map. Use its latest rows, not the page's snapshot.
   const {channels}=await tool('get_channel_config');
   const present=channels.some(p=>p.channel===c.channel);
   if(present===!!c.draft)throw Error('端口配置已变更，请刷新页面后再试。');
   saved=await tool('set_channel_config',{schema_version:1,channels:present?channels.map(p=>p.channel===c.channel?row:p):[...channels,row]});
  }
  const current=saved.channels.find(p=>p.channel===c.channel);
  channelDraft=channelDraft.map(p=>p.channel===c.channel?current:p);
  return current;
 }finally{savingPorts=false;}
}
function fillChannelSelects(){
 for(const id of ['channel','vibrationChannel']){
  const select=$(id);if(!select)continue;const previous=select.value;select.replaceChildren();
  for(const c of channelDraft.filter(c=>c.enabled&&(id==='vibrationChannel'?c.type==='vibration':!isOutput(c))))
   select.add(new Option('CH'+c.channel+' · '+c.name+' · '+(channelTypeLabels[c.type]||c.type),c.channel));
  if(Array.from(select.options).some(o=>o.value===previous))select.value=previous;
 }
 for(const id of ['vibrate','stopVibration'])if($(id))$(id).disabled=!$('vibrationChannel').options.length;
 inputTypeChanged();
}
function inputTypeChanged(){
 const c=channelDraft.find(c=>c.channel===Number($('channel').value));
 const temp=c&&c.type==='temperature',motion=c?.type==='motion',contact=['switch','wetness'].includes(c?.type),input=$('pressure');
 input.min=temp?(c.driver==='ds18b20'?-55:-20):0;input.max=temp?(c.driver==='ds18b20'?125:80):motion?4:contact?1:4095;input.step=(temp||motion)?0.1:1;
 input.value=temp?32:motion?2:contact?1:3200;if($('inputUnit'))$('inputUnit').textContent=temp?'模拟温度（℃）':motion?'模拟摇晃（g）':contact?(c.type==='wetness'?'模拟湿润（0 干／1 湿）':'模拟开关（0 开／1 合）'):'压力原始值（0 表示释放）';
 if($('release'))$('release').disabled=!c||c.type!=='pressure';
}
function renderChannelEditor(){
 if(!$('channelLayout')){
  const style=document.createElement('style');style.id='channelLayout';
  style.textContent='#parts{grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}.channel-card label{display:block;min-width:0}.channel-card .port-selects{display:grid;grid-template-columns:1.25fr 1fr;gap:8px}.channel-card input,.channel-card select{min-width:0;width:100%}.channel-card button[id^="savePort"]{width:100%;min-height:44px}.channel-card [hidden]{display:none}.channel-card small,.channel-card output{display:block;overflow-wrap:anywhere}.channel-card details{margin-top:8px}.channel-card [role="status"]:empty{display:none}@media(max-width:600px){#parts{grid-template-columns:minmax(0,1fr)}}';
  document.head.append(style);
 }
 $('parts').replaceChildren(...channelDraft.map(renderPort));
 fillChannelSelects();
 installExpansionControls();
 if(channelCapabilities.physical_outputs_supported===false){const section=$('vibrationChannel')?.closest('section');if(section)section.hidden=true;}
 if($('calibrationChannel'))fillCalibrationChannels();
}

function portField(text,input){
 const label=document.createElement('label');label.append(document.createTextNode(text),input);return label;
}

function renderPort(c){
 const ch=c.channel,box=document.createElement('div');box.className='channel-card';
 const title=document.createElement('strong');title.textContent=c.driver==='mux_adc'?'J'+(c.mux_port+1)+' · CH'+ch:'CH'+ch;box.append(title);
 const name=document.createElement('input');name.id='part'+ch;name.name='channel_name';name.value=c.name;name.maxLength=96;name.placeholder='例如：左手掌';
 const controls=document.createElement('div');controls.className='port-selects';
 const type=document.createElement('select');type.id='type'+ch;
 const state=document.createElement('select');state.id='portMode'+ch;
 for(const [value,label] of Object.entries(portModeLabels))state.add(new Option(label,value));
 state.value=portMode(c);
 controls.append(portField('传感器类型',type),portField('端口状态',state));
 box.append(controls,portField('位置名称',name));

 const temperature=document.createElement('div');
 const probeLabel=document.createElement('small'),reading=document.createElement('output'),diagnosis=document.createElement('small'),usePreset=document.createElement('button');
 reading.id='temperatureReading'+ch;
 diagnosis.id='temperatureDiagnosis'+ch;
 usePreset.type='button';usePreset.textContent='使用 10K B3950';
 const curveSettings=document.createElement('details'),curveTitle=document.createElement('summary'),curve=document.createElement('textarea');
 curveSettings.id='ntcCurveSettings'+ch;curveSettings.hidden=!channelCapabilities.ntc_curve_max_points;
 curveTitle.textContent='自定义曲线';curve.id='ntcCurve'+ch;curve.rows=4;curve.placeholder='温度, 阻值';
 curveSettings.append(curveTitle,portField('每行一个标定点（℃, Ω）。填 2～'+channelCapabilities.ntc_curve_max_points+' 行，从低温到高温，留空使用探头参数。',curve));
 temperature.append(probeLabel,reading,diagnosis,usePreset,curveSettings);box.append(temperature);
 const wetPressure=document.createElement('select');wetPressure.id='wetPressure'+ch;
 const wetField=portField('湿润片触发方式',wetPressure);box.append(wetField);
 const wetSignal=document.createElement('details'),wetTitle=document.createElement('summary'),wetReading=document.createElement('output');
 wetSignal.id='wetSignal'+ch;wetTitle.textContent='湿润片读数与干湿标定';wetReading.id='wetReading'+ch;
 const dryHigh=document.createElement('input'),wetLow=document.createElement('input'),setWetThresholds=document.createElement('button'),wetNote=document.createElement('small');
 dryHigh.id='wetDryHigh'+ch;wetLow.id='wetWetLow'+ch;
 for(const field of [dryHigh,wetLow]){field.type='number';field.min=0;field.max=4095;field.step=1;}
 setWetThresholds.id='setWetThresholds'+ch;setWetThresholds.type='button';setWetThresholds.textContent='计算并填入阈值';
 wetNote.id='wetNote'+ch;wetNote.setAttribute('role','status');
 wetSignal.append(wetTitle,wetReading,portField('干布单独采样的最高 ADC',dryHigh),portField('湿布单独采样的最低 ADC',wetLow),setWetThresholds,wetNote);box.append(wetSignal);
 setWetThresholds.onclick=()=>{
  try{
   const thresholds=wetnessThresholds(dryHigh.valueAsNumber,wetLow.valueAsNumber);
   options.value=JSON.stringify({...JSON.parse(options.value||'{}'),...thresholds},null,2);
   const filter=thresholds.wet_threshold<=channelCapabilities.wetness_low_signal_max?'，启用低读数滤波':'';
   wetNote.textContent='干 '+thresholds.dry_threshold+' / 湿 '+thresholds.wet_threshold+filter+'。点击保存此端口应用。';
  }catch(e){wetNote.textContent=e.message;}
 };
 const fillWetPressure=selected=>{
  wetPressure.replaceChildren(new Option('仅湿润触发',-1));
  for(const port of channelDraft.filter(p=>p.channel!==ch&&p.type==='pressure')){
   wetPressure.add(new Option('湿润并按下 CH'+port.channel+' · '+port.name,port.channel));
  }
  if(selected>=0&&!Array.from(wetPressure.options).some(o=>Number(o.value)===selected))wetPressure.add(new Option('已关联 CH'+selected,selected));
  wetPressure.value=String(selected);
 };
 wetPressure.onfocus=()=>fillWetPressure(Number(wetPressure.value));

 const save=document.createElement('button'),message=document.createElement('small');
 save.textContent='保存此端口';save.type='button';save.id='savePort'+ch;
 message.id='portResult'+ch;message.setAttribute('role','status');
 save.onclick=async()=>{
  if(savingPorts)return;
  message.textContent='正在保存…';
  let fields=[];
  try{
   const pending=savePort(c);
   fields=Array.from(box.querySelectorAll('button,input,select,textarea')).filter(field=>!field.disabled);
   fields.forEach(field=>{field.disabled=true;});
   const saved=await pending;
   const replacement=renderPort(saved);
   replacement.querySelector('#'+hardware.id).open=hardware.open;
   replacement.querySelector('#'+curveSettings.id).open=curveSettings.open;
   replacement.querySelector('#'+wetSignal.id).open=wetSignal.open;
   box.replaceWith(replacement);
   $('portResult'+ch).textContent='已保存';$('savePort'+ch).focus({preventScroll:true});
   fillChannelSelects();if($('calibrationChannel'))fillCalibrationChannels();
  }catch(e){message.textContent={
   'pressure_channel must reference an existing pressure input':'有湿润端口引用此压力通道，请先调整湿润端口的关联。',
   'NTC points must be within -20..80 degC and at least 100 ohms':'标定点温度需在 −20～80 ℃ 内，阻值至少为 100 Ω。',
   'NTC points must increase in temperature and decrease in resistance':'请按温度从低到高填写标定点，阻值应逐行降低。'
  }[e.message]||e.message;}
  finally{fields.forEach(field=>{field.disabled=false;});}
 };
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click();}};
 box.append(save,message);

 const hardware=document.createElement('details'),hardwareTitle=document.createElement('summary');hardware.id='portHardware'+ch;hardwareTitle.textContent='高级设置';hardware.append(hardwareTitle);box.append(hardware);
 const driver=document.createElement('select');driver.id='driver'+ch;hardware.append(portField('接线方式',driver));
 const driversFor=kind=>channelCapabilities.types.find(t=>t.type===kind)?.drivers||[];
 const fillTypes=(kind,bindingType)=>{
  const available=channelCapabilities.types.filter(t=>!channelCapabilities.port_type_update||bindingType==='simulation'||t.type===kind||t.drivers.includes(bindingType));
  type.replaceChildren(...available.map(t=>new Option(channelTypeLabels[t.type]||t.type,t.type)));
  type.value=kind;
 };
 const fillDrivers=(kind,value)=>{
  driver.replaceChildren(...driversFor(kind).map(d=>new Option(channelDriverLabels[d]||d,d)));
  driver.value=value;
 };
 fillTypes(c.type,c.driver);fillDrivers(c.type,c.driver);
  const bindingLabel=document.createElement('label'),binding=document.createElement('input');binding.id='binding'+c.channel;binding.type='number';binding.step=1;binding.value=c.mux_port??c.gpio??c.address??0;
  const caption=document.createElement('span');bindingLabel.append(caption,binding);hardware.append(bindingLabel);
  const romBox=document.createElement('div'),romLabel=document.createElement('label'),rom=document.createElement('input');
  rom.id='rom'+c.channel;rom.value=c.rom||'';rom.maxLength=16;rom.style.fontFamily='monospace';rom.setAttribute('aria-label','CH'+c.channel+' 探头地址');romLabel.append(document.createTextNode('探头地址（16 位十六进制）'),rom);romBox.append(romLabel);
  const scan=document.createElement('button'),found=document.createElement('select'),scanNote=document.createElement('small');scan.type='button';scan.textContent='扫描数字温度探头';found.setAttribute('aria-label','CH'+c.channel+' 扫描到的探头');found.add(new Option('扫描后选择地址',''));romBox.append(scan,found,scanNote);hardware.append(romBox);
  found.onchange=()=>{if(found.value)rom.value=found.value};
  scan.onclick=async()=>{scan.disabled=true;try{const result=await tool('scan_input_devices',{driver:'ds18b20',gpio:Number(binding.value)});found.replaceChildren(new Option('选择探头地址',''));for(const probe of result.devices)found.add(new Option(probe.rom,probe.rom));scanNote.textContent=result.devices.length?'找到 '+result.devices.length+' 个探头；选择地址并保存。':'未发现探头，请检查外部 3.3V 供电、上拉和接线。';if(result.truncated)scanNote.textContent+=' 扫描达到上限。'}catch(e){scanNote.textContent=e.message}finally{scan.disabled=false}};
  const updateBinding=()=>{caption.textContent=driver.value==='mux_adc'?'4051 端口（0～7）':driver.value==='lis3dh'?'I²C 地址（24 或 25，SDA6 / SCL7）':'GPIO 编号';bindingLabel.hidden=driver.value==='simulation';romBox.hidden=driver.value!=='ds18b20';state.querySelector('[value="connected"]').disabled=driver.value==='simulation';};
  const advanced=document.createElement('details'),summary=document.createElement('summary'),options=document.createElement('textarea');summary.textContent='传感器参数';options.id='options'+ch;options.rows=5;options.setAttribute('aria-label','传感器参数');advanced.append(summary,options);hardware.append(advanced);
  const updateProbeLabel=()=>{
   let probe;try{probe=JSON.parse(options.value||'{}');}catch(e){return;}
   const customCurve=!!curve.value.trim();
   const matches=probe?.r25_ohm===ntcProbe.r25_ohm&&probe?.beta===ntcProbe.beta;
   probeLabel.textContent=customCurve?'探头使用自定义曲线':matches?'探头规格 10K B3950':'探头使用自定义参数';
   usePreset.hidden=matches&&!customCurve;
  };
  const updateSensorFields=()=>{
   wetField.hidden=type.value!=='wetness'||!channelCapabilities.wetness_standalone;
   wetSignal.hidden=type.value!=='wetness'||!channelCapabilities.wetness_low_signal_max;
   wetReading.textContent=c.type==='wetness'?'等待读数…':'保存为湿润片后显示实时读数。';
   temperature.hidden=type.value!=='temperature'||driver.value==='ds18b20'||!driversFor('temperature').some(d=>d==='mux_adc'||d==='gpio_adc');
   if(temperature.hidden)return;
   updateProbeLabel();
   reading.textContent=c.type!=='temperature'?'保存后开始读取':portMode(c)==='off'?'端口已关闭':'等待读数…';
   diagnosis.textContent='';
  };
  const showOptions=data=>{
   const settings={...data};
   if(type.value==='temperature'&&channelCapabilities.ntc_curve_max_points){
    curve.value=(settings.curve||[]).map(point=>point.temp_c+', '+point.resistance_ohm).join('\n');
    delete settings.curve;
   }
   if(type.value==='wetness'&&channelCapabilities.wetness_standalone){
    fillWetPressure(settings.pressure_channel??-1);
    delete settings.pressure_channel;
   }
   options.value=JSON.stringify(settings,null,2);
   updateSensorFields();
  };
  usePreset.onclick=()=>{try{
   const settings={...resistiveDefaults('temperature'),...JSON.parse(options.value||'{}'),...ntcProbe};
   delete settings.curve;showOptions(settings);message.textContent='点击保存此端口应用。';
  }catch(e){message.textContent='请检查高级设置中的参数格式。';}};
  options.onchange=curve.oninput=updateProbeLabel;
  updateBinding();showOptions(c.options);
  const remove=document.createElement('button');remove.type='button';remove.textContent='移除此通道';remove.disabled=channelDraft.length<=1;
  remove.onclick=()=>{
   if(savingPorts)return;
   if(channelDraft.length<=1){message.textContent='至少保留一个端口。';return;}
   channelDraft=channelDraft.filter(x=>x.channel!==ch);box.remove();
   $('channelTools').open=true;$('saveParts').focus();
  };
  hardware.append(remove);
  driver.onchange=()=>{try{
   if(driver.value==='simulation')state.value='simulation';
   if(driver.value==='gpio_adc'||driver.value==='ds18b20')binding.value=1;if(driver.value==='gpio_pwm')binding.value=type.value==='light'?20:10;
   if(driver.value==='lis3dh')binding.value=24;if(driver.value==='gpio_switch')binding.value=21;
   const current=JSON.parse(options.value||'{}');
   if(driver.value==='ds18b20'){options.value=JSON.stringify({model:'ds18b20',offset_c:current.offset_c??0,sample_ms:Math.max(1000,current.sample_ms??1000),report_ms:Math.max(1000,current.report_ms??30000)},null,2)}
   else if(current.model==='ds18b20')options.value=JSON.stringify(resistiveDefaults('temperature'),null,2);
   if(type.value==='motion')options.value=JSON.stringify({shake_threshold_g:.6,cooldown_ms:2000,sample_ms:40},null,2);
   if(type.value==='switch')options.value=JSON.stringify({active_low:true,debounce_ms:40},null,2);
   fillTypes(type.value,driver.value);updateBinding();updateSensorFields();
  }catch(e){message.textContent=e.message;}};
  type.onchange=()=>{
   const selected=type.value,back=selected===c.type;
   const available=driversFor(selected),oldDriver=driver.value;
   const nextDriver=available.includes(oldDriver)?oldDriver:available.includes(c.driver)?c.driver:'simulation';
   fillDrivers(selected,nextDriver);
   if(nextDriver!==oldDriver&&state.value==='connected')state.value='off';
   if(nextDriver!==oldDriver&&nextDriver===c.driver)binding.value=c.mux_port??c.gpio??c.address??0;
   updateBinding();showOptions(back?c.options:resistiveDefaults(selected,ch));message.textContent='';
  };
 return box;
}
async function loadChannels(){
 try{channelCapabilities=await tool('get_channel_capabilities');channelDraft=(await tool('get_channel_config')).channels;}
 catch(original){
  if(!location.pathname.endsWith('/companion'))throw original;
  const [caps,cfg]=await Promise.all([tool('get_cached_channel_capabilities'),tool('get_cached_channel_config')]);
  if(!caps.types||!cfg.channels){$('addChannel').disabled=true;$('saveParts').disabled=true;throw original;}
  channelCapabilities=caps;channelDraft=cfg.channels;renderChannelEditor();
  installDeveloperOptions();
  for(const section of [$('parts').closest('section'),$('expansionControls')])for(const input of section.querySelectorAll('input,select,textarea,button'))input.disabled=true;
  $('saved').textContent='设备离线，显示电脑保存的只读配置。重新连接后重新打开此页即可编辑。';
  return;
 }
 renderChannelEditor();
 if(channelCapabilities.retired_channel_count&&$('partResult'))$('partResult').textContent='已停用 '+channelCapabilities.retired_channel_count+' 个本固件不支持的旧扩展通道，原配置已保留；现有输入配置继续保留。';
 $('addChannel').onclick=()=>{if(!savingPorts)try{addPortDraft({type:'pressure',driver:'simulation',enabled:true,options:{}});}catch(e){$('error').textContent=e.message;}};
 await installSensorExperience();
}
async function saveChannelEditor(){
 if(savingPorts)throw Error('端口正在保存，请稍候。');
 savingPorts=true;
 try{
  const saved=await tool('set_channel_config',{schema_version:1,channels:readChannelDraft()});
  channelDraft=saved.channels;renderChannelEditor();
  const status=$('partResult')||$('saved');if(status)status.textContent='已保存全部端口。';
 }finally{savingPorts=false;}
}
async function simulateSelected(){
 const c=channelDraft.find(c=>c.channel===Number($('channel').value));if(!c)throw Error('请先配置一个输入通道');
 return tool('simulate_channel_input',{channel:c.channel,value:Number($('pressure').value),unit:c.type==='temperature'?'degC':c.type==='motion'?'g':['switch','wetness'].includes(c.type)?'boolean':'adc_raw'});
}

function installExpansionControls(){
 if(!$('expansionControls')){
  const section=document.createElement(channelCapabilities.port_type_update?'div':'section');section.id='expansionControls';
  section.innerHTML='<h2>现板扩展</h2><p>新通道先关闭，接线核对后再设为已接入。LIS3DH 使用 GPIO6/7，不能与这两脚的 PWM 共用；灯和开关占用 UART20/21。温度探头需扫描并选择地址。</p><select id="expansionType" aria-label="扩展类型"></select><button id="addExpansion" type="button">添加关闭的扩展通道</button><p>添加到草稿后，检查并保存全部硬件配置；不会改动已有压力阈值。</p><details id="lightTest"><summary>单色灯测试</summary><select id="lightChannel" aria-label="灯通道"></select><select id="lightPattern" aria-label="灯效"><option value="steady">常亮</option><option value="breathe">呼吸</option><option value="blink">闪烁</option></select><button id="tryLight" type="button">亮度 20% · 2秒</button><button id="stopLight" type="button">关闭灯</button><p>物理灯需先在开发者输出测试中确认限流电阻并开启输出。</p></details>';
  if(channelCapabilities.port_type_update)$('channelTools').querySelector('summary').after(section);
  else $('parts').closest('section').after(section);
  const presets={wetness:{driver:'mux_adc',options:resistiveDefaults('wetness')},temperature:{driver:'ds18b20',gpio:1,rom:'',options:{model:'ds18b20',sample_ms:1000,report_ms:30000}},motion:{driver:'lis3dh',address:24,options:{sample_ms:40,shake_threshold_g:.6,cooldown_ms:2000}},vibration:{driver:'gpio_pwm',gpio:10,options:{}},light:{driver:'gpio_pwm',gpio:20,options:{}},switch:{driver:'gpio_switch',gpio:21,options:{active_low:true,debounce_ms:40}}};
  if(channelCapabilities.types.find(t=>t.type==='temperature')?.drivers.includes('mux_adc'))presets.temperature={driver:'mux_adc',options:resistiveDefaults('temperature')};
  for(const kind of Object.keys(presets))if(channelCapabilities.types.some(t=>t.type===kind))$('expansionType').add(new Option(channelTypeLabels[kind],kind));
  $('addExpansion').disabled=!$('expansionType').options.length;
  $('addExpansion').onclick=()=>{if(savingPorts)return;try{
   const type=$('expansionType').value,config=structuredClone(presets[type]);
   if(config.driver==='mux_adc'){
    const port=Array.from({length:8},(_,i)=>i).find(i=>!channelDraft.some(c=>c.driver==='mux_adc'&&c.mux_port===i));
    if(port===undefined)throw Error('八个插口已分配，请在对应 J 口直接切换传感器类型。');
    config.mux_port=port;
   }
   addPortDraft({name:channelTypeLabels[type],type,...config,enabled:false,mode:'off'});
  }catch(e){$('error').textContent=e.message}};
  for(const [id,brightness] of [['tryLight',20],['stopLight',0]])$(id).onclick=async()=>{try{await tool('set_light',{channel:Number($('lightChannel').value),brightness,pattern:$('lightPattern').value,duration_ms:2000});}catch(e){$('error').textContent=e.message}};
 }
 if(channelCapabilities.physical_outputs_supported===false){$('lightTest').hidden=true;$('expansionControls').querySelector('p').textContent='使用主板 J1～J8 插口时，在对应端口选择传感器类型。此处用于添加额外接线或模拟通道。';}
 const select=$('lightChannel');select.replaceChildren();for(const c of channelDraft.filter(c=>c.type==='light'&&c.enabled))select.add(new Option('CH'+c.channel+' · '+c.name,c.channel));
 for(const id of ['tryLight','stopLight'])$(id).disabled=!select.options.length;
}
async function runVibration(intensity=null){
 if(!$('vibrationChannel').options.length)throw Error('请先添加震动输出通道并保存');
 return tool('set_vibration',{channel:Number($('vibrationChannel').value),intensity:intensity??Number($('intensity').value),duration_ms:intensity===0?1:Number($('duration').value)});
}
async function updateChannelReadings(){
 let d;
 try{d=await tool('read_channel_values');}
 catch(error){
  for(const c of channelDraft)if(c.type==='temperature'&&portMode(c)!=='off'){
   const reading=$('temperatureReading'+c.channel);if(reading)reading.textContent='连接中断，温度待更新';
   const diagnosis=$('temperatureDiagnosis'+c.channel);if(diagnosis)diagnosis.textContent='';
  }
  for(const c of channelDraft)if(c.type==='wetness'){
   const reading=$('wetReading'+c.channel);if(reading)reading.textContent='连接中断，湿润读数待更新';
  }
  throw error;
 }
 for(const v of d.values){
  const wetReading=$('wetReading'+v.channel);
  if(wetReading&&v.type==='wetness'){
   wetReading.textContent=v.mode==='off'?'端口已关闭':v.source==='sensor'&&v.quality==='ok'&&d.physical_inputs_enabled!==false?
    '实时 ADC '+v.raw+(Number.isInteger(v.filtered_raw)?' · 滤波 '+v.filtered_raw:'')+' · '+(v.active?'湿润':'干燥'):
    '等候有效的实物读数';
  }
  const reading=$('temperatureReading'+v.channel);
  if(!reading||v.type!=='temperature')continue;
  if(v.value!=null&&v.quality==='ok')reading.textContent=v.value.toFixed(1)+' ℃'+(v.source==='simulation'?' · 模拟':'');
  else if(v.quality==='temperature_outside_curve')reading.textContent='超出自定义曲线或温度量程，请检查标定点。';
  else if(v.quality==='probe_open_short_or_out_of_range')reading.textContent='温度无效，请检查探头和插头。';
  else if(v.mode==='off'||v.quality==='disabled')reading.textContent='端口已关闭';
  else if(v.mode==='connected'&&d.physical_inputs_enabled===false)reading.textContent='采样已暂停';
  else reading.textContent=v.quality==='stale'?'温度读数待更新':'等待读数…';
  const diagnosis=$('temperatureDiagnosis'+v.channel);
  if(diagnosis)diagnosis.textContent=v.source==='sensor'&&v.mode!=='off'&&d.physical_inputs_enabled!==false&&Number.isFinite(v.adc_mv)?
   'ADC '+v.adc_mv+' mV'+(Number.isFinite(v.resistance_ohm)?' · 换算阻值 '+(v.resistance_ohm/1000).toFixed(2)+' kΩ':''):'';
 }
 if($('values'))$('values').textContent=d.values.map(v=>'CH'+v.channel+' '+v.name+' · '+(channelTypeLabels[v.type]||v.type)+' · '+(v.value==null?'暂无有效值':v.value+' '+v.unit)+' · '+v.source+' / '+v.quality).join('\n');
 const selected=channelDraft.find(c=>c.channel===Number($('channel').value));
 $('press').disabled=!selected||portMode(selected)!=='simulation';
 $('release').disabled=!selected||selected.type!=='pressure'||$('press').disabled;
 renderDiagnostics(d);
 if($('calibrationReadings')&&latestCalibration?.capturing){const value=d.values.find(v=>v.channel===Number($('calibrationChannel').value));$('calibrationReadings').textContent=value?'本阶段实时读数：'+(value.value??'无有效值')+' '+value.unit+' · '+value.source+' / '+value.quality:'';}
 return d;
}

const diagnosticHistory=new Map();let diagnosticValues=[],sensorExperienceReady=false,diagnosticPolling=false;
function renderDiagnostics(d){
 if(!$('diagnosticCanvas'))return;diagnosticValues=d.values;
 for(const v of d.values){
  const points=diagnosticHistory.get(v.channel)||[];
  if(v.value!=null&&v.quality==='ok'&&(!points.length||points.at(-1).at!==v.uptime_ms||points.at(-1).source!==v.source)){
   points.push({at:v.uptime_ms,value:v.value,source:v.source});if(points.length>120)points.shift();diagnosticHistory.set(v.channel,points);
  }
 }
 const select=$('diagnosticChannel'),previous=select.value;
 if(Array.from(select.options).map(o=>o.value).join(',')!==d.values.map(v=>String(v.channel)).join(',')){
  select.replaceChildren();for(const v of d.values)select.add(new Option('CH'+v.channel+' · '+v.name,v.channel));select.value=previous;if(!select.value&&select.options.length)select.selectedIndex=0;
 }
 for(const option of select.options){const value=d.values.find(v=>String(v.channel)===option.value);if(value)option.textContent='CH'+value.channel+' · '+value.name;}
 drawDiagnostic();
}
function drawDiagnostic(){
 const v=diagnosticValues.find(v=>v.channel===Number($('diagnosticChannel').value));if(!v)return;
 $('diagnosticSummary').textContent='CH'+v.channel+' '+v.name+' · '+(v.value==null?'暂无有效值':v.value+' '+v.unit)+' · '+v.source+' / '+v.quality+(v.type==='pressure'?' · '+(v.calibrating?'校准中':v.active?'按压中':'已释放')+' · 阈值 '+v.release_threshold+' / '+v.press_threshold:'');
 const canvas=$('diagnosticCanvas'),width=canvas.clientWidth,height=canvas.clientHeight,scale=window.devicePixelRatio||1;if(!width||!height)return;
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);
 ctx.clearRect(0,0,width,height);const points=diagnosticHistory.get(v.channel)||[];
 let low=v.type==='pressure'?0:Math.min(0,...points.map(p=>p.value)),high=v.type==='pressure'?4095:Math.max(1,...points.map(p=>p.value));
 ctx.fillStyle='#63736a';ctx.font='14px sans-serif';ctx.fillText('最近 120 次有效读数 · '+v.unit,12,18);
 if(points.length<2){ctx.fillText('等待更多有效读数…',12,48);return;}
 const y=n=>height-20-(n-low)/(high-low)*(height-55);
 ctx.strokeStyle='#dce3db';ctx.beginPath();ctx.moveTo(12,height-20);ctx.lineTo(width-12,height-20);ctx.stroke();
 for(let i=1;i<points.length;i++){
  if(points[i].source!==points[i-1].source||points[i].at<points[i-1].at)continue;
  ctx.strokeStyle=points[i].source==='sensor'?'#2b6249':'#996817';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(12+(i-1)*(width-24)/(points.length-1),y(points[i-1].value));ctx.lineTo(12+i*(width-24)/(points.length-1),y(points[i].value));ctx.stroke();
 }
}
function fillCalibrationChannels(){
 const select=$('calibrationChannel'),old=select.value;select.replaceChildren();
 for(const c of channelDraft.filter(c=>c.type==='pressure'&&portMode(c)==='connected'))select.add(new Option('CH'+c.channel+' · '+c.name,c.channel));
 if(Array.from(select.options).some(o=>o.value===old))select.value=old;
}
const calibrationReasons={capture_all_stages:'请依次采集三个阶段',too_few_samples:'样本不足，请重新采集',light_press_not_separated:'轻按和静置未能区分，请重新采集',baseline_unstable:'静置阶段不稳定，请不要碰传感器',strong_press_below_light:'用力按的数据低于轻按，请重新采集',adc_saturated:'ADC 饱和，请检查接线',ok:'数据有效，可保存阈值'};
const sensorActions=new Set();let latestCalibration=null;
function showCalibration(c){
 latestCalibration=c;
 if(!c.capturing&&$('calibrationReadings'))$('calibrationReadings').textContent='';
 $('calibrationStatus').textContent=(c.applied?'阈值已保存。':c.capturing?'正在采集，剩余 '+Math.ceil(c.remaining_ms/1000)+' 秒。':calibrationReasons[c.reason]||c.reason)+' '+(c.error||'')+'\n'+c.stages.map(s=>['静置','轻按','用力按'][s.stage]+'：'+s.samples+' 个样本，中位值 '+s.median).join('\n')+(c.press_threshold!=null?'\n推荐：按下 '+c.press_threshold+' / 释放 '+c.release_threshold:'');
 for(const [stage,id] of ['calibrateIdle','calibrateLight','calibrateStrong'].entries())$(id).disabled=sensorActions.has(id)||c.capturing||!$('calibrationChannel').options.length||(stage>0&&(!c.engaged||c.stages[stage-1].samples<20));
 $('applyCalibration').disabled=sensorActions.has('applyCalibration')||!c.ready;
}
async function refreshSensorExperience(){
 $('operatingStatus').textContent=channelCapabilities.port_state_model==='per_port_v1'?'端口选择“已接入”即真实采样，选择“关闭”即停用；“模拟”只接收测试输入。重启自动恢复。':'旧版固件尚未支持端口三态；已有采样状态保持，升级后可按端口设置。';
 showCalibration(await tool('get_pressure_calibration'));
}
function developerVisible(){const options=$('developerOptions');return !!options?.open&&options.getClientRects().length>0&&!document.hidden;}
function installDeveloperOptions(){
 if($('developerOptions'))return;
 const holder=document.createElement('section');holder.id='developerSection';
 holder.innerHTML='<details id="developerOptions"><summary>开发者选项 · 模拟与调试</summary><p>展开哪个窗口才刷新对应数据，收起后停止。诊断只读；模拟和输出按钮会发送明确标记的测试事件，不用于证明硬件可用。</p><details id="debugReadings"><summary>传感器读数与模拟测试</summary></details><details id="debugEvents"><summary>事件记录（最多 40 条）</summary><pre id="debugEventsData"></pre></details><details id="debugConfig"><summary>当前配置与校准</summary><pre id="debugConfigData"></pre></details><details id="debugDevice"><summary>设备连接诊断</summary><pre id="debugDeviceData"></pre></details><p id="debugError" role="status"></p></details>';
 document.body.append(holder);
 for(const id of ['values','vibrationChannel']){const section=$(id)?.closest('section');if(section&&section!==holder)$('debugReadings').append(section);}
 const diagnostic=$('diagnosticCanvas')?.closest('details');if(diagnostic)$('debugReadings').append(diagnostic);
 const refresh=async()=>{if(!developerVisible()||diagnosticPolling)return;diagnosticPolling=true;
  try{
   $('debugError').textContent='';
   if($('debugReadings').open){const values=await updateChannelReadings();if($('raw'))$('raw').textContent=JSON.stringify(values,null,2);}
   if($('debugConfig').open)$('debugConfigData').textContent=JSON.stringify({channels:await tool('get_channel_config'),calibration:await tool('get_pressure_calibration')},null,2);
   if($('debugDevice').open)$('debugDeviceData').textContent=JSON.stringify(await tool('doll_get_status'),null,2);
   if($('debugEvents').open){const result=await tool('get_touch_events',{after:0});$('debugEventsData').textContent=JSON.stringify({boot_id:result.boot_id,events:(result.events||[]).slice(-40)},null,2);}
  }catch(e){$('debugError').textContent=e.message;}finally{diagnosticPolling=false;}
 };
 holder.addEventListener('toggle',refresh,true);
 document.addEventListener('visibilitychange',refresh);
 const timer=setInterval(refresh,1500);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
async function installSensorExperience(){
 if(sensorExperienceReady){fillCalibrationChannels();return;}
 const section=document.createElement('section');section.id='sensorExperience';
 section.innerHTML='<h2>压力校准</h2><p id="operatingStatus"></p><div id="realInputControls" hidden></div><p>先将此端口设为“已接入”，再逐路校准。校准期间本通道暂停触摸事件，每阶段约3秒；无效数据不会保存。</p><select id="calibrationChannel" aria-label="校准压力通道"></select><button id="calibrateIdle">1. 静置采集</button><button id="calibrateLight">2. 轻按采集</button><button id="calibrateStrong">3. 用力按采集</button><pre id="calibrationStatus"></pre><p id="calibrationReadings"></p><button id="applyCalibration" disabled>保存推荐阈值</button><button id="cancelCalibration">取消校准</button><details open><summary>实时通道诊断</summary><select id="diagnosticChannel" aria-label="诊断通道"></select><p id="diagnosticSummary"></p><canvas id="diagnosticCanvas" width="720" height="190" style="width:100%;height:190px" aria-label="通道数值曲线"></canvas><p id="diagnosticConnection">绿色为真实输入，棕色为模拟；原始读数不是牛顿。</p></details>';
 $('parts').closest('section').after(section);fillCalibrationChannels();
 $('realInputControls').append($('physical').closest('label'),$('sensors'));
 const action=(id,fn)=>{$(id).onclick=async()=>{if(sensorActions.has(id))return;sensorActions.add(id);try{$(id).disabled=true;$('error').textContent='';await fn();await refreshSensorExperience()}catch(e){$('error').textContent=e.message}finally{sensorActions.delete(id);if(latestCalibration)showCalibration(latestCalibration);if(!id.startsWith('calibrate')&&id!=='applyCalibration')$(id).disabled=false}}};
 for(const [stage,id] of ['calibrateIdle','calibrateLight','calibrateStrong'].entries())action(id,()=>tool('capture_pressure_calibration',{channel:Number($('calibrationChannel').value),stage,duration_ms:3000}));
 action('applyCalibration',async()=>{await tool('apply_pressure_calibration');channelDraft=(await tool('get_channel_config')).channels;renderChannelEditor()});
 action('cancelCalibration',()=>tool('cancel_pressure_calibration'));
 $('diagnosticChannel').onchange=drawDiagnostic;installDeveloperOptions();
 try{await refreshSensorExperience();sensorExperienceReady=true;}catch(e){$('operatingStatus').textContent='当前设备暂不可用于校准，请检查连接与端口状态。';return;}
 setInterval(async()=>{
  if(diagnosticPolling||document.hidden)return;
  const calibrationVisible=$('sensorExperience').getClientRects().length>0;
  const temperaturesVisible=$('parts').getClientRects().length&&channelDraft.some(c=>c.type==='temperature'&&portMode(c)!=='off');
  const wetnessVisible=channelDraft.some(c=>c.type==='wetness'&&$('wetSignal'+c.channel)?.open&&$('wetReading'+c.channel)?.getClientRects().length);
  if(!calibrationVisible&&!temperaturesVisible&&!wetnessVisible)return;
  diagnosticPolling=true;
  try{
   if(latestCalibration?.capturing||temperaturesVisible||wetnessVisible)await updateChannelReadings();
   if(calibrationVisible)await refreshSensorExperience();
   $('diagnosticConnection').textContent='诊断连接正常 · 绿色：真实采样；棕色：模拟。';
  }catch(e){$('diagnosticConnection').textContent='诊断连接中断，曲线保留之前的读数。';}
  finally{diagnosticPolling=false;}
 },1000);
}
