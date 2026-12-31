(function(root){
  'use strict';
  const VEHICLES = ['Bicycle','Motorcycle','Car','Other'];
  const DEFAULTS = {name:'AnuAd Parking', capacity:50, rates:{Bicycle:5,Motorcycle:10,Car:20,Other:20}};
  const MAX_BACKUP_BYTES=8*1024*1024;
  function error(code){const e=new Error(code);e.code=code;throw e}
  function cleanPlate(value) { return String(value ?? '').trim().toUpperCase().replace(/\s+/g,' '); }
  function fee(enteredAt, leftAt, rate) {
    const elapsed = new Date(leftAt).getTime() - new Date(enteredAt).getTime();
    if(!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(rate)||rate<0) error('invalidDuration');
    return Math.round(Math.max(1,Math.ceil(elapsed/3600000))*rate*100)/100;
  }
  function available(config, active) {return Math.max(0,config.capacity-active.length)}
  function addEntry(state, {plate,type,now,id}) {
    plate=cleanPlate(plate);
    if(!/^[A-Z0-9 -]{1,24}$/.test(plate)) error('invalidPlate');
    if(!VEHICLES.includes(type)) error('invalidType');
    if(state.active.some(x=>x.plate===plate)) error('duplicateVehicle');
    if(!available(state.settings,state.active)) error('full');
    if(!Number.isFinite(new Date(now).getTime())) error('invalidEntry');
    if(typeof id!=='string'||!id||state.active.some(x=>x.id===id)||state.history.some(x=>x.id===id)) error('invalidId');
    return {...state,active:[...state.active,{id,plate,type,enteredAt:new Date(now).toISOString(),rate:state.settings.rates[type]}]};
  }
  function closeEntry(state,id,now) {
    const entry=state.active.find(x=>x.id===id);
    if(!entry) error('notFound');
    if(!Number.isFinite(new Date(now).getTime())) error('invalidDuration');
    const leftAt=new Date(now).toISOString();
    const record={...entry,leftAt,amount:fee(entry.enteredAt,leftAt,entry.rate)};
    return {state:{...state,active:state.active.filter(x=>x.id!==id),history:[record,...state.history]},record};
  }
  function validSettings(name,capacity,rates) {
    name=String(name??'').trim(); capacity=Number(capacity);
    if(!name||name.length>70||!Number.isInteger(capacity)||capacity<1||capacity>10000) error('invalidSettings');
    const normalized={}; for(const type of VEHICLES){if(rates?.[type]===null||rates?.[type]===''||rates?.[type]===undefined)error('invalidRates');const n=Number(rates[type]);if(!Number.isFinite(n)||n<0||n>100000)error('invalidRates');normalized[type]=Math.round(n*100)/100;}
    return {name,capacity,rates:normalized};
  }
  function csvCell(v) {let s=String(v??''); if(/^[=+\-@\t\r\n]/.test(s))s="'"+s; return '"'+s.replace(/"/g,'""')+'"';}
  function toCsv(rows) {
    const fields=['id','plate','type','enteredAt','leftAt','rate','amount'];
    return [fields.join(','),...rows.map(r=>fields.map(k=>csvCell(r[k])).join(','))].join('\r\n');
  }
  function finiteDate(value){if(typeof value!=='string'||!Number.isFinite(Date.parse(value)))error('invalidBackup');return new Date(value).toISOString()}
  function normalizeState(state){
    if(!state||typeof state!=='object'||!state.settings||!Array.isArray(state.active)||!Array.isArray(state.history)||typeof state.settings.name!=='string')error('invalidBackup');
    const settings=validSettings(state.settings.name,state.settings.capacity,state.settings.rates);
    if(state.active.length>settings.capacity||state.active.length+state.history.length>50000)error('invalidBackup');
    const ids=new Set(),activePlates=new Set();
    function row(x,closed){
      if(!x||typeof x.id!=='string'||!x.id||x.id.length>120||ids.has(x.id)||typeof x.plate!=='string'||!VEHICLES.includes(x.type)||typeof x.rate!=='number'||!Number.isFinite(x.rate)||x.rate<0||x.rate>100000)error('invalidBackup');
      const plate=cleanPlate(x.plate);
      if(!/^[A-Z0-9 -]{1,24}$/.test(plate)||(!closed&&activePlates.has(plate)))error('invalidBackup');
      ids.add(x.id);if(!closed)activePlates.add(plate);
      const entry={id:x.id,plate,type:x.type,enteredAt:finiteDate(x.enteredAt),rate:x.rate};
      if(!closed)return entry;
      const leftAt=finiteDate(x.leftAt),expected=fee(entry.enteredAt,leftAt,entry.rate);
      if(typeof x.amount!=='number'||!Number.isFinite(x.amount)||Math.abs(x.amount-expected)>0.001)error('invalidBackup');
      return {...entry,leftAt,amount:expected};
    }
    return {settings,active:state.active.map(x=>row(x,false)),history:state.history.map(x=>row(x,true))};
  }
  function createBackup(state,now=new Date()){
    const data=normalizeState(state);
    return JSON.stringify({format:'anuad-parking',schemaVersion:1,createdAt:new Date(now).toISOString(),data},null,2);
  }
  function parseBackup(json){
    if(typeof json!=='string'||new TextEncoder().encode(json).length>MAX_BACKUP_BYTES)error('backupTooLarge');
    let payload;try{payload=JSON.parse(json)}catch{error('invalidBackup')}
    if(!payload||payload.format!=='anuad-parking'||payload.schemaVersion!==1)error('invalidBackup');
    return normalizeState(payload.data);
  }
  const api={VEHICLES,DEFAULTS,MAX_BACKUP_BYTES,cleanPlate,fee,available,addEntry,closeEntry,validSettings,toCsv,normalizeState,createBackup,parseBackup};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Parking=api;
})(typeof window!=='undefined'?window:globalThis);
