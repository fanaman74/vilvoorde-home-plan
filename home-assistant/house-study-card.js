// Install alongside the standalone index.html on the Home Assistant origin.
// Entity selection belongs to dashboard configuration, never the public bundle.
const viewerURL = new URL('./index.html', import.meta.url);
viewerURL.search = new URL(import.meta.url).search;

const names = new Set(['Dining','Lounge','Kitchen','Hall','Utility / WC',
  'Bedroom','Blue room','Red room','Bathroom','Loft','Desk','Storage',
  'Utilities','Lawn','Outbuilding','Store','Garage','Drive']);

function readRoom(hass, config) {
  const values = {};
  const labels = [];
  if (config.light) {
    const light = hass.states[config.light];
    if (light?.state === 'off') values.light = 0;
    if (light?.state === 'on') {
      const bri = light.attributes?.brightness;
      values.light = Number.isFinite(bri) ? Math.min(1,Math.max(1,bri)/255) : 1;
    }
    labels.push(values.light === undefined ? 'Light unavailable' : values.light ? 'On' : 'Off');
  }
  if (config.temperature) {
    const temp = hass.states[config.temperature];
    const unit = temp?.attributes?.unit_of_measurement;
    if (temp?.state?.trim() && Number.isFinite(Number(temp.state)) && ['°C','°F','K'].includes(unit)) {
      values.temperature = Number(temp.state).toFixed(1) + ' ' + unit;
    }
    labels.push(values.temperature || 'Temperature unavailable');
  }
  return {values, labels};
}

class HouseStudyCard extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({mode:'open'});
    shadow.innerHTML = `
      <style>
        :host{display:block}
        ha-card{display:block;overflow:hidden}
        iframe{width:100%;height:clamp(480px,74dvh,900px);border:0;display:block}
        section{display:flex;gap:8px;flex-wrap:wrap;padding:10px}
        button{font:inherit;border:1px solid var(--divider-color);border-radius:16px;
          color:var(--primary-text-color);background:var(--card-background-color);
          padding:9px 13px;cursor:pointer}
        button[aria-disabled=true]{opacity:.65;cursor:default}
      </style>
      <ha-card>
        <iframe title="House study" referrerpolicy="no-referrer"></iframe>
        <section aria-label="Room devices"></section>
      </ha-card>`;
    this.frame = shadow.querySelector('iframe');
    this.devices = shadow.querySelector('section');
    this.frame.addEventListener('load', () => { this.last = ''; this.sync(); });
  }

  setConfig(config) {
    if (viewerURL.origin !== location.origin) throw new Error('Install the card on the Home Assistant origin.');
    if (!Array.isArray(config.rooms) || !config.rooms.length) throw new Error('Add a rooms list.');
    const seen=new Set();
    for (const room of config.rooms) {
      if (!room || !names.has(room.name) || seen.has(room.name)) throw new Error('Use a unique room name from the model.');
      seen.add(room.name);
      if (!room.light && !room.temperature) throw new Error('Select a light or temperature sensor.');
      if (room.light && !/^light\.[a-z0-9_]+$/.test(room.light)) throw new Error('Expected a light entity.');
      if (room.temperature && !/^sensor\.[a-z0-9_]+$/.test(room.temperature)) throw new Error('Expected a sensor entity.');
    }
    this.rooms=config.rooms;
    this.devices.replaceChildren();
    this.buttons = this.rooms.map(room=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=room.name;
      button.addEventListener('click',()=>{
        const entityId=room.light || room.temperature;
        if (!this.current?.states[entityId]) return;
        this.dispatchEvent(new CustomEvent('hass-more-info',{
          bubbles:true, composed:true, detail:{entityId},
        }));
      });
      this.devices.append(button);
      return button;
    });
    this.last='';
    if (!this.frame.hasAttribute('src')) this.frame.src = viewerURL.href;
    this.sync();
  }
  set hass(value) { this.current = value; this.sync(); }
  getCardSize() { return 11; }
  getGridOptions() { return {columns:'full',rows:'auto'}; }
  sync() {
    if (!this.rooms || !this.current) return;
    const readings={};
    this.rooms.forEach((room,i)=>{
      const {values, labels}=readRoom(this.current,room);
      readings[room.name]=values;
      const button=this.buttons[i];
      const text=[room.name,...labels].join(' · ');
      if(button.textContent!==text) button.textContent=text;
      const disabled=!this.current.states[room.light || room.temperature];
      if(button.disabled!==disabled) {
        button.disabled=disabled;
        button.setAttribute('aria-disabled',String(disabled));
      }
    });
    const serialized=JSON.stringify(readings);
    if (serialized===this.last) return;
    const frame=this.frame.contentWindow;
    // Never pass readings to a redirect or an unrelated frame.
    if (!frame || this.frame.contentDocument?.URL!==viewerURL.href || !frame.houseModel?.setReadings) return;
    frame.houseModel.setReadings(readings);
    this.last=serialized;
  }
}
if(!customElements.get('house-study-card')) customElements.define('house-study-card',HouseStudyCard);
