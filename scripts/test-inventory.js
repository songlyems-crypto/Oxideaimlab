'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../js/inventory.js'),'utf8');
function makeInventory(){
  const values=new Map();
  const context={
    WS:{quests:{onCraft(){}},survival:{consume(){return true}},ui:{updateBars(){},debug(){}}},
    localStorage:{getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)}
  };
  vm.runInNewContext(source,context,{filename:'js/inventory.js'});
  return {inventory:context.WS.inventory,values};
}
const first=makeInventory(),inv=first.inventory;
assert.equal(inv.add('wood',250),true);
assert.deepEqual(Array.from(inv.getStacks('wood')),[100,100,50]);
assert.equal(inv.splitStack('wood',0,40),true);
assert.deepEqual(Array.from(inv.getStacks('wood')),[60,40,100,50]);
assert.equal(inv.moveStack('wood',3,0),true);
assert.deepEqual(Array.from(inv.getStacks('wood')),[50,60,40,100]);
assert.equal(inv.mergeStacks('wood'),true);
assert.deepEqual(Array.from(inv.getStacks('wood')),[100,100,50]);
assert.equal(inv.assign(0,'wood'),true);
assert.equal(inv.select('wood'),true);
const saved=JSON.parse(JSON.stringify(inv.snapshot()));
const second=makeInventory(),restored=second.inventory;
restored.restore(saved);
assert.equal(restored.data.wood,250);
assert.deepEqual(Array.from(restored.getStacks('wood')),[100,100,50]);
assert.equal(restored.hotbar[0],'wood');
assert.equal(restored.selected,'wood');
assert.equal(restored.useTool('axe'),null);
restored.add('axe',1);
let broken=null;
for(let i=0;i<13;i++)broken=restored.useTool('axe');
assert.equal(broken.broken,true);
assert.equal(restored.data.axe,0);
assert.equal(restored.craft('axe'),false);
restored.add('wood',5);restored.add('stone',4);
assert.equal(restored.craft('axe'),true);
assert.equal(restored.data.axe,1);
assert.equal(restored.use('food'),true);
assert.equal(restored.data.food,4);
console.log('Inventory tests passed: stack caps, split, reorder, merge, snapshot/restore, durability, crafting and consumables.');
