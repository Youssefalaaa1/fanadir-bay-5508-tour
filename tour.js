const rooms = {"living": "Living & dining", "kitchen": "Kitchen", "pool": "Pool terrace", "stairs": "Staircase", "landing": "Landing", "sitting": "Sitting room", "double": "Double bedroom", "twin": "Twin bedroom", "bath": "Bathroom"};
const el = id => document.getElementById(id);
const warmed = new Set();
let viewer;
function selectRoom(id) {
  el('room').textContent = rooms[id];
  document.querySelectorAll('nav button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.room === id)));
  el('pano').style.backgroundImage = 'url('+id+'.webp)';
}
// Angles locate walkable approaches in each equirectangular panorama.
const routes = {"living": [["kitchen", -18, -8, 0], ["pool", 115, -15, 175]], "kitchen": [["living", 132, -15, 135], ["stairs", -87, -8, 0]], "pool": [["living", 0, -16, -5]], "stairs": [["landing", -8, -6, 0], ["kitchen", -151, -12, 0], ["sitting", 115, -12, 48]], "landing": [["stairs", 89, -24, 164], ["double", -95, -9, 0], ["twin", -32, -10, 0], ["bath", -65, -9, -40]], "sitting": [["stairs", 90, -10, 0]], "double": [["landing", 145, -10, 0]], "twin": [["landing", 132, -12, 0]], "bath": [["landing", 142, -12, 0]]};
const scenes = {};
for (const [id,label] of Object.entries(rooms)) {
  scenes[id] = {type:'equirectangular',panorama:id+'.webp',hfov:100,pitch:0,yaw:id === "sitting" ? 48 : 0,hotSpots:routes[id].map(([dest,yaw,pitch,targetYaw]) => ({type:"scene",sceneId:dest,text:rooms[dest],yaw,pitch,targetYaw,targetPitch:0}))};
  const button = document.createElement('button');
  button.textContent = label;
  button.dataset.room = id;
  button.onclick = () => { if (viewer && viewer.getScene() !== id) viewer.loadScene(id); else if (!viewer) selectRoom(id); };
  document.querySelector('nav').append(button);
  const card = document.createElement('button');
  card.className = 'card';
  card.setAttribute('aria-label', label);
  const photo = document.createElement('img');
  photo.src = 'photo-' + id + '.webp';
  photo.alt = '';
  card.append(photo, document.createTextNode(label));
  card.onclick = () => enterRoom(id, card);
  el('cards').append(card);
}
function fallback() {
  if (viewer) viewer.destroy();
  viewer = null;
  el('hint').textContent = 'Panoramic image preview · Select a room to move';
}
let opener;
el('enter').onclick = () => enterRoom('living', el('enter'));
function enterRoom(id, trigger) {
  opener = trigger;
  el('overview').hidden = true;
  el('tour').hidden = false;
  selectRoom(id);
  el('hint').textContent = 'Drag to look around · Tap an arrow to move';
  try {
    viewer = pannellum.viewer('pano',{default:{firstScene:id,sceneFadeDuration:1,autoLoad:true,showFullscreenCtrl:false,minHfov:45,maxHfov:115,showControls:true},scenes});
    viewer.on('scenechange',selectRoom);
    viewer.on('error',fallback);
    viewer.on('load', () => {
      if (navigator.connection?.saveData) return;
      for (const name of Object.keys(rooms)) {
        if (name === id || warmed.has(name)) continue;
        warmed.add(name);
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'image';
        link.href = name + '.webp';
        document.head.append(link);
      }
    });
  } catch { fallback(); }
  el('back').focus();
};
el('back').onclick = () => {
  if (viewer) viewer.destroy();
  viewer = null;
  el('tour').hidden = true;
  el('overview').hidden = false;
  opener.focus();
};
