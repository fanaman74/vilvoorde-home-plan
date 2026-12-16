import assert from 'node:assert/strict';

// Minimal elements for a local card contract test. No server, login or devices.
class Element {
  constructor() { this.events={}; this.items=[]; }
  addEventListener(type,fn) { this.events[type]=fn; }
  append(child) { this.items.push(child); }
  setAttribute(name,value) { this[name]=value; }
  hasAttribute(name) { return name in this; }
  replaceChildren() { this.items=[]; }
  dispatchEvent(event) { this.lastEvent=event; }
  attachShadow() {
    const frame=new Element(), section=new Element();
    return { querySelector: name=>name==='iframe'?frame:section };
  }
}
let Registered;
globalThis.HTMLElement=Element;
globalThis.document={createElement:()=>new Element()};
globalThis.customElements={get:()=>Registered, define:(tag,ctor)=>{ Registered=ctor; }};
globalThis.location={origin:new URL(import.meta.url).origin};
await import('../home-assistant/house-study-card.js');
const card=new Registered();
const rooms=[{name:'Lounge',light:'light.example',temperature:'sensor.example'}];
assert.throws(()=>card.setConfig({rooms:[...rooms,...rooms]}));
assert.throws(()=>card.setConfig({rooms:[{name:'Hall',light:'lock.example'}]}));
card.setConfig({rooms});
const input={
  'light.example':{state:'on',attributes:{brightness:153}},
  'sensor.example':{state:'20.48',attributes:{unit_of_measurement:'°C'}},
  'sensor.private':{state:'excluded'},
};
const calls=[];
card.frame.contentWindow={houseModel:{setReadings:data=>calls.push(data)}};
card.frame.contentDocument={URL:'about:blank'};
card.hass={states:input};
assert.equal(calls.length,0);
card.frame.contentDocument.URL=card.frame.src;
card.frame.events.load();
assert.deepEqual(calls,[{Lounge:{light:.6,temperature:'20.5 °C'}}]);
card.hass={states:input};
assert.equal(calls.length,1);
card.buttons[0].events.click();
assert.equal(card.lastEvent.type,'hass-more-info');
assert.equal(card.lastEvent.detail.entityId,'light.example');
card.hass={states:{'light.example':{state:'off'}}};
assert.deepEqual(calls[1],{Lounge:{light:0}});
card.hass={states:{}};
assert.deepEqual(calls[2],{Lounge:{}});
assert.equal(card.buttons[0].disabled,true);
card.frame.contentDocument=null;
card.hass={states:input};
assert.equal(calls.length,3);
console.log('House study card checks passed.');
