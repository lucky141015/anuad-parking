(function(root){
  'use strict';
  const VEHICLES = ['Bicycle','Motorcycle','Car','Other'];
  const DEFAULTS = {name:'AnuAd Parking', capacity:50, rates:{Bicycle:5,Motorcycle:10,Car:20,Other:20}};
  function cleanPlate(value) { return String(value ?? '').trim().toUpperCase().replace(/\s+/g,' '); }
  function fee(enteredAt, leftAt, rate) {
    const elapsed = new Date(leftAt).getTime() - new Date(enteredAt).getTime();
    if(!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(rate)||rate<0) throw Error('Invalid parking duration or rate.');
    return Math.round(Math.max(1,Math.ceil(elapsed/3600000))*rate*100)/100;
  }
  function available(config, active) {return Math.max(0,config.capacity-active.length)}
  function addEntry(state, {plate,type,now,id}) {
    plate=cleanPlate(plate);
    if(!/^[A-Z0-9 -]{1,24}$/.test(plate)) throw Error('Enter a valid plate or bicycle tag (1–24 letters, numbers, spaces or hyphens).');
    if(!VEHICLES.includes(type)) throw Error('Invalid vehicle category.');
    if(state.active.some(x=>x.plate===plate)) throw Error('This vehicle is already checked in.');
    if(!available(state.settings,state.active)) throw Error('Parking is full.');
    if(!Number.isFinite(new Date(now).getTime())) throw Error('Invalid entry time.');
    return {...state,active:[...state.active,{id,plate,type,enteredAt:new Date(now).toISOString(),rate:state.settings.rates[type]}]};
  }
  function closeEntry(state,id,now) {
    const entry=state.active.find(x=>x.id===id);
    if(!entry) throw Error('Vehicle not found.');
    const leftAt=new Date(now).toISOString();
    const record={...entry,leftAt,amount:fee(entry.enteredAt,leftAt,entry.rate)};
    return {state:{...state,active:state.active.filter(x=>x.id!==id),history:[record,...state.history]},record};
  }
  function validSettings(name,capacity,rates) {
    name=String(name).trim(); capacity=Number(capacity);
    if(!name||name.length>70||!Number.isInteger(capacity)||capacity<1||capacity>10000) throw Error('Enter a lot name and capacity between 1 and 10,000.');
    const normalized={}; for(const type of VEHICLES){const n=Number(rates[type]);if(!Number.isFinite(n)||n<0||n>100000)throw Error('Hourly rates must be 0–100,000.');normalized[type]=Math.round(n*100)/100;}
    return {name,capacity,rates:normalized};
  }
  function csvCell(v) {let s=String(v??''); if(/^[=+\-@\t\r\n]/.test(s))s="'"+s; return '"'+s.replace(/"/g,'""')+'"';}
  function toCsv(rows) {
    const fields=['id','plate','type','enteredAt','leftAt','rate','amount'];
    return [fields.join(','),...rows.map(r=>fields.map(k=>csvCell(r[k])).join(','))].join('\r\n');
  }
  const api={VEHICLES,DEFAULTS,cleanPlate,fee,available,addEntry,closeEntry,validSettings,toCsv};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Parking=api;
})(typeof window!=='undefined'?window:globalThis);
