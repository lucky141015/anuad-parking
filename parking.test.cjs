const test=require('node:test'),assert=require('node:assert/strict'),P=require('./parking.js');
const start='2026-12-30T00:00:00.000Z';
const base=()=>({settings:{...P.DEFAULTS,rates:{...P.DEFAULTS.rates},capacity:1},active:[],history:[]});
const add=(state,plate='BIKE-01',type='Bicycle')=>P.addEntry(state,{plate,type,now:start,id:'1'});
test('rounded hourly calculations',()=>{assert.equal(P.fee(start,'2026-12-30T00:01:00Z',5),5);assert.equal(P.fee(start,'2026-12-30T01:01:00Z',5),10);assert.equal(P.fee(start,start,0),0);assert.throws(()=>P.fee(start,'2026-12-29T23:00:00Z',5))});
test('check-in records normalized identifier and rate',()=>{const s=add(base(),'  bike-01 ');assert.equal(s.active[0].plate,'BIKE-01');assert.equal(s.active[0].rate,5);assert.equal(P.available(s.settings,s.active),0)});
test('duplicate vehicles and capacity limits are rejected',()=>{const s=add(base());assert.throws(()=>add(s),{code:'duplicateVehicle'});assert.throws(()=>add(s,'BIKE-02'),{code:'full'})});
test('checkout records fee and frees a space',()=>{const s=add(base());const r=P.closeEntry(s,'1','2026-12-30T01:10:00Z');assert.equal(r.record.amount,10);assert.equal(r.state.active.length,0);assert.equal(r.state.history.length,1)});
test('existing entry preserves its rate after settings change',()=>{const s=add(base());s.settings.rates.Bicycle=99;assert.equal(P.closeEntry(s,'1',start).record.amount,5)});
test('invalid settings and plates rejected',()=>{assert.throws(()=>P.validSettings('',0,{}));assert.throws(()=>add(base(),'<script>'));assert.throws(()=>add(base(),'TAG','Plane'))});
test('CSV quotes values and mitigates formula injection',()=>{const csv=P.toCsv([{id:'1',plate:'=2+2',type:'Bicycle',amount:5}]);assert.ok(csv.includes('"\'=2+2"'));assert.ok(csv.includes('"5"'))});
test('full JSON backup round trip preserves both active and completed records',()=>{
 let s=add(base(),'BIKE-01');let c=P.closeEntry(s,'1','2026-12-30T01:10:00Z').state;
 c=P.addEntry(c,{plate:'CAR-02',type:'Car',now:start,id:'2'});
 assert.deepEqual(P.parseBackup(P.createBackup(c,new Date(start))),c);
});
test('restore rejects malformed JSON, wrong schema and arbitrary CSV',()=>{
 for(const data of ['not json','{"schemaVersion":1}','id,plate','{"format":"anuad-parking","schemaVersion":99,"data":{}}'])assert.throws(()=>P.parseBackup(data),{code:'invalidBackup'});
});
test('restore rejects duplicate identifiers, overcapacity and forged recorded fees',()=>{
 let s=add(base());
 assert.throws(()=>P.normalizeState({...s,history:[{...s.active[0],leftAt:start,amount:5}]}),{code:'invalidBackup'});
 assert.throws(()=>P.normalizeState({...s,active:[...s.active,{...s.active[0],id:'2',plate:'BIKE-02'}]}),{code:'invalidBackup'});
 let c=P.closeEntry(s,'1',start).state;c.history[0].amount=2000;
 assert.throws(()=>P.normalizeState(c),{code:'invalidBackup'});
});
test('restore rejects a repeated active plate even when IDs differ',()=>{
 const s=add({...base(),settings:{...base().settings,capacity:2}});
 assert.throws(()=>P.normalizeState({...s,active:[...s.active,{...s.active[0],id:'2'}]}),{code:'invalidBackup'});
});
test('restore rejects an invalid timestamp and unknown vehicle category',()=>{
 const s=add(base());
 assert.throws(()=>P.normalizeState({...s,active:[{...s.active[0],enteredAt:'invalid'}]}),{code:'invalidBackup'});
 assert.throws(()=>P.normalizeState({...s,active:[{...s.active[0],type:'Boat'}]}),{code:'invalidBackup'});
});
test('restore rejects oversized files',()=>{
 assert.throws(()=>P.parseBackup('x'.repeat(P.MAX_BACKUP_BYTES+1)),{code:'backupTooLarge'});
});
test('entry cannot reuse a completed ticket identifier',()=>{
 let s=P.closeEntry(add(base()),'1',start).state;
 assert.throws(()=>add(s,'BIKE-02'),{code:'invalidId'});
});
test('translations cover identical keys and interpolate values',()=>{
 const I=require('./i18n.js');
 assert.deepEqual(Object.keys(I.dictionaries.en).sort(),Object.keys(I.dictionaries.te).sort());
 for(const k of Object.keys(I.dictionaries.en)){assert.ok(I.dictionaries.te[k].length>0);assert.deepEqual([...I.dictionaries.en[k].matchAll(/\{(\w+)\}/g)].map(x=>x[1]).sort(),[...I.dictionaries.te[k].matchAll(/\{(\w+)\}/g)].map(x=>x[1]).sort())}
 assert.equal(I.translate('en','restoreSummary',{name:'Demo',active:2,history:3}),'Backup: Demo — 2 parked, 3 completed records.');
 assert.ok(I.translate('te','hourly',{amount:'₹5'}).includes('₹5'));
});
