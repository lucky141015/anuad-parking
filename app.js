'use strict';
const P=window.Parking,I=window.ParkingI18n,$=id=>document.getElementById(id),key='anuad-parking-v1',langKey='anuad-parking-lang',backupKey='anuad-parking-backup';
const newState=()=>({settings:JSON.parse(JSON.stringify(P.DEFAULTS)),active:[],history:[]});
let state=newState(),raw=null,locked=false,storageAvailable=true,stale=false,lang='en',lastBackup=null,notice=null,restoreState=null,receiptRow=null;
function preference(k){try{return localStorage.getItem(k)}catch{return null}}
function setPreference(k,v){try{localStorage.setItem(k,v)}catch{ /* preference is not needed to operate */ }}
try{raw=localStorage.getItem(key);if(raw!==null)state=P.normalizeState(JSON.parse(raw));}catch(e){locked=true;try{localStorage.getItem(key)}catch{storageAvailable=false}}
lang=preference(langKey)==='te'?'te':'en';lastBackup=preference(backupKey);
const t=(k,vars)=>I.translate(lang,k,vars);
const locale=()=>lang==='te'?'te-IN':'en-IN';
const money=n=>new Intl.NumberFormat(locale(),{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n);
const timestamp=s=>new Date(s).toLocaleString(locale(),{dateStyle:'medium',timeStyle:'short'});
const day=s=>new Date(s).toLocaleDateString('en-IN');
function note(k,vars={},error=false){notice={k,vars,error};drawNotice()}
function drawNotice(){if(!notice)return;$('notice').textContent=t(notice.k,notice.vars);$('notice').classList.toggle('error',notice.error);$('notice').hidden=false}
function fail(err){note(err?.code&&I.dictionaries.en[err.code]?err.code:'generic',{},true)}
function write(next,{restore=false}={}){
 if(!storageAvailable){note('storageUnavailable',{},true);return false}
 if(stale){note('storageChanged',{},true);return false}
 if(locked&&!restore){note('storageLocked',{},true);return false}
 try{
   if(localStorage.getItem(key)!==raw){stale=true;render();note('storageChanged',{},true);return false}
   const valid=P.normalizeState(next),encoded=JSON.stringify(valid);localStorage.setItem(key,encoded);
   raw=encoded;state=valid;locked=false;return true;
 }catch(err){if(err?.code)fail(err);else note('storageWrite',{},true);return false}
}
function cell(tr,txt){const td=document.createElement('td');td.textContent=txt;tr.append(td);return td}
function vehicleCell(tr,e){const td=cell(tr,'');const strong=document.createElement('strong');strong.textContent=e.plate;const small=document.createElement('small');small.textContent=t(e.type);td.append(strong,small)}
function action(tr,label,fn,disable=false){const td=cell(tr,'');const b=document.createElement('button');b.type='button';b.textContent=t(label);b.disabled=disable;b.addEventListener('click',fn);td.append(b)}
function empty(tbody,label){const tr=document.createElement('tr');const td=cell(tr,t(label));td.colSpan=4;td.className='empty';tbody.append(tr)}
function drawReceipt(row){const d=$('receipt');d.replaceChildren();const title=document.createElement('h2');title.id='receipt-title';title.textContent=state.settings.name;d.append(title);const caption=document.createElement('p');caption.textContent=t('receiptCaption',{id:row.id});d.append(caption);
 for(const [label,value] of [['vehicle',row.plate],['category',t(row.type)],['checkInTime',timestamp(row.enteredAt)],['checkOutTime',timestamp(row.leftAt)],['hourlyRate',money(row.rate)],['recordedFee',money(row.amount)]]){const div=document.createElement('div');div.className='receipt-line';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=t(label);b.textContent=value;div.append(a,b);d.append(div)}
 const info=document.createElement('p');info.textContent=t('receiptNote');d.append(info)}
function showReceipt(row){receiptRow=row;drawReceipt(row);$('receipt-dialog').showModal()}
function render(){
 const disabled=locked||stale||!storageAvailable;
 $('lot-name').textContent=state.settings.name;$('occupied').textContent=state.active.length;$('capacity').textContent=t('ofSpaces',{n:state.settings.capacity});$('available').textContent=P.available(state.settings,state.active);
 const today=state.history.filter(e=>day(e.leftAt)===day(new Date()));$('departures').textContent=today.length;$('income').textContent=money(today.reduce((a,b)=>a+b.amount,0));
 $('rate-hint').textContent=t('hourly',{amount:money(state.settings.rates[$('type').value])});
 $('entry').querySelector('button[type=submit]').disabled=disabled;$('settings-form').querySelector('button[type=submit]').disabled=disabled;$('backup').disabled=locked||!storageAvailable;$('export').disabled=locked;
 $('recover').hidden=!locked||raw===null;$('restore').disabled=stale||!storageAvailable;
 const active=$('active');active.replaceChildren();const query=P.cleanPlate($('search').value);
 const visible=state.active.filter(e=>e.plate.includes(query)||e.type.toUpperCase().includes(query)||t(e.type).toUpperCase().includes(query));
 for(const e of visible){const tr=document.createElement('tr');vehicleCell(tr,e);cell(tr,timestamp(e.enteredAt));cell(tr,money(P.fee(e.enteredAt,new Date(Math.max(Date.now(),Date.parse(e.enteredAt))),e.rate)));action(tr,'checkOut',()=>{try{const result=P.closeEntry(state,e.id,new Date());if(write(result.state)){render();note('checkedOut',{amount:money(result.record.amount)});showReceipt(result.record)}}catch(err){fail(err)}},disabled);active.append(tr)}
 if(!visible.length)empty(active,query?'noMatch':'noneParked');
 const history=$('history');history.replaceChildren();for(const e of state.history.slice(0,100)){const tr=document.createElement('tr');vehicleCell(tr,e);cell(tr,timestamp(e.leftAt));cell(tr,money(e.amount));action(tr,'receipt',()=>showReceipt(e));history.append(tr)}if(!state.history.length)empty(history,'noHistory');
 const date=lastBackup&&Number.isFinite(Date.parse(lastBackup))?timestamp(lastBackup):null;
 $('backup-status').textContent=(date?t('backupLast',{date}):t('backupNever'))+((state.active.length+state.history.length>0&&(!date||Date.now()-Date.parse(lastBackup)>86400000))?' '+t('backupReminder'):'');
}
function localize(){
 document.documentElement.lang=lang;document.title=t('appTitle');$('language').value=lang;
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
 document.querySelectorAll('[data-placeholder]').forEach(el=>el.placeholder=t(el.dataset.placeholder));
 if($('receipt-dialog').open&&receiptRow)drawReceipt(receiptRow);
 if(restoreState)renderRestore();
 render();drawNotice();
}
function download(text,name,mime){const blob=new Blob([text],{type:mime}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function fileStamp(){return new Date().toISOString().replace(/[:.]/g,'-')}
function backup(){
 if(locked){recover();return}
 try{download(P.createBackup(state),'anuad-parking-backup-'+fileStamp()+'.json','application/json');lastBackup=new Date().toISOString();setPreference(backupKey,lastBackup);render();note('backupDone')}catch(err){fail(err)}
}
function recover(){if(raw!==null){download(raw,'anuad-parking-recovery-'+fileStamp()+'.txt','text/plain');note('rawDone')}}
function renderRestore(){if(!restoreState)return;$('restore-summary').textContent=t('restoreSummary',{name:restoreState.settings.name,active:restoreState.active.length,history:restoreState.history.length});$('restore-download').textContent=t(locked?'recovery':'backup');$('restore-download').disabled=locked&&raw===null}
$('language').addEventListener('change',()=>{lang=$('language').value==='te'?'te':'en';setPreference(langKey,lang);localize()});
$('entry').addEventListener('submit',e=>{e.preventDefault();try{const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 const next=P.addEntry(state,{plate:$('plate').value,type:$('type').value,now:new Date(),id});if(write(next)){$('plate').value='';render();note('checkedIn');$('plate').focus()}}catch(err){fail(err)}});
$('type').addEventListener('change',render);$('search').addEventListener('input',render);
$('settings-toggle').addEventListener('click',()=>{const el=$('settings');el.hidden=!el.hidden;$('settings-toggle').setAttribute('aria-expanded',String(!el.hidden));if(!el.hidden){$('name').value=state.settings.name;$('cap').value=state.settings.capacity;for(const type of P.VEHICLES)$('rate-'+type).value=state.settings.rates[type];$('name').focus()}});
$('settings-form').addEventListener('submit',e=>{e.preventDefault();try{const rates=Object.fromEntries(P.VEHICLES.map(t=>[t,$('rate-'+t).value]));const settings=P.validSettings($('name').value,$('cap').value,rates);if(settings.capacity<state.active.length){note('settingsBelow',{},true);return}if(write({...state,settings})){$('settings').hidden=true;$('settings-toggle').setAttribute('aria-expanded','false');render();note('saved')}}catch(err){fail(err)}});
$('export').addEventListener('click',()=>download(P.toCsv([...state.history,...state.active]),'anuad-parking-records.csv','text/csv;charset=utf-8'));
$('backup').addEventListener('click',backup);$('recover').addEventListener('click',recover);
$('restore').addEventListener('click',()=>$('restore-file').click());
$('restore-file').addEventListener('change',async()=>{const file=$('restore-file').files[0];$('restore-file').value='';if(!file)return;
 if(file.size>P.MAX_BACKUP_BYTES){note('backupTooLarge',{},true);return}
 try{restoreState=P.parseBackup(await file.text());$('confirm-restore').checked=false;$('apply-restore').disabled=true;renderRestore();$('restore-dialog').showModal()}catch(err){fail(err?.code?err:{code:'restoreRead'})}});
$('confirm-restore').addEventListener('change',()=>$('apply-restore').disabled=!$('confirm-restore').checked);
$('restore-download').addEventListener('click',()=>locked?recover():backup());
$('apply-restore').addEventListener('click',()=>{if(!restoreState||!$('confirm-restore').checked)return;if(write(restoreState,{restore:true})){restoreState=null;$('restore-dialog').close();render();note('restored')}else $('restore-dialog').close()});
$('cancel-restore').addEventListener('click',()=>$('restore-dialog').close());
$('restore-dialog').addEventListener('close',()=>{restoreState=null;$('confirm-restore').checked=false;$('apply-restore').disabled=true});
$('print').addEventListener('click',()=>window.print());$('close-receipt').addEventListener('click',()=>$('receipt-dialog').close());
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){stale=true;render();note('storageChanged',{},true)}});
localize();
if(!storageAvailable)note('storageUnavailable',{},true);else if(locked)note('storageRead',{},true);
setInterval(render,60000);
