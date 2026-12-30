'use strict';
const P=window.Parking, $=id=>document.getElementById(id), key='anuad-parking-v1';
const newState=()=>({settings:JSON.parse(JSON.stringify(P.DEFAULTS)),active:[],history:[]});
let state, storageError=false;
try{const data=localStorage.getItem(key);state=data?JSON.parse(data):newState();if(!state.settings||!Array.isArray(state.active)||!Array.isArray(state.history))throw Error('Bad data');}catch{state=newState();storageError=true;}
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n);
const timestamp=s=>new Date(s).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
const day=s=>new Date(s).toLocaleDateString('en-IN');
function note(message,error=false){$('notice').textContent=message;$('notice').classList.toggle('error',error);$('notice').hidden=false;}
function save(next){try{localStorage.setItem(key,JSON.stringify(next));state=next;storageError=false;return true}catch{note('Cannot save records to this browser. Check storage availability before continuing.',true);return false}}
function cell(tr,txt){const td=document.createElement('td');td.textContent=txt;tr.append(td);return td;}
function vehicleCell(tr,e){const td=cell(tr,'');const strong=document.createElement('strong');strong.textContent=e.plate;const small=document.createElement('small');small.textContent=e.type;td.append(strong,small);}
function action(tr,label,fn){const td=cell(tr,'');const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);td.append(b);}
function empty(tbody,label){const tr=document.createElement('tr');const td=cell(tr,label);td.colSpan=4;td.className='empty';tbody.append(tr)}
function showReceipt(row){const d=$('receipt');d.replaceChildren();const title=document.createElement('h2');title.textContent=state.settings.name;d.append(title);const caption=document.createElement('p');caption.textContent='Parking receipt · '+row.id;d.append(caption);
 for(const [label,value] of [['Vehicle',row.plate],['Category',row.type],['Check-in',timestamp(row.enteredAt)],['Check-out',timestamp(row.leftAt)],['Hourly rate',money(row.rate)],['Recorded fee',money(row.amount)]]){const div=document.createElement('div');div.className='receipt-line';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;div.append(a,b);d.append(div);}
 const info=document.createElement('p');info.textContent='Parking record only. Not a tax invoice or payment confirmation.';d.append(info);$('receipt-dialog').showModal();}
function render(){
 $('lot-name').textContent=state.settings.name;$('occupied').textContent=state.active.length;$('capacity').textContent='of '+state.settings.capacity+' spaces';$('available').textContent=P.available(state.settings,state.active);
 const today=state.history.filter(e=>day(e.leftAt)===day(new Date()));$('departures').textContent=today.length;$('income').textContent=money(today.reduce((a,b)=>a+b.amount,0));
 $('rate-hint').textContent=money(state.settings.rates[$('type').value])+' / hour · rounded up';
 const active=$('active');active.replaceChildren();const query=P.cleanPlate($('search').value);
 const visible=state.active.filter(e=>e.plate.includes(query)||e.type.toUpperCase().includes(query));
 for(const e of visible){const tr=document.createElement('tr');vehicleCell(tr,e);cell(tr,timestamp(e.enteredAt));cell(tr,money(P.fee(e.enteredAt,new Date(Math.max(Date.now(),Date.parse(e.enteredAt))),e.rate)));action(tr,'Check out',()=>{try{const result=P.closeEntry(state,e.id,new Date());if(save(result.state)){render();note('Vehicle checked out. Fee recorded: '+money(result.record.amount));showReceipt(result.record)}}catch(err){note(err.message,true)}});active.append(tr)}
 if(!visible.length)empty(active,query?'No matching vehicles.':'No vehicles parked yet.');
 const history=$('history');history.replaceChildren();for(const e of state.history.slice(0,100)){const tr=document.createElement('tr');vehicleCell(tr,e);cell(tr,timestamp(e.leftAt));cell(tr,money(e.amount));action(tr,'Receipt',()=>showReceipt(e));history.append(tr)}if(!state.history.length)empty(history,'No completed parking records.');
}
$('entry').addEventListener('submit',e=>{e.preventDefault();try{const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 const next=P.addEntry(state,{plate:$('plate').value,type:$('type').value,now:new Date(),id});if(save(next)){$('plate').value='';render();note('Vehicle checked in.');$('plate').focus()}}catch(err){note(err.message,true)}});
$('type').addEventListener('change',render);$('search').addEventListener('input',render);
$('settings-toggle').addEventListener('click',()=>{const el=$('settings');el.hidden=!el.hidden;if(!el.hidden){$('name').value=state.settings.name;$('cap').value=state.settings.capacity;for(const type of P.VEHICLES)$('rate-'+type).value=state.settings.rates[type];$('name').focus()}});
$('settings-form').addEventListener('submit',e=>{e.preventDefault();try{const rates=Object.fromEntries(P.VEHICLES.map(t=>[t,$('rate-'+t).value]));const settings=P.validSettings($('name').value,$('cap').value,rates);if(settings.capacity<state.active.length)throw Error('Capacity cannot be below the currently parked count.');if(save({...state,settings})){$('settings').hidden=true;render();note('Settings saved. Existing tickets retain their original hourly rates.')}}catch(err){note(err.message,true)}});
$('export').addEventListener('click',()=>{const blob=new Blob([P.toCsv([...state.history,...state.active])],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='anuad-parking-records.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('print').addEventListener('click',()=>window.print());$('close-receipt').addEventListener('click',()=>$('receipt-dialog').close());
render();if(storageError)note('Existing records could not be read. Export or recover your previous browser data before recording vehicles.',true);
setInterval(render,60000);
