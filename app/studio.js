// The page itself: its state, the tasks and messages drawer, pop-ups and actions. Everything else builds on this file.
const $ = q => document.querySelector(q);
const stage = $('#stage');
const projectList = (() => {
  try {
    const data = JSON.parse($('meta[name=studio-projects]').content);
    if (
      Array.isArray(data) &&
      data.length &&
      data.every(p => typeof p.name === 'string' && /^#[a-f0-9]{6}$/i.test(p.color))
    )
      return data;
  } catch {}
  return [{ name: 'Studio', color: '#58caff' }];
})();
// Queue records and notes use the full list's indices. Only the floor slots are compacted.
const rooms = projectList.map(p => p.name);
const colors = projectList.map(p => p.color);
const visibleRoom = i => ! !projectList[i] && !projectList[i].archived;
const bayIds = rooms.flatMap((_, i) => i && visibleRoom(i) ? [i] : []);
const bays = bayIds.length;
const bayScale = Math.min(1, 3 / Math.max(1, bays));
// Everyone at the table. The first two come with the page; the rest of the team is in the page's own data. An agent that left
// keeps its number, because old tasks and messages point at it.
const crewList = JSON.parse($('meta[name=studio-team]').content);
window.StudioIcons?.dress(crewList); // what was chosen on the Team page
const seated = crewList.map((a, i) => i).filter(i => !crewList[i].off);
const names = crewList.map(a => a.name);
const faces = crewList.map(a => a.face || '');
const everyoneWord = seated.length > 2 ? 'everyone' : 'both';
const nextSeat = i => seated[(seated.indexOf(i) + 1) % seated.length];
const teamOf = t => t.who || [0, 1];
const teamName = t => teamOf(t).length === 2 && !t.who ? 'Both' : teamOf(t).map(i => names[i]).join(', ');
// Which agents a sentence names, by number.
const namedIn = text => seated.filter(i => new RegExp(
  '(^|[^\\p{L}])(' + names[i] + '|' + crewList[i].id + ')(?![\\p{L}])',
  'iu'
).test(text));
const anyName = '(?:' + [...seated.flatMap(i => [names[i], crewList[i].id])].join('|') + ')';
// A picture of the owner's own goes first, then the figure from the Floor.
const faceOf = i =>
  faces[i]
    ? '<img class=face alt="" src="' + faces[i] + '">'
    : window.StudioIcons?.of(names[i], tints[i]) || names[i][0];
const called = w => w === 'owner' ? 'OwnerName' : crewList.find(a => a.id === w)?.name || w;
const tints = crewList.map(a => window.StudioFigures ? StudioFigures.pick(a.name, a.color).color : a.color);
const points = rooms.map((_, i) =>
  i && visibleRoom(i) ? [(bayIds.indexOf(i) - (bays - 1) / 2) * 4 * bayScale, 0, -2.5] : [0, 0, 2.55]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');
function bt(t, a, i = '', c = '') {
  return '<button class="' + c + '" data-a="' + a + '" data-i="' + i + '">' + t + '</button>';
}
const dot = i => '<i class=dot style="--t:' + colors[i] + '"></i>';
$('#labels').innerHTML = rooms.map((r, i) =>
  visibleRoom(i)
    ? '<button class=label data-a=room data-i="' +
      i +
      '" title="' +
      esc(r) +
      '">' +
      dot(i) +
      '<span>' +
      esc(r) +
      '</span></button>'
    : '').join('');
const glyphs = {
  pin: 'M9 3h6M10 3l-1 7-4 4h14l-4-4-1-7M12 14v7',
  home: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',
  notes: 'M5 3h14v18H5z M9 3v18 M12 8h4 M12 12h4',
  history: 'M3 12a9 9 0 1 0 3-7L3 8 M3 3v5h5 M12 7v6l4 2',
  chat: 'M3 4h18v13H9l-6 4z M7 9h10 M7 13h6',
  graph: 'M11 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M16 16a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M6 15l6-8m2 0 4 6M8 18l8-2',
  work: 'M3 6l2 2 4-5 M12 6h9 M3 15l2 2 4-5 M12 15h9',
  palette: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  dictate: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3',
  voice: 'M3 10v4 M7 6v12 M12 2v20 M17 6v12 M21 9v6',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M9 9a3 3 0 1 1 4 3l-1 2 M12 17h.1'
};
function icon(id) {
  return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyphs[id] + '"/></svg>';
}
let floorPanel = $('#stage').parentElement;
floorPanel.id = 'floorPanel';
let rail = document.createElement('section');
rail.id = 'rail';
$('#layout').prepend(rail);
rail.innerHTML =
  '<div class=eyebrow>Workspace</div>' +
    [
      ['home', 'Studio floor'],
      ['work', 'Tasks'],
      ['notes', 'Project notes'],
      ['map', 'Graph view'],
      ['history', 'History']
    ].map(([k, v]) => bt(icon(k === 'map' ? 'graph' : k) + v, k)).join('') +
    '<div class="eyebrow roomsTitle">Rooms<button data-a=addproject class=manage aria-label="Manage projects" title="Manage projects">···</button></div><div id=roomlist></div>' +
    bt('＋ Add project', 'addproject', '', 'link') +
    '<div class=eyebrow>Team</div><div id=team></div><div id=recent></div>';
$('header b').insertAdjacentHTML('beforeend', '<span>Studio</span>');
$('#voiceSettings').insertAdjacentHTML('afterbegin', icon('voice'));
for (let k of ['chat', 'palette', 'help']) {
  let el = $('header [data-a=' + k + ']');
  el.prepend();
  el.insertAdjacentHTML('afterbegin', icon(k));
}
$('#stage').insertAdjacentHTML('afterend', '<section id=library hidden></section>');
$('#source').parentElement.hidden = true;
$('#stage').insertAdjacentHTML(
  'beforeend',
  '<div id=sceneTitle></div><div id=tracking></div><div class=reticle aria-hidden=true></div>'
);
$('#sceneTitle').textContent = '3D   /   OVERVIEW';
let libMode = '';
let libraryRoom = 0;
let activeName = '';
let jump = () => {};
// The rooms in order: [group name, [room numbers]], those without a group first.
const roomGroups = () => {
  const by = new Map([['', []]]);
  projectList.forEach((p, i) => {
    if (!visibleRoom(i)) return;
    const g = p.group || '';
    if (!by.has(g)) by.set(g, []);
    by.get(g).push(i);
  });
  return [...by].filter(([, l]) => l.length).sort(([a], [b]) => a.localeCompare(b));
};
const folded = new Set(
  (() => {
    try {
      return JSON.parse(localStorage.getItem('rooms:folded')) || [];
    } catch {
      return [];
    }
  })()
);
function foldRooms(g) {
  folded.has(g) ? folded.delete(g) : folded.add(g);
  try {
    localStorage.setItem('rooms:folded', JSON.stringify([...folded]));
  } catch {}
  side();
}
document.addEventListener('click', e => {
  const g = e.target.closest?.('.roomGroup');
  if (g) foldRooms(g.dataset.group);
});
document.addEventListener('keydown', e => {
  const g = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.roomGroup');
  if (!g) return;
  e.preventDefault();
  const name = g.dataset.group;
  foldRooms(name);
  [...document.querySelectorAll('.roomGroup')].find(x => x.dataset.group === name)?.focus();
});
function side() {
  const roomRow = (r, i) =>
    visibleRoom(i)
      ? bt(
        dot(i) +
          '<span class=roomName title="' +
          esc(r) +
          '">' +
          esc(r) +
          '</span><span class=right>' +
          tickets.filter(t => t.r === i && t.s !== 'Done').length +
          '</span>',
        'room',
        i,
        room === i ? 'on' : ''
      )
      : '';
  // Rooms without a group come first. A group folds away with a tap; the room you are in always shows.
  $('#roomlist').innerHTML = roomGroups().map(([g, list]) =>
    !g
      ? list.map(i => roomRow(rooms[i], i)).join('')
      : '<div class=roomGroup role=button tabindex=0 data-group="' +
        esc(g) +
        '" aria-expanded=' +
        !folded.has(g) +
        '>' +
        esc(g) +
        '<span>' +
        list.length +
        '</span></div>' +
        list.filter(i => !folded.has(g) || i === room).map(i => roomRow(rooms[i], i)).join('')).join('');
  const manager = $('#rail .link[data-a=addproject]');
  manager.hidden = bayIds.length >= 6 && !window.Workspace?.projects;
  manager.textContent = bayIds.length >= 6 ? 'Manage projects' : '＋ Add project';
  $('#rail .manage').hidden = !window.Workspace?.projects;
  manager.title = 'Add, rename, archive or restore projects';
  $('#sceneTitle').textContent = room < 0 ? '3D   /   OVERVIEW' : '3D   /   ' + rooms[room].toUpperCase();
  let tag = $('#projectTag');
  if (!tag) {
    tag = document.createElement('small');
    tag.id = 'projectTag';
    $('#compose').prepend(tag);
  }
  tag.textContent = current() > 0 ? 'Project · ' + rooms[current()] : '';
  $('#msg').placeholder = current() > 0 ? 'Message about ' + rooms[current()] + '…' : 'Write to the office…';
  $('#team').innerHTML = seated.map(i => bt(
    '<span class=avatar style="--t:' + tints[i] + '">' + faceOf(i) + '</span>' + names[i] + icon('chat'),
    'direct',
    i
  )).join('');
  $('#recent').innerHTML =
    notes.length
      ? '<div class=eyebrow>Recent notes</div>' +
        notes
          .map((n, i) => [n, i])
          .filter(([n]) => visibleRoom(n.r))
          .sort(([a], [b]) => b.time.localeCompare(a.time))
          .slice(0, 4)
          .map(([n, i]) => bt('<span>' + esc(n.title) + '</span>', 'read', i))
          .join('')
      : '';
  $('#rail [data-a=home]').classList.toggle('on', !libMode && room < 0 && focusAgent < 0);
  for (let [k, v] of [['notes', 'library'], ['map', 'map']])
    $('#rail [data-a=' + k + ']').classList.toggle('on', libMode === v);
  $('h1').textContent =
    libMode
      ? rooms[libraryRoom] + ' / ' + (libMode === 'map' ? 'Graph' : 'Notes')
      : room < 0
      ? 'Studio floor'
      : rooms[room];
  $('#tracking').innerHTML = people.map((a, i) =>
    '<button data-busy="' +
      (states[i] === 'Working') +
      '" data-a="person" data-i="' +
      i +
      '" style="--t:' +
      tints[i] +
      '">' +
      names[i] +
      '</button>').join('');
  if (!libMode) redraw();
  window.dispatchEvent(new Event('studio-context'));
}
let redraw = () => {};
function returnFloor() {
  libMode = '';
  $('#library').hidden = true;
  $('#stage').hidden = false;
  redraw();
}
function library(mode, r = current(), title = '') {
  if (!visibleRoom(r)) return tell('Restore this project first.');
  dlg.close();
  libMode = mode;
  libraryRoom = r;
  activeName = title;
  $('#stage').hidden = true;
  $('#library').hidden = false;
  renderLibrary();
  side();
}
function renderLibrary() {
  let el = $('#library');
  let r = libraryRoom;
  let idx = locate(r, activeName);
  let n = notes[idx];
  let heading =
    '<div class=row>' +
      bt('‹ Floor', 'backfloor', '', 'light') +
      '<select aria-label="Notes project" id=libsel>' +
      options(rooms, r) +
      '</select>' +
      bt('Notes', 'library', r, libMode === 'library' ? 'on' : '') +
      bt('Graph', 'map', r, libMode === 'map' ? 'on' : '') +
      bt('＋ Note', 'addnote', r, 'primary right') +
      '</div>';
  let content =
    libMode === 'map'
      ? graph(r)
      : n
      ? '<div class=row>' +
        bt('‹ All notes', 'library', r, 'link') +
        bt('Edit', 'edit', idx, 'light') +
        bt('Ask team', 'ask', idx, 'primary') +
        '</div><h2>' +
        esc(n.title) +
        '</h2><div class=note>' +
        markdown(n) +
        '</div><h3>Backlinks</h3>' +
        (notes.map((m, k) => links(m).includes(idx) ? bt(esc(m.title), 'read', k, 'link') : '').join('') ||
          '<small>No backlinks</small>') +
        related(idx)
      : '<input type=search id=libfind placeholder="Filter notes and #tags"><div id=libraryList></div>' +
        bt('Files & decisions', 'browse', r, 'link');
  el.innerHTML = heading + '<div class=paper>' + content + '</div>';
  $('#libsel').onchange = e => library(libMode, +e.target.value);
  let search = $('#libfind');
  if (search) {
    search.oninput = () => {
      $('#libraryList').innerHTML =
        notes.map((m, k) =>
          m.r === r && (m.title + ' ' + m.text).toLowerCase().includes(search.value.toLowerCase())
            ? bt(esc(m.title) + '<small>' + esc(m.text.slice(0, 94)) + '</small>', 'read', k, 'option')
            : '').join('') ||
          '<p>No matching notes.</p>';
    };
    search.oninput();
  }
  el.querySelectorAll('[data-a=note]').forEach(b => b.dataset.a = 'read');
  el.querySelectorAll('.graph button').forEach(b => {
    b.onmouseenter = () => {
      let k = +b.dataset.i;
      el.querySelectorAll('.graph button').forEach(t => {
        let j = +t.dataset.i;
        t.style.opacity = k === j || links(notes[j]).includes(k) || links(notes[k]).includes(j) ? 1 : .32;
      });
    };
    b.onmouseleave = () => el.querySelectorAll('.graph button').forEach(t => t.style.opacity = 1);
  });
}
function together(t) {
  if (t.s === 'Done' || t.posted) return tell('This task has already been posted or closed.');
  if ($('#msg').value.trim()) {
    tell('Finish your current message first.');
    return;
  }
  currentRoom = 'handoffs';
  currentTo = 'both';
  $('#msg').value =
    '[' +
      rooms[t.r] +
      '] ' +
      t.t +
      '\n' +
      names[t.a] +
      ' leads. ' +
      names[nextSeat(t.a)] +
      ', coordinate a separate part and review the result together. Confirm ownership before editing.\n' +
      t.body;
  teamDraft = $('#msg').value;
  chat();
  $('#delivery').textContent = 'Team draft · review before sending to both.';
}

let room = -1;
let tab = 0;
let focusAgent = -1;
let people = [];
let setView = () => {};
let move = () => {};
let animate = true;
function build() {
  const T = THREE;
  const S = new T.Scene();
  const cam = new T.OrthographicCamera(-8, 8, 6, -6, .1, 100);
  const renderer = new T.WebGLRenderer({ canvas: $('canvas'), antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.25, devicePixelRatio)));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  let hemi = new T.HemisphereLight(0xccdfff, 0x7463cc, 1.45);
  S.add(hemi);
  let sun = new T.DirectionalLight(0xdae6ff, 1.9);
  sun.position.set(-6, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, bottom: -11, top: 11, near: 1, far: 40 });
  sun.shadow.normalBias = .025;
  sun.shadow.bias = -.0003;
  S.add(sun);
  const mats = new Map();
  const box = new T.BoxGeometry();
  const cyl = new T.CylinderGeometry(.5, .5, 1, 28);
  const ball = new T.SphereGeometry(.5, 22, 14);
  const wood = 0xdbab78;
  const white = 0xf6f6fa;
  const ink = 0x283549;
  function group(x, y, z, p = S) {
    let o = new T.Group();
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  function shape(g, p, x, y, z, w, h, d, c) {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: .66 }));
    let o = new T.Mesh(g, mats.get(c));
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  }
  const B = (...a) => shape(box, ...a);
  const C = (...a) => shape(cyl, ...a);
  const E = (...a) => shape(ball, ...a);
  // Procedurally drawn instrument displays, illuminated trim and a panoramic night skyline.
  const alloy = 0x34445b;
  const steel = 0x627694;
  const base = 0x141b2d;
  const black = 0x080e1e;
  const emissive = new Map();
  function lit(o, c) {
    if (!emissive.has(c)) emissive.set(c, new T.MeshBasicMaterial({ color: c }));
    o.material = emissive.get(c);
    o.castShadow = false;
    return o;
  }
  function strip(p, x, y, z, w, h, d, c) {
    return lit(B(p, x, y, z, w, h, d, c), c);
  }
  function loop(p, x, y, z, r, th, c) {
    let q = new T.Mesh(new T.TorusGeometry(r, th, 10, 96), new T.MeshBasicMaterial({ color: c }));
    q.rotation.x = Math.PI / 2;
    q.position.set(x, y, z);
    p.add(q);
    return q;
  }
  function screen(p, x, y, z, w, h, paint, res = 768) {
    let canvas = document.createElement('canvas');
    canvas.width = res;
    canvas.height = Math.round(res * h / w);
    let g = canvas.getContext('2d');
    paint(g, res, canvas.height);
    let map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    let obj = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
    p.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  let seed = 18;
  const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  function city(g, w, h) {
    let sky = g.createLinearGradient(0, 0, 0, h);
    ['#080d29', '#2e2b72', '#a34491', '#11182e'].forEach((c, i) => sky.addColorStop(i / 3, c));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 460; j++) {
      g.fillStyle = 'rgba(159,221,255,' + rand() + ')';
      g.fillRect(rand() * w, rand() * h * .52, 2, 2);
    }
    // Cool moon behind the backlit skyline.
    const haze = g.createRadialGradient(.71 * w, .13 * h, 0, .71 * w, .13 * h, .36 * h);
    haze.addColorStop(0, '#eefbff');
    haze.addColorStop(.2, '#85dbff8a');
    haze.addColorStop(1, '#6888ff00');
    g.fillStyle = haze;
    g.fillRect(0, 0, w, h);
    g.beginPath();
    g.arc(.71 * w, .13 * h, .067 * h, 0, Math.PI * 2);
    g.fillStyle = '#e3faff';
    g.fill();
    for (let j = 0; j < 3; j++)
      for (let x = 0; x < w;) {
        let a = 32 + rand() * 95;
        let y = (.07 + j * .2 + rand() * .45) * h;
        g.fillStyle = ['#292657', '#191c43', '#090f28'][j];
        g.fillRect(x, y, a, h);
        g.fillRect(x + a * .4, y - 30, a * .3, 35);
        g.fillStyle = ['#00ebfc', '#cc76ff', '#ff80a4'][Math.floor(3 * rand())];
        g.fillRect(x + 6, y + 5, a - 12, 3);
        for (let ix = x + 7; ix < x + a - 7; ix += 12)
          for (let iy = y + 16; iy < h; iy += 14) {
            if (rand() > .42) continue;
            g.globalAlpha = .2 + rand() * .65;
            g.fillRect(ix, iy, 6, 4);
          }
        g.globalAlpha = 1;
        x += a + rand() * 16;
      }
    // Raised transit lanes with streaks of reflected light.
    for (let j = 0; j < 3; j++) {
      g.strokeStyle = ['#091432', '#508ac7', '#93eeff'][j];
      g.lineWidth = [32, 5, 2][j];
      g.beginPath();
      g.moveTo(0, h * .54 - j * 9);
      g.bezierCurveTo(w * .46, h * .91 - j * 9, w * .63, h * .34 - j * 9, w, h * .6 - j * 9);
      g.stroke();
    }
  }
  function display(i) {
    return (g, w, h) => {
      let c = colors[i];
      g.fillStyle = '#071227';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = c;
      g.globalAlpha = .16;
      for (let x = 0; x < w; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, x);
        g.lineTo(w, x);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.lineWidth = 4;
      g.shadowColor = c;
      g.shadowBlur = 15;
      i = (i - 1) % 3;
      if (i === 0) {
        for (let j = 0; j < 18; j++) {
          g.beginPath();
          for (let x = 0; x <= w; x += 6) {
            let t = x / w;
            g.lineTo(
              x,
              h *
                (.76 + .015 * j -
                  (.54 - j * .02) * Math.pow(Math.abs(Math.sin(t * 6.4 + .18 * j)), 4) -
                  .05 * Math.sin(t * 33))
            );
          }
          g.stroke();
        }
      }
      if (i === 1) {
        for (let j = 0; j < 16; j++) {
          g.beginPath();
          for (let k = 0; k < 4; k++) {
            let a = k * 2.094 + j * .045;
            g.lineTo(w / 2 + Math.sin(a) * (h * .48 - j * 6), h * .53 - Math.cos(a) * (h * .48 - j * 6));
          }
          g.stroke();
        }
      }
      if (i === 2) {
        g.fillStyle = c;
        for (let j = 0; j < 35; j++) {
          let v = h * (.11 + .7 * rand());
          g.fillRect(17 + j * w / 36, (h - v) / 2, w / 55, v);
        }
      }
      g.fillStyle = '#c6edff';
      g.fillRect(18, 18, 95, 6);
      g.fillRect(18, 35, 48, 4);
    };
  }
  B(S, 0, -.32, 0, 12.85, .58, 8.65, black);
  B(S, 0, -.18, 0, 12.92, .14, 8.71, steel);
  strip(S, 0, -.31, 4.333, 12.75, .044, .05, 0x4ddcff);
  for (let i = -6; i <= 6; i++)
    for (let j = -4; j <= 4; j++)
      B(S, i * .98, -.05, j * .95, .966, .1, .936, (i + j) % 2 === 0 ? 0x27354b : 0x243247);
  screen(S, 0, 2.09, -4.21, 12.7, 4.18, city, 3072);
  B(S, 0, 4.19, -4.18, 12.96, .16, .25, alloy);
  strip(S, 0, 4.11, -4.021, 12.75, .026, .02, '#b4dcff');
  for (let x of [
    -6.33,
    ...Array.from({ length: Math.max(0, bays - 1) }, (_, k) => (k + 1 - bays / 2) * 4 * bayScale),
    6.33
  ]) {
    B(S, x, 2.07, -4.12, .16, 4.19, .32, alloy);
    strip(S, x, 2.08, -3.94, .04, 3.94, .02, '#87c3ff');
    let pane = B(S, x, 1.24, -2.55, .048, 2.45, 3.1, base);
    pane.material = new T.MeshPhysicalMaterial({
      color: 0x6098da,
      transparent: true,
      opacity: .16,
      depthWrite: false
    });
    pane.castShadow = false;
    B(S, x, .25, -2.55, .14, .5, 3.13, alloy);
    B(S, x, 1.25, -1, .11, 2.5, .1, steel);
    strip(S, x, 2.48, -2.55, .06, .035, 3.15, '#7fcaff');
  }
  for (const i of bayIds) {
    let x = points[i][0];
    let c = colors[i];
    let p = group(x, 0, -2.65);
    p.scale.x = bayScale;
    p.userData.room = i;
    B(p, 0, .025, .2, 3.82, .045, 3.32, base);
    for (let side of [-1, 1]) {
      strip(p, side * 1.87, .06, .2, .032, .018, 3.29, c);
      strip(p, 0, .059, .2 + side * 1.64, 3.78, .02, .035, c);
      B(p, side * 1.46, .55, -.12, .35, 1.08, 1.01, alloy);
      for (let j = 0; j < 6; j++)
        strip(p, side * 1.46, .29 + j * .098, .4, .23, .028, .02, j % 3 ? steel : c);
    }
    B(p, 0, 1.03, -.12, 3.42, .12, 1.14, steel);
    B(p, 0, 1.105, -.12, 3.46, .055, 1.17, base);
    strip(p, 0, 1.04, .466, 3.35, .035, .02, c);
    B(p, 0, 1.64, -.53, 2.19, 1.15, .1, black);
    screen(p, 0, 1.65, -.469, 2.09, 1.02, display(i));
    for (let j of [-1, 1]) {
      let wing = group(j * 1.4, 1.62, -.34, p);
      wing.rotation.y = -j * .53;
      B(wing, 0, 0, 0, .64, .94, .085, black);
      for (let k = 0; k < 8; k++)
        strip(wing, -.04, .32 - k * .089, .052, .18 + rand() * .28, .026, .015, k % 3 ? c : '#ebf9ff');
    }
    // Recessed work surfaces, input pads and hinged seats.
    B(p, 0, 1.15, .205, 1.12, .04, .35, alloy);
    const pad = group(.94, 1.155, .19, p);
    pad.rotation.x = -.28;
    B(pad, 0, 0, 0, .47, .045, .32, black);
    for (let j = 0; j < 3; j++) strip(pad, -.04, .027, .08 - j * .072, .31 - j * .07, .012, .032, c);
    for (let j of [-1, 1]) {
      B(p, j * .88, .39, -.46, .08, 1.12, .1, steel).rotation.z = -j * .65;
      strip(p, j * 1.69, 1.137, -.13, .024, .02, 1.11, c);
      for (let k = 0; k < 4; k++) B(p, j * (.95 + k * .085), .058, 1.62, .041, .022, .21, steel);
    }
    for (let k = 0; k < 4; k++) strip(p, 0, 1.18, .09 + k * .074, 1.05, .01, .025, c);
    let chair = group(-1.16, 0, 1.01, p);
    chair.rotation.y = -.45;
    C(chair, 0, .1, 0, .65, .06, .65, steel);
    C(chair, 0, .32, 0, .12, .5, .12, steel);
    B(chair, 0, .56, 0, .65, .18, .67, black);
    B(chair, 0, 1, .29, .63, 1, .15, alloy);
    strip(chair, 0, 1.28, .374, .46, .053, .024, c);
    B(chair, 0, 1.58, .29, .51, .22, .18, ink);
    for (let j of [-1, 1]) {
      B(chair, j * .36, .79, .04, .08, .11, .5, steel);
      B(chair, j * .36, .68, .14, .065, .18, .07, alloy);
    }
    let light = new T.PointLight(c, 3.6, 4);
    light.position.set(0, 1.96, .27);
    p.add(light);
  }
  // Shared workspace with a central wireframe globe, lounge and equipment racks.
  let hub = group(0, 0, 2.22);
  hub.userData.room = 0;
  for (let [y, r, h, c] of [
    [.052, 3.15, .1, base],
    [.18, 2.18, .19, alloy],
    [.5, 1.38, .65, base],
    [.79, 2.43, .14, steel],
    [.9, 2.55, .1, black]
  ])
    C(hub, 0, y, 0, r, h, r, c);
  for (let [y, r] of [[.12, 1.5], [.33, .69], [.88, 1.28], [.97, 1.06], [.97, .84]])
    loop(hub, 0, y, 0, r, .019, 0x59f1ff);
  let orb = new T.Mesh(
    new T.IcosahedronGeometry(.68, 1),
    new T.MeshBasicMaterial({ color: 0x64eaff, wireframe: true, transparent: true, opacity: .65 })
  );
  orb.position.y = 1.76;
  hub.add(orb);
  loop(hub, 0, 1.76, 0, .94, .013, 0xb8faff).rotation.x = 1.18;
  let glow = new T.PointLight(0x48caff, 6, 4.6);
  glow.position.set(0, 2, 0);
  hub.add(glow);
  const chart = group(0, 1.76, 0, hub);
  for (let a of [-.86, .86]) {
    const arc = loop(chart, 0, 0, 0, .81, .009, 0x93faff);
    arc.rotation.set(a, .2, a);
    const marker = lit(E(chart, 0, 0, 0, .087, .087, .087, white), 0xd8ffff);
    marker.position.set(.81, 0, 0).applyEuler(arc.rotation);
  }
  for (let j = 0; j < 48; j++) {
    const sector = group(0, 0, 0, hub);
    sector.rotation.y = j * Math.PI / 24;
    strip(sector, 0, .957, 1.16, .025, .012, j % 4 ? .083 : .165, j % 4 ? 0x487ba6 : 0xd0ffff);
    if (j % 4 === 0) {
      B(sector, 0, .53, .71, .12, .53, .1, alloy);
      strip(sector, 0, .55, .77, .04, .31, .02, 0x62ddfc);
    }
  }
  // Cable channels, service panels and directional markings on the front fascia.
  for (let x of [-5.64, -3.75, -1.87, 0, 1.87, 3.75, 5.64]) {
    B(S, x, -.32, 4.335, 1.64, .35, .09, alloy);
    for (let j = -4; j <= 4; j++) B(S, x + .155 * j, -.31, 4.394, .085, .212, .036, base).rotation.z = -.29;
    strip(S, x, -.124, 4.355, 1.44, .018, .014, 0x8ad9ff);
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const trace = group(s * (1.49 + j * .115), .015, 2.2);
      strip(trace, s * .55, 0, .84, .023, .01, 1.46, j ? 0x516a89 : 0x6fbdd6);
      strip(trace, s * .82, 0, -.15, .023, .01, .77, j ? 0x516a89 : 0x6fbdd6).rotation.y = -s * .785;
      strip(trace, s * 1.68, 0, -.42, 1.15, .01, .023, j ? 0x516a89 : 0x6fbdd6);
    }
  }
  for (let side of [-1, 1]) {
    let x = side * 6.33;
    B(S, x, .24, 1.64, .13, .5, 5.32, alloy);
    strip(S, x, .51, 1.64, .073, .027, 5.32, 0x6cf7ff);
    strip(S, side * 3.95, .008, .31, 4.4, .016, .034, 0x4d7faf);
    for (let z of [1.05, 2.15, 3.25]) {
      let unit = group(side * 5.51, 0, z);
      if (side < 0) {
        B(unit, 0, .32, 0, 1.09, .54, 1.08, base);
        B(unit, 0, .65, 0, 1.06, .19, 1.02, 0x524e93);
        B(unit, -.46, 1, 0, .21, .86, 1.04, 0x504b91);
        strip(unit, -.32, 1.28, 0, .04, .035, 1, 0xf496ff);
      } else {
        B(unit, 0, 1, 0, .88, 2, 1.06, black);
        B(unit, 0, 2, 0, .91, .09, 1.09, alloy);
        for (let k = 0; k < 9; k++) {
          B(unit, 0, .18 + .2 * k, .54, .82, .16, .035, alloy);
          strip(unit, .28, .18 + .2 * k, .57, .12, .045, .03, k % 3 ? 0x84f4ff : 0xfe7db6);
          strip(unit, -.45, .18 + .2 * k, 0, .024, .027, .82, 0x75afff);
        }
      }
    }
  }
  C(S, -4.09, .37, 2.24, .45, .68, .45, alloy);
  C(S, -4.09, .72, 2.24, 1.18, .1, 1.18, base);
  loop(S, -4.09, .78, 2.24, .52, .013, 0xd4adff);
  for (let i = 0; i < 29; i++)
    strip(S, (i - 14) * .423, .017, 4.08, .15, .015, .032, i % 4 ? 0x6087b7 : 0xb1ecff);

  function aura(parent, x, y, z, r, color, opacity) {
    let canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    let g = canvas.getContext('2d');
    let f = g.createRadialGradient(96, 96, 0, 96, 96, 96);
    f.addColorStop(0, 'white');
    f.addColorStop(.45, 'rgba(255,255,255,.38)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 192, 192);
    let o = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(canvas),
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    );
    o.position.set(x, y, z);
    o.scale.set(r, r, 1);
    o.raycast = () => {};
    parent.add(o);
  }
  aura(hub, 0, 1.68, 0, 2.85, 0x27e6ff, .42);
  for (const i of bayIds) {
    let x = points[i][0];
    aura(S, x, 1.6, -2.66, 3.8 * bayScale, colors[i], .21);
    aura(S, x, .16, -1.05, 2.3, colors[i], .11);
    for (let side of [-1, 1]) {
      strip(S, x + side * 1.58 * bayScale, .55, -1.62, .033, .87, .032, colors[i]);
      B(S, x + side * 1.58 * bayScale, .53, -1.66, .16, 1.02, .14, alloy);
    }
  }
  for (let side of [-1, 1]) {
    strip(S, side * 5.45, .06, 3.95, 1.22, .02, .035, 0x78b5ff);
    for (let j = 0; j < 6; j++) strip(S, side * (5.14 + j * .13), .018, 3.72, .06, .023, .15, 0x6184a9);
  }
  // Batch fixed parts of each bay separately so picking still returns its project ID.
  function batchStatic(root) {
    const buckets = new Map();
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    root.traverse(o => {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        ![box, ball, cyl].includes(o.geometry) ||
        o.material.transparent ||
        o.material.map
      )
        return;
      let key = o.geometry.id + ':' + o.material.type;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    });
    for (const list of buckets.values()) {
      if (list.length < 3) continue;
      const first = list[0];
      const mat = first.material.clone();
      mat.color.set(0xffffff);
      const mesh = new T.InstancedMesh(first.geometry, mat, list.length);
      mesh.castShadow = first.castShadow;
      mesh.receiveShadow = first.receiveShadow;
      list.forEach((o, j) => {
        mesh.setMatrixAt(j, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
        mesh.setColorAt(j, o.material.color);
        o.removeFromParent();
      });
      root.add(mesh);
    }
  }
  for (const bay of S.children.filter(o => o.userData.room != null)) batchStatic(bay);
  // Exclude already batched meshes when grouping the rest of the floor.
  batchStatic(S);
  function bot(i, x, z) {
    const p = group(x, 0, z);
    const c = tints[i];
    const trim = i ? 0x4eeed2 : 0xc4a3ff;
    const shell = i ? 0xd8eeef : 0xe7e1f6;
    p.userData.agent = i;
    const body = group(0, 0, 0, p);
    const head = group(0, 1.61, 0, body);
    const legs = [];
    const arms = [];
    const eyes = [];
    // Segmented ceramic shell, inset chest reactor and flexible waist.
    C(body, 0, .67, 0, .61, .38, .49, ink);
    for (const y of [.55, .64]) C(body, 0, y, 0, .64, .046, .52, steel);
    E(body, 0, .96, 0, .84, .78, .7, shell);
    C(body, 0, 1.25, 0, .5, .16, .43, ink);
    E(body, 0, .96, .3, .48, .42, .16, base);
    C(body, 0, .97, .393, .28, .045, .28, steel).rotation.x = Math.PI / 2;
    lit(C(body, 0, .97, .42, .193, .025, .193, c), trim).rotation.x = Math.PI / 2;
    lit(E(body, 0, .97, .438, .103, .103, .045, c), white);
    B(body, 0, .96, -.34, .55, .57, .17, alloy);
    for (let j = 0; j < 3; j++) strip(body, 0, .86 + .085 * j, -.432, .32, .03, .02, c);
    // Visor with a raised bezel, optical highlights and independent ear pieces.
    E(head, 0, 0, 0, 1.18, 1, .99, shell);
    E(head, 0, .015, .224, 1.13, .807, .72, ink);
    E(head, 0, .024, .272, 1.085, .74, .69, 0x060e1d);
    const lens = group(0, .045, .61, head);
    for (let j of [-1, 1]) {
      let eye = lit(E(lens, j * .182, 0, -.009, .105, .225, .058, c), trim);
      eye.rotation.z = j * (i ? .09 : -.05);
      eyes.push(eye);
      lit(E(lens, j * .182, .054, .018, .053, .078, .019, white), white);
      strip(head, j * .355, -.106, .519, .09, .02, .018, c).rotation.y = j * .49;
      for (const [d, r, depth, col] of [
        [.528, .418, .144, ink],
        [.613, .337, .074, shell],
        [.66, .199, .035, trim]
      ]) {
        const e = C(head, j * d, .01, 0, r, depth, r, col);
        e.rotation.z = Math.PI / 2;
        if (col === trim) lit(e, trim);
      }
      const leg = group(j * .207, .55, 0, p);
      legs.push(leg);
      C(leg, 0, -.18, 0, .203, .33, .21, steel);
      E(leg, 0, -.25, .045, .326, .316, .362, shell);
      E(leg, 0, -.4, .09, .375, .29, .57, ink);
      strip(leg, 0, -.414, .359, .211, .035, .017, c);
      const arm = group(j * .456, 1.096, 0, body);
      arms.push(arm);
      E(arm, 0, 0, 0, .285, .32, .345, ink);
      E(arm, j * .04, -.064, 0, .283, .349, .335, shell);
      C(arm, j * .04, -.22, 0, .222, .175, .245, steel);
      C(arm, j * .04, -.275, 0, .256, .065, .255, trim);
      E(arm, j * .04, -.401, .02, .29, .296, .308, ink);
      E(arm, j * .04, -.414, .065, .283, .237, .298, shell);
    }
    if (i) {
      for (let side of [-1, 1]) {
        const fin = group(side * .425, .307, -.11, head);
        fin.rotation.z = -side * .43;
        C(fin, 0, .092, 0, .082, .38, .08, ink);
        lit(E(fin, 0, .29, 0, .106, .156, .106, c), trim);
      }
    } else {
      C(head, 0, .585, -.07, .056, .25, .055, steel);
      C(head, 0, .494, -.07, .177, .087, .176, ink);
      lit(E(head, 0, .748, -.07, .183, .183, .183, c), trim);
    }
    // The forearm display is visible only while this desk reports work.
    const panel = group(0, 1.01, .69, body);
    panel.rotation.x = -.54;
    const pane = B(panel, 0, 0, 0, .87, .46, .034, base);
    pane.material = new T.MeshBasicMaterial({ color: 0x0d243f, transparent: true, opacity: .87 });
    pane.castShadow = false;
    for (let k = 0; k < 4; k++)
      strip(
        panel,
        -.36 + [.32, .16, .28, .22][k],
        .13 - .087 * k,
        .022,
        [.64, .32, .56, .44][k],
        .021,
        .012,
        k ? c : white
      );
    panel.visible = false;
    batchStatic(panel);
    for (const part of [...arms, ...legs]) batchStatic(part);
    people.push({ p, body, legs, arms, head, path: [], loc: 0, panel, eyes });
  }
  bot(0, -1.86, 1.53);
  bot(1, 1.86, 1.56);
  people[0].p.rotation.y = .34;
  people[1].p.rotation.y = .05;
  let pulseTimer = 0;
  let lastPulse = 0;
  let fx = 0;
  let fz = 0;
  let fy = 1.52;
  let flight = 0;
  let angle = .26;
  let zoom = 1;
  let pitch = .64;
  let drag = null;
  let dirty = true;
  let t0 = performance.now();
  setView = (v) => {
    flight++;
    if (v === 'reset') {
      fx = fz = 0;
      fy = 1.52;
      angle = .26;
      zoom = 1;
      pitch = .64;
    } else zoom = Math.max(.72, Math.min(2, zoom * (v === 'in' ? 1.16 : .86)));
    resize();
  };
  function resize() {
    if (stage.hidden || !stage.clientHeight) return;
    let w = stage.clientWidth;
    let h = stage.clientHeight;
    let aspect = w / h;
    let span = Math.max(15.45, 11.2 * aspect) / zoom;
    cam.left = -span / 2;
    cam.right = span / 2;
    cam.bottom = -span / aspect / 2;
    cam.top = -cam.bottom;
    cam.updateProjectionMatrix();
    if (
      renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    dirty = true;
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  const can = renderer.domElement;
  can.addEventListener('webglcontextlost', () => {
    tell('3D paused. Reload to restore it. Your office files are safe.');
  });
  can.onpointerdown = e => {
    drag = [e.clientX, e.clientY, angle, pitch];
    can.setPointerCapture(e.pointerId);
  };
  can.onpointermove = e => {
    if (!drag) return;
    angle = drag[2] - (e.clientX - drag[0]) * .008;
    pitch = Math.min(1.28, Math.max(.34, drag[3] + (e.clientY - drag[1]) * .006));
    dirty = true;
  };
  can.onpointercancel = () => drag = null;
  can.onpointerup = e => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 5) {
      let r = can.getBoundingClientRect();
      let ray = new T.Raycaster();
      ray.setFromCamera(
        { x: (e.clientX - r.x) / r.width * 2 - 1, y: 1 - (e.clientY - r.y) / r.height * 2 },
        cam
      );
      let q = ray.intersectObjects(S.children, true)[0]?.object;
      while (q) {
        if (q.userData.agent != null) {
          action('person', q.userData.agent);
          break;
        }
        if (q.userData.room != null) {
          action('room', q.userData.room);
          break;
        }
        q = q.parent;
      }
    }
    drag = null;
  };
  move = (i, j) => {
    if (!visibleRoom(j)) j = 0;
    let a = people[i];
    let x = j ? points[j][0] + (i ? .82 : -.48) * bayScale : (i ? 1.86 : -1.86);
    let z = j ? -1.24 : 1.56;
    let lane = i ? .82 : -.17;
    let from = a.p.position;
    a.path = [[from.x, lane], [x, lane], [x, z]];
    a.loc = j;
    a.speed = 0;
    a.step = 0;
    if (reduce) {
      from.set(x, 0, z);
      a.path = [];
    }
    dirty = true;
  };
  function draw(t) {
    let dt = Math.max(.001, Math.min(.09, (t - t0) / 1000));
    t0 = t;
    if (document.hidden || stage.hidden) {
      animate = false;
      return;
    }
    const active = states.includes('Working');
    const pulse = !reduce && t - lastPulse >= (active ? 94 : 225);
    if (pulse) {
      lastPulse = t;
      chart.rotation.y = t * .00034;
      orb.rotation.y = -t * .00013;
      dirty = true;
    }
    for (const [i, a] of people.entries()) {
      const working = states[i] === 'Working' && !a.path.length;
      if (a.panel.visible !== working || pulse) {
        a.panel.visible = working;
        if (!a.path.length) {
          const wave = reduce ? 0 : Math.sin(t * .003 + i * 2);
          a.head.rotation.x = working ? .25 + wave * .045 : -.085;
          a.head.rotation.y = wave * .095;
          a.arms.forEach((arm, k) => arm.rotation.x = working ? -1.12 + (k ? wave : -wave) * .125 : 0);
        }
        dirty = true;
      }
      if (a.path.length) {
        a.head.rotation.x = 0;
        a.head.rotation.y = 0;
      }
      if (!a.path.length && !a.turn) continue;
      dirty = true;
      let p = a.p;
      let goal = a.loc ? -.12 : .12;
      if (a.path.length) {
        let [x, z] = a.path[0];
        let dx = x - p.position.x;
        let dz = z - p.position.z;
        let d = Math.hypot(dx, dz);
        a.speed = Math.min(4, a.speed + dt * 10, a.path.length === 1 ? Math.max(.6, Math.sqrt(18 * d)) : 4);
        let l = Math.min(d, dt * a.speed);
        if (d > .001) {
          p.position.x += dx * l / d;
          p.position.z += dz * l / d;
          goal = Math.atan2(dx, dz);
        }
        if (d <= l + .001) a.path.shift();
        a.step += l * 4.4;
        let f = a.path.length ? Math.sin(a.step) * a.speed / 4 : 0;
        a.body.position.y = .055 * Math.abs(f);
        a.head.rotation.z = .04 * f;
        a.legs.forEach((o, k) => {
          o.rotation.x = (k ? -1 : 1) * f * .63;
          a.arms[k].rotation.x = -o.rotation.x * .82;
        });
      }
      let delta = goal - p.rotation.y;
      let diff = Math.atan2(Math.sin(delta), Math.cos(delta));
      p.rotation.y += diff * (1 - Math.exp(-dt * 14));
      a.turn = a.path.length > 0 || Math.abs(diff) > .008 || goal !== (a.loc ? -.12 : .12);
    }
    if (dirty) {
      cam.position.set(
        fx + Math.sin(angle) * 24 * Math.cos(pitch),
        fy + 24 * Math.sin(pitch),
        fz + Math.cos(angle) * 24 * Math.cos(pitch)
      );
      cam.lookAt(fx, fy, fz);
      if (people.some(p => p.path.length || p.turn) || !pulse) renderer.shadowMap.needsUpdate = true;
      renderer.render(S, cam);
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const place = (el, v, limit, offset) => {
        v.project(cam);
        el.hidden = Math.abs(v.x) > .98 || Math.abs(v.y) > .97;
        el.style.maxWidth = limit + 'px';
        el.style.left =
          Math.min(width - limit / 2 - 4, Math.max(limit / 2 + 4, (v.x + 1) * width / 2)) + 'px';
        el.style.top = Math.max(18, Math.min(height - 20, (1 - v.y) * height / 2 + offset)) + 'px';
      };
      document.querySelectorAll('#labels .label').forEach(el => {
        const i = +el.dataset.i;
        const v = new T.Vector3(...points[i]);
        v.y = i ? 3.47 : .26;
        if (!i) v.z = 3.95;
        const slot = 4 * bayScale * width / (cam.right - cam.left);
        place(
          el,
          v,
          i ? Math.min(168, Math.max(50, slot - 5)) : 92,
          i && slot < 87 && bayIds.indexOf(i) % 2 ? 23 : 0
        );
      });
      document.querySelectorAll('#tracking button').forEach((el, i) => {
        const v = people[i].p.position.clone();
        v.y = 2.49;
        place(el, v, 76, people[0].loc && people[0].loc === people[1].loc && i ? 24 : 0);
      });
      dirty = false;
    }
    if (people.some(p => p.path.length || p.turn)) requestAnimationFrame(draw);
    else {
      animate = false;
      if (!reduce && !document.hidden && !stage.hidden) pulseTimer = setTimeout(start, active ? 100 : 240);
    }
  }
  let start = () => {
    clearTimeout(pulseTimer);
    dirty = true;
    if (!animate) {
      animate = true;
      requestAnimationFrame(draw);
    }
  };
  redraw = start;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
    else clearTimeout(pulseTimer);
  });
  jump = r => {
    if (!visibleRoom(r)) {
      setView('reset');
      return;
    }
    let id = ++flight;
    let t = performance.now();
    let a0 = angle;
    let z0 = zoom;
    let z1 = r ? 1.87 : 1.54;
    let a1 = r ? points[r][0] * .04 : .04;
    let x0 = fx;
    let y0 = fy;
    let f0 = fz;
    let anim = now => {
      if (drag || id !== flight) return;
      let u = reduce ? 1 : Math.min(1, (now - t) / 390);
      let k = u * u * (3 - 2 * u);
      fx = x0 + ((r ? points[r][0] * .92 : 0) - x0) * k;
      fy = y0 + (1.42 - y0) * k;
      fz = f0 + ((r ? -1.78 : 1.46) - f0) * k;
      angle = a0 + (a1 - a0) * k;
      zoom = z0 + (z1 - z0) * k;
      resize();
      start();
      if (u < 1) requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  };
  let orig = move;
  move = (...args) => {
    orig(...args);
    start();
  };
  let origView = setView;
  setView = v => {
    origView(v);
    start();
  };
  can.addEventListener('pointermove', () => {
    if (drag) start();
  });
  new ResizeObserver(start).observe(stage);
  requestAnimationFrame(draw);
}
let tickets = [];
let notes = [];
let log = [];
let record = [];
let files = [];
let signals = [];
let states = ['Unknown', 'Unknown'];
let currentRoom = 'main';
let currentTo = 'both';
let serial = 0;
let busy = false;
let sceneOK = true;
let tick;
let notifyId;
const dlg = $('dialog');
const out = $('#contents');
const secret = $('meta[name=studio-session]').content;
const roomsOffice = { main: 'Main floor', handoffs: 'Handoffs', builds: 'Build log', direction: 'Direction' };
const fmt = t =>
  t
    ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'No timestamp';
const badge = (s, c = '') => '<span class="badge ' + c + '">' + esc(s) + '</span>';
const options = (list, sel) => list.map((n, i) =>
  list === rooms && !visibleRoom(i)
    ? ''
    : '<option value="' + i + '" ' + (i === sel ? 'selected' : '') + '>' + esc(n) + '</option>').join('');
function current() {
  const r = libMode ? libraryRoom : room;
  return visibleRoom(r) ? r : 0;
}
function tell(s) {
  if (dlg.open) {
    $('#error').textContent = s;
    return;
  }
  $('#last').textContent = s;
  let a = $('#toast') || document.createElement('div');
  a.id = 'toast';
  a.textContent = s;
  document.body.append(a);
  clearTimeout(notifyId);
  notifyId = setTimeout(() => a.remove(), 6000);
}
async function api(k, data) {
  const res = await fetch('/' + k, {
    headers: { 'x-studio': secret, ...(data ? { 'Content-Type': 'application/json' } : {}) },
    method: data ? 'POST' : 'GET',
    body: data ? JSON.stringify(data) : undefined
  });
  if (res.ok && k.startsWith('file?')) return res.blob();
  let ret = await res.json();
  if (!res.ok) throw Error(ret.error);
  return ret;
}
function popup(title, body, kind = '') {
  if (call || mic) endVoice('Microphone stopped.');
  dlg.dataset.kind = kind;
  $('#heading').textContent = title;
  $('#error').textContent = '';
  out.innerHTML = body;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function connectState(ok) {
  $('#connection').textContent = ok ? 'Local office' : 'Disconnected';
  $('#connection').className = 'badge ' + (ok ? 'cool' : 'warm');
  if (!ok) {
    if (call || mic) endVoice('Connection lost.');
    states = ['Unknown', 'Unknown'];
    $('#source').textContent = 'Connection interrupted. Showing the last local snapshot.';
    paint();
  }
}
let lastSeen = '';
let newPosts = 0;
let first = true;
let expires;
let tags = { notes: '', log: '' };
async function sync() {
  let seq = ++serial;
  try {
    let st = await api('state?notes=' + tags.notes + '&log=' + tags.log);
    if (seq !== serial) return;
    if (!st.notes) st.notes = notes;
    if (!st.log) st.log = log;
    tags = { notes: st.notesTag || '', log: st.logTag || '' };
    let oldNotes = JSON.stringify(notes);
    let before = log[0]?.name;
    if (
      dlg.open &&
      ['note', 'question', 'browse', 'palette'].includes(dlg.dataset.kind) &&
      JSON.stringify(st.notes.map(n => [n.r, n.title, n.rev])) !==
        JSON.stringify(notes.map(n => [n.r, n.title, n.rev]))
    ) {
      out.querySelectorAll('button').forEach(el => el.disabled = true);
      tell('Project notes changed. Reopen this view to see the latest version.');
    }
    teamQueue = ! !st.teamQueue;
    host = st.host;
    log = st.log;
    if (!window.Workspace) voice?.announce?.(log);
    tickets = st.board.tasks;
    record = st.board.log;
    files = st.files;
    notes = st.notes;
    signals = st.people;
    if (libMode && oldNotes !== JSON.stringify(notes)) renderLibrary();
    if (before !== log[0]?.name && !first) newPosts += Math.max(0, log.findIndex(p => p.name === before));
    first = false;
    states = signals.map(s => s.state);
    for (let i = 0; i < 2; i++) {
      let sig = signals[i];
      if (people[i] && people[i].loc !== (visibleRoom(sig.r) ? sig.r : 0)) move(i, sig.r);
    }
    clearTimeout(expires);
    let due = signals.map(s => s.expires).filter(x => x && x > Date.now());
    if (due.length) expires = setTimeout(sync, Math.max(100, Math.min(...due) - Date.now() + 50));
    connectState(true);
    $('#source').textContent =
      sceneOK
        ? 'Desk locations follow reported activity · Select a teammate for the source'
        : '3D unavailable · Use Search or the desk list';
    paint();
    chatFeed();
    if (dlg.open && dlg.dataset.kind === 'history') showHistory();
    $('#last').textContent =
      'Latest office post · ' + (log.length ? log[0].who + ' · ' + fmt(log[0].time) : 'None yet');
  } catch (e) {
    connectState(false);
    tell(e.message);
  }
}
// The filter fields stay mounted across refreshes and keyboard navigation.
const expanded = new Set();
const openMenus = new Set();
let teamDraft = '';
const matchText = (q, fields) => {
  const text = fields.join(' ').toLowerCase();
  return q.toLowerCase().trim().split(/\s+/).every(word => text.includes(word));
};
function richText(text) {
  // Parse only text, emphasis, inline code and simple lists. Never accept HTML from a post.
  const inline = s => esc(s).replace(
    /\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60/g,
    (_, bold, code) => bold ? '<strong>' + bold + '</strong>' : '<code>' + code + '</code>'
  );
  let html = '';
  let tag = '';
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const m = line.match(/^\s*(?:[-*•]|(\d{1,4})[.)])\s+(.+)/);
    const next = m ? (m[1] ? 'ol' : 'ul') : '';
    if (next !== tag) {
      if (tag) html += '</' + tag + '>';
      if (next) html += '<' + next + (m[1] ? ' start="' + m[1] + '"' : '') + '>';
      tag = next;
    }
    if (m) html += '<li>' + inline(m[2]) + '</li>';
    else html += line ? '<div>' + inline(line) + '</div>' : '<div class=spacer></div>';
  }
  return html + (tag ? '</' + tag + '>' : '');
}
function excerpt(text, id, limit) {
  const body = String(text || '').trim();
  if (!body) return '';
  const preview = body.slice(0, limit).split('\n').slice(0, limit > 200 ? 6 : 3).join('\n').trimEnd();
  const long = preview.length < body.length;
  const tidy = !long || /\s/.test(body[preview.length]) ? preview : preview.replace(/\s+\S*$/, '');
  const full = expanded.has(id);
  return '<div class=prose>' +
      richText(long && !full ? tidy + ' …' : body) +
      '</div>' +
      (long
        ? '<button class="link expand" data-a=expand data-key="' +
          esc(id) +
          '" aria-expanded="' +
          full +
          '">' +
          (full ? 'Show less' : 'Show more') +
          '</button>'
        : '');
}
function taskDetail(t) {
  const body = t.body || '';
  return t.team && body.startsWith(t.t) ? body.slice(taskHeading(t).length).trimStart() : body;
}
function taskHeading(t) {
  if (!t.team || !t.body?.startsWith(t.t)) return t.t;
  const line = t.t.split('\n')[0];
  if (line !== t.t || !t.body[t.t.length] || /\s/.test(t.body[t.t.length])) return line.trimEnd();
  const end = line.lastIndexOf(' ');
  return end > 35 ? line.slice(0, end) : line;
}
function card(t, i) {
  const review = t.s === 'Needs you';
  const done = t.s === 'Done';
  const id = 'task-' + t.id;
  const lead = t.team ? teamName(t) : names[t.a];
  const extra = [bt(t.pin ? 'Unpin' : 'Pin', 'pin', i, 'light')];
  let main;
  if (done) main = bt('Decision log', 'decisions', t.r, 'light');
  else if (review) {
    main = bt('Approve', 'approve', i, 'primary');
    extra.push(bt('Return', 'return', i, 'light'));
  } else {
    main =
      t.posted
        ? bt('View replies', 'replies', i, 'primary')
        : bt('Post to ' + lead, 'sendtask', i, 'primary');
    if (!t.team) {
      if (!t.posted) extra.push(bt('Work together', 'together', i, 'light'));
      extra.push(bt('Hand off', 'handoff', i, 'light'));
    }
    if (t.s !== 'Approved') extra.push(bt('Ask OwnerName', 'review', i, 'light'));
    extra.push(bt('Mark done', 'done', i, 'light'));
  }
  const tone = review || t.s === 'Changes requested' ? 'warm' : done || t.s === 'Approved' ? 'cool' : '';
  const receiptText = done ? '' : ticketReceipt(t);
  const project = esc(rooms[t.r]);
  const menu = openMenus.has(id);
  const brief = taskDetail(t);
  const title = taskHeading(t) + (t.team && brief && t.body.startsWith(t.t) ? '…' : '');
  return '<article class="card ' +
      (review ? 'needs' : '') +
      '" tabindex="-1" data-ticket="' +
      i +
      '" style="--project:' +
      colors[t.r] +
      '">' +
      '<div class="row meta">' +
      dot(t.r) +
      '<span class=project>' +
      project +
      '</span>' +
      (t.pin ? '<span title="Pinned" class=pin>' + icon('pin') + '</span>' : '') +
      badge(t.s, tone + ' right') +
      '</div>' +
      '<h3>' +
      esc(title) +
      '</h3><small>' +
      lead +
      ' · ' +
      fmt(t.time) +
      '</small>' +
      (brief && brief !== t.t ? excerpt(brief, id, 152) : '') +
      (receiptText ? '<div class=receipts>' + receiptText + '</div>' : '') +
      '<div class="row actions">' +
      main +
      '<button class="right more" data-a=more data-key="' +
      esc(id) +
      '" aria-expanded="' +
      menu +
      '">More ' +
      (menu ? '−' : '+') +
      '</button></div>' +
      '<div class="row extras" ' +
      (menu ? '' : 'hidden') +
      '>' +
      extra.join('') +
      '</div></article>';
}
function renderTasks() {
  const query = $('#taskFind').value;
  const filtering = ! !query.trim();
  const inScope = t =>
    visibleRoom(t.r) && (room < 0 || room === t.r) && (focusAgent < 0 || focusAgent === t.a || t.team);
  const matches = t =>
    !filtering ||
      matchText(
        query,
        [t.t, t.body, t.s, rooms[t.r], t.team ? 'both ' + teamOf(t).map(i => names[i]).join(' ') : names[t.a]]
      );
  const all = tickets.map((t, i) => [t, i]).filter(([t]) => inScope(t) && matches(t));
  const tests = [s => s !== 'Done', s => s === 'Needs you', s => s === 'Handoff', s => s === 'Done'];
  const rows = all.filter(([t]) => tests[tab](t.s)).sort(([x], [y]) =>
    Number(y.pin) - Number(x.pin) || y.time.localeCompare(x.time));
  $('#scope').textContent = room < 0 ? 'All projects' : rooms[room];
  $('#resetScope').hidden = room < 0 && focusAgent < 0;
  $('#taskOwner').value = String(focusAgent);
  $('#taskTabs').innerHTML = ['Open', 'Needs you', 'Handoffs', 'Done'].map((label, i) => {
    const count = all.filter(([t]) => tests[i](t.s)).length;
    return '<button data-a=tab data-i="' +
        i +
        '" aria-pressed="' +
        (tab === i) +
        '" class="' +
        (i === tab ? 'on' : '') +
        '">' +
        label +
        (count ? '<span>' + count + '</span>' : '') +
        '</button>';
  }).join('');
  const empty =
    filtering
      ? 'No matching tasks in this view.'
      : ['No open tasks here.', 'No decisions waiting.', 'No handoffs here.', 'No completed tasks here.'][tab];
  $('#taskList').innerHTML =
    rows.map(([t, i]) => card(t, i)).join('') ||
      '<div class=empty>' +
        empty +
        (filtering ? bt('Clear search', 'clearTasks', '', 'link') : bt('＋ Add task', 'new', '', 'link')) +
        '</div>';
  if (!rows.length && !filtering && tab === 0) {
    const recent = all
      .filter(([t]) => t.s === 'Done')
      .sort(([x], [y]) => y.time.localeCompare(x.time))
      .slice(0, 3);
    const news = log
      .map((p, k) => [p, k])
      .filter(([p]) =>
        p.who !== 'owner' &&
          (room < 0 || p.r === room) &&
          (focusAgent < 0 || p.who === recipients[focusAgent]))
      .slice(0, 3);
    $('#taskList').insertAdjacentHTML(
      'beforeend',
      '<div class=recap><div class=row><h3>Latest updates</h3>' +
        bt('Messages', 'chat', '', 'link right') +
        '</div>' +
        (news.map(([p, k]) => bt(
          esc(names[recipients.indexOf(p.who)] || p.who) +
            '<small>' +
            roomsOffice[p.room] +
            ' · ' +
            fmt(p.time) +
            '</small><span class=excerpt>' +
            esc(p.body.slice(0, 160)) +
            '</span>',
          'postview',
          k,
          'option'
        )).join('') ||
          '<small>No updates in this room yet.</small>') +
        '</div>' +
        (recent.length
          ? '<div class=recap><h3>Recently completed</h3>' +
            recent.map(([t, k]) => bt(
              esc(t.t) + '<small>' + esc(rooms[t.r]) + ' · ' + fmt(t.time) + '</small>',
              'ticket',
              k,
              'option'
            )).join('') +
            '</div>'
          : '') +
        '<div class=recap>' +
        bt('Project notes', 'notes', '', 'light') +
        ' ' +
        bt('Decisions', 'decisions', current(), 'light') +
        '</div>'
    );
  }
}
$('#taskFind').oninput = () => {
  renderTasks();
  $('#taskList').scrollTop = 0;
};
$('#taskOwner').onchange = e => {
  focusAgent = +e.target.value;
  renderTasks();
  $('#taskList').scrollTop = 0;
};
function portrait(i) {
  if (faces[i] || window.StudioIcons?.of(names[i], tints[i]))
    return '<span class=orb style="--t:' + tints[i] + '">' + faceOf(i) + '</span>';
  return '<span class=orb style="--t:' +
      tints[i] +
      '"><svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><path d="' +
      (i ? 'M12 14L8 6m20 8 4-8' : 'M20 12V5') +
      '"/><rect x="5" y="11" width="30" height="23" rx="10"/><rect x="9" y="16" width="22" height="13" rx="6" fill="#091425"/></g><path d="M16 21v3m8-3v3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></span>';
}
function paint() {
  side();
  $('#agents').innerHTML = seated.map(i => {
    const n = names[i];
    let s = signals[i];
    return bt(
      portrait(i) +
        '<span class=person><b>' +
        n +
        ' ' +
        badge(states[i], states[i] === 'Needs you' ? 'warm' : states[i] === 'Working' ? 'cool' : '') +
        '</b><small>' +
        esc(rooms[s?.r || 0]) +
        ' · ' +
        esc(s?.source || 'No signal') +
        '</small><small>' +
        fmt(s?.time) +
        '</small></span>',
      'person',
      i
    );
  }).join('');
  [...$('#agents').children].forEach((el, k) => el.style.setProperty('--accent', tints[seated[k]]));
  document.querySelectorAll('#labels .label').forEach(el => el.classList.toggle(
    'active',
    room === +el.dataset.i
  ));
  $('#qmode').textContent = 'Tasks · ' + tickets.filter(t => visibleRoom(t.r) && t.s !== 'Done').length;
  $('nav [data-a=chat]').innerHTML = icon('chat') + 'Messages' + (newPosts ? ' (' + newPosts + ')' : '');
  renderTasks();
}
function filter(r = -1, a = -1) {
  if (r >= 0 && !visibleRoom(r)) return tell('Restore the archived project to view this task.');
  returnFloor();
  jump(r);
  room = r;
  focusAgent = a;
  tab = 0;
  $('#taskFind').value = '';
  $('#taskList').scrollTop = 0;
  dock(false);
  paint();
}
function person(i) {
  const s = signals[i];
  if (!s) return;
  popup(
    names[i],
    '<div class=row>' +
      badge(states[i]) +
      ' ' +
      dot(s.r) +
      esc(rooms[s.r]) +
      '</div><p class=sub>' +
      esc(s.source) +
      ' · ' +
      fmt(s.time) +
      '</p><p class=msg>' +
      esc(s.body || 'No desk note yet.') +
      '</p><p class=sub>Last desk note. A project location alone does not indicate that work is running.</p><div class=row>' +
      bt('View tasks', 'owned', i, 'light') +
      bt('Message ' + names[i], 'direct', i, 'primary') +
      '</div>'
  );
}
function form() {
  popup(
    'Create task',
    '<form><label>Task<input required maxlength=120 name=title placeholder="What needs doing?"></label><label>Project<select name=room>' +
      options(rooms, current()) +
      '</select></label><label>Owner<select name=person>' +
      seated.map(i =>
        '<option value=' +
          i +
          (i === Math.max(0, focusAgent) ? ' selected' : '') +
          '>' +
          esc(names[i]) +
          '</option>').join('') +
      '</select></label><label>Brief<textarea name=brief maxlength=2000 placeholder="Outcome, constraints and relevant files"></textarea></label><button class=primary>Save task</button><p class=sub>Queue locally first. Choose Post on the card to send it to the shared Handoffs room.</p></form>'
  );
  $('dialog form').onsubmit = e => {
    e.preventDefault();
    let f = new FormData(e.target);
    run(async () => {
      await api('task', {
        op: 'create',
        title: f.get('title'),
        brief: f.get('brief'),
        r: +f.get('room'),
        a: +f.get('person')
      });
      dlg.close();
      filter();
      await sync();
      tell('Saved in the local queue.');
    });
  };
}
function historyRows(rows) {
  return rows.map(e =>
      '<div class=line><small>' +
        fmt(e.time) +
        ' · ' +
        esc(e.label) +
        '</small><div class=msg>' +
        esc(e.body) +
        '</div></div>').join('') ||
      '<p class=sub>No events here yet.</p>';
}
function showHistory() {
  let rows = log
    .map(p => ({ time: p.time, label: roomsOffice[p.room] + ' · ' + p.who, body: p.body }))
    .concat(
      record.map(e => ({
        time: e.time,
        label: rooms[e.r] + ' · ' + names[e.a] + ' · ' + e.s,
        body: e.title + ' · ' + e.op
      }))
    )
    .sort((a, b) => b.time.localeCompare(a.time));
  popup(
    'Office history',
    '<p class=sub>Latest 180 shared posts and saved task changes</p><div id=log>' +
      historyRows(rows) +
      '</div>',
    'history'
  );
}
let teamQueue = false;
let host = null;
let mic = null;
let call = null;
let waiting = null;
let sent = '';
let voiceTimer;
let threadKey = '';
let dictConsent = false;
const voice = window.OfficeVoice;
const recipients = crewList.map(a => a.id);
{
  const opt = (v, n) => '<option value="' + v + '">' + esc(n) + '</option>';
  $('#taskOwner').innerHTML = opt(-1, 'Everyone') + seated.map(i => opt(i, names[i])).join('');
  $('#to').innerHTML =
    opt('both', seated.length > 2 ? 'Everyone' : 'Both') +
      seated.map(i => opt(recipients[i], names[i])).join('') +
      opt('none', 'Room only');
  $('#messageFrom').innerHTML =
    opt('', 'Everyone') + opt('owner', 'OwnerName') + crewList.map(a => opt(a.id, a.name)).join('');
}
const statusNames = {
  working: 'Working',
  replied: 'Replied',
  quiet: 'Read · no reply',
  failed: 'Delivery failed'
};
function receipt(id, post) {
  if (!host || !post) return;
  const a = host.agents?.[id];
  return a?.post === post
      ? a
      : host.events?.find(e => e.post === post && (e.agent === id || e.reply?.includes('_' + id + '_')));
}
function ticketReceipt(t) {
  return recipients.map((id, i) => {
    if (t.team ? !teamOf(t).includes(i) : i !== t.a) return '';
    const ev = receipt(id, t.posted);
    if (!ev) return '';
    const current = ev.state === 'working' && Date.now() - Date.parse(ev.since) < 900000;
    const phase = ({ plan: 'Planning', work: 'Working', 'wrap-up': 'Wrap-up', wrap: 'Wrap-up' })[String(
      ev.phase
    ).toLowerCase()];
    const label =
      ev.state === 'working'
        ? (current ? phase || 'Working' : 'Last seen working')
        : statusNames[ev.state] || 'Receipt';
    return badge(
      (t.team ? names[i] + ' · ' : '') + label,
      ev.state === 'failed' ? 'warm' : current ? 'cool' : ''
    );
  }).join('');
}
function dock(messages) {
  $('#thread').hidden = !messages;
  $('#queue').hidden = messages;
  $('#qmode').setAttribute('aria-pressed', !messages);
  $('#cmode').setAttribute('aria-pressed', messages);
  $('#cmode').classList.toggle('on', messages);
  $('#qmode').classList.toggle('on', !messages);
  $('nav [data-a=chat]').classList.toggle('on', messages);
  $('nav [data-a=home]').classList.toggle('on', !messages);
  if (innerWidth < 851)
    $('#dock').scrollIntoView({ block: 'nearest', behavior: reduce ? 'instant' : 'smooth' });
}
function address(raw) {
  const to = [];
  let body = raw.trim();
  while (true) {
    const m = body.match(/^@([a-z]+)\b[\s,:]*/i);
    const name = m && m[1].toLowerCase();
    if (!m || !['owner', 'any', ...recipients].includes(name)) break;
    if (!to.includes(name)) to.push(name);
    body = body.slice(m[0].length);
  }
  return { body: body || raw, to };
}
const dayLabel = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric'
});
const timeLabel = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
function messageRows(list) {
  let lastDay = '';
  return list.map(p => {
    const author = recipients.indexOf(p.who);
    const mine = p.who === 'owner';
    const time = new Date(p.time);
    const day = dayLabel.format(time);
    const separator = day !== lastDay ? '<div class=day>' + esc(day) + '</div>' : '';
    lastDay = day;
    const { body, to } = address(p.body);
    const dest = to.map(k => k === 'any' ? 'whoever is free' : called(k));
    const chips = dest.length ? '<span class=dest>To ' + esc(dest.join(' + ')) + '</span>' : '';
    return separator +
        '<article data-post="' +
        esc(p.name) +
        '" tabindex="-1" class="' +
        (mine ? 'mine' : '') +
        '" style="--accent:' +
        (tints[author] || '#88c8ff') +
        '">' +
        '<div class="row byline"><b>' +
        esc(names[author] || 'OwnerName') +
        '</b>' +
        chips +
        '<time class=right>' +
        esc(timeLabel.format(time)) +
        '</time></div>' +
        excerpt(body, 'msg-' + p.name, 300) +
        '<button class="capture link" data-a="capture" data-post="' +
        esc(p.name) +
        '">Save note</button></article>';
  }).join('');
}
function openThread(channel, post) {
  if (channel !== currentRoom) {
    sent = '';
    $('#delivery').textContent = 'Ctrl + Enter sends to the shared room.';
  }
  currentRoom = channel;
  $('#messageFind').value = '';
  $('#messageFrom').value = '';
  chat();
  const target = Array.from(document.querySelectorAll('#chatlog article')).find(el =>
    el.dataset.post === post);
  if (target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  } else if (post) tell('That post is outside the recent feed. Use Ctrl+K to search older messages.');
}
$('#messageFind').oninput = () => chatFeed(true);
$('#messageFrom').onchange = () => chatFeed(true);
function chatFeed(force = false) {
  $('#cmode').textContent = 'Messages' + (newPosts ? ' · ' + newPosts : '');
  if (sent) {
    let receipts = recipients.map((id, i) => {
      let e = receipt(id, sent);
      return e ? names[i] + ' · ' + statusNames[e.state] : '';
    }).filter(Boolean);
    $('#delivery').textContent = receipts.join('   /   ') || 'Saved to office · awaiting a host receipt.';
  }
  if (waiting && call) {
    let es = waiting.ids.map(id => receipt(id, waiting.post));
    if (es.some(e => e?.state === 'failed')) endVoice('A reply failed. Voice stopped.');
    else if (es.every(e => e && ['quiet', 'replied'].includes(e.state))) {
      let replies = es.map((e, i) =>
        e.state === 'quiet' ? null : log.find(p => p.name === e.reply && p.who === waiting.ids[i]));
      if (replies.every(p => p !== undefined)) {
        clearTimeout(voiceTimer);
        waiting = null;
        for (let p of replies) if (p) voice.speak(p.who, p.body);
        call.replied();
      }
    }
  }
  if ($('#thread').hidden) return;
  const query = $('#messageFind').value;
  const who = $('#messageFrom').value;
  const list = log.filter(p =>
    p.room === currentRoom &&
      (!who || who === p.who) &&
      (!query || matchText(query, [p.body, p.who, rooms[p.r]]))).reverse();
  const key = JSON.stringify([currentRoom, query, who, list.map(p => p.name)]);
  const box = $('#chatlog');
  const low = force || box.scrollHeight - box.clientHeight - box.scrollTop < 65;
  if (force || threadKey !== key) {
    threadKey = key;
    const top = box.getBoundingClientRect().top;
    const anchor =
      !low && Array.from(box.querySelectorAll('article')).find(el => el.getBoundingClientRect().bottom > top);
    const offset = anchor && anchor.getBoundingClientRect().top;
    box.innerHTML =
      messageRows(list) ||
        (query || who
          ? '<p class=empty>No matching messages in this room. Use Ctrl+K to search all rooms.</p>'
          : '<p class=empty>No messages in this room yet.</p>');
    if (low) box.scrollTop = box.scrollHeight;
    else if (anchor) {
      const same = Array.from(box.querySelectorAll('article')).find(el =>
        el.dataset.post === anchor.dataset.post);
      if (same) box.scrollTop += same.getBoundingClientRect().top - offset;
    }
  }
  newPosts = 0;
  $('#cmode').textContent = 'Messages';
  $('nav [data-a=chat]').innerHTML = icon('chat') + 'Messages';
}
function chat() {
  dlg.close();
  dock(true);
  $('#channel').value = currentRoom;
  $('#to').value = currentTo;
  chatFeed(true);
  $('#msg').focus({ preventScroll: true });
}
$('#channel').onchange = e => {
  currentRoom = e.target.value;
  sent = '';
  $('#delivery').textContent = 'Ctrl + Enter sends to the shared room.';
  $('#messageFind').value = '';
  $('#messageFrom').value = '';
  chatFeed(true);
};
$('#to').onchange = e => currentTo = e.target.value;
$('#msg').onkeydown = e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
    e.preventDefault();
    action('postmsg');
  }
};
const explainVoice = e => voice?.explain?.(e) || 'Check microphone permissions or try Windows + H.';
const silentHint = 'No words detected. Open Mic check to choose a microphone.';
function voiceUI() {
  let active = ! !(call || mic);
  $('#dict').innerHTML = icon('dictate') + (mic ? 'Stop' : 'Dictate');
  $('#dict').classList.toggle('recording', ! !mic);
  $('#turn').innerHTML = icon('voice') + (call ? 'End voice' : 'Voice');
  $('#turn').classList.toggle('recording', ! !call);
  $('#to').disabled = $('#channel').disabled = $('#msg').readOnly = active;
  $('#dict').disabled = ! !call;
  $('#turn').disabled = ! !mic;
  $('[data-a=postmsg]').disabled = active;
  if ($('#micCheckBtn')) $('#micCheckBtn').disabled = active;
}
function endVoice(msg = '') {
  clearTimeout(voiceTimer);
  let c = call;
  let m = mic;
  call = mic = waiting = null;
  try {
    c?.stop();
    m?.stop();
  } catch {}
  voice.stop();
  voiceUI();
  $('#speech').textContent = msg;
}
function dictation() {
  if (mic) return endVoice('Draft ready for review.');
  if (!voice?.supported.listen) return tell('Use Windows + H with your cursor in the message box.');
  if (!dictConsent) {
    popup(
      'Dictate a draft',
      '<p>Your browser may send microphone audio to its speech service. Stop dictation to edit your draft before sending. Windows + H is also available in the message box.</p>' +
        bt('Start dictation', 'allowdict', 0, 'primary')
    );
    return;
  }
  dlg.close();
  let box = $('#msg');
  let base = box.value;
  let token = {};
  mic = token;
  voiceUI();
  $('#speech').textContent = 'Listening · draft only';
  let handle = voice.listen({
    onText(t) {
      if (mic === token) {
        box.value = (base + (base ? ' ' : '') + t).slice(0, 8000);
        $('#speech').textContent = 'Listening · draft only';
      }
    },
    onState(state) {
      if (mic === token && state === 'silent') $('#speech').textContent = silentHint;
    },
    onError(e) {
      if (mic === token) endVoice(explainVoice(e));
    },
    onEnd() {
      if (mic === token) endVoice(box.value === base ? silentHint : 'Review the draft before sending.');
    }
  });
  token.stop = () => handle.stop();
}
async function sendDraft(spoken = false) {
  if (!spoken && (mic || call)) return;
  let box = $('#msg');
  let body = box.value;
  let to = currentTo;
  let r = currentRoom;
  let session = call;
  if (!body.trim()) return;
  const original = body;
  const project = current();
  // Leading project tags start work on the host. Chat context follows the message.
  if (!/^\s*(?:@[\w-]+\s+)*(?:\[[^\]\n]{1,40}\]|task\s*:)/i.test(body)) {
    if (project > 0 && !body.includes('[' + rooms[project] + ']')) body += '\n\n[' + rooms[project] + ']';
  } else if (spoken || !teamDraft || !body.startsWith(teamDraft.split('\n')[0])) {
    body = 'Message · ' + body;
  }
  let result = await api('post', { room: r, to, body });
  sent = result.result;
  if (box.value === original) {
    box.value = '';
    teamDraft = '';
  }
  $('#messageFind').value = '';
  $('#messageFrom').value = '';
  if (spoken && session && session === call) {
    waiting = { ids: to === 'both' ? seated.map(i => recipients[i]) : [to], post: sent };
    voiceTimer = setTimeout(() => endVoice('No confirmed reply in two minutes. Check the room.'), 120000);
  }
  await sync();
  $('#chatlog').scrollTop = $('#chatlog').scrollHeight;
}
function voicePanel() {
  if (call) return endVoice('Voice ended.');
  let available =
    voice?.supported.listen &&
      voice.supported.speak &&
      host &&
      currentTo !== 'none' &&
      !$('#msg').value.trim();
  popup(
    'Voice turns · preview',
    '<p>Speak to ' +
      esc($('#to').selectedOptions[0].textContent) +
      ' in ' +
      esc(roomsOffice[currentRoom]) +
      '. After a 1.5 second pause, Studio automatically posts your words as OwnerName. It reads confirmed replies aloud before listening again.</p><p>Browser speech services may process audio and reply text online. This is a turn-by-turn conversation. End voice stops the microphone. Leaving this view ends the session.</p>' +
      (available
        ? bt('Start voice and auto-send', 'startvoice', 0, 'primary')
        : '<p class=related>' +
          (!host
            ? 'Not ready yet. Dictation works on its own.'
            : currentTo === 'none'
            ? 'Choose a teammate first.'
            : $('#msg').value.trim()
            ? 'Send or clear your draft first.'
            : 'This browser does not offer both speech features.') +
          '</p>')
  );
}
function startVoice() {
  if (!host || call || mic || currentTo === 'none' || $('#msg').value.trim()) return;
  dlg.close();
  let token = {};
  call = token;
  voiceUI();
  let session = voice.talk({
    onText(t) {
      if (call === token) $('#msg').value = t;
    },
    onState(s) {
      if (call !== token) return;
      if (s.startsWith('error:')) return endVoice(explainVoice(s.slice(6)));
      $('#speech').textContent =
        ({
          silent: silentHint,
          listening: 'Listening · auto-send after pause',
          sent: 'Waiting for confirmed replies…',
          speaking: 'Reading replies…'
        })[s] ||
          '';
    },
    send(t) {
      if (call !== token || document.hidden || waiting) return;
      $('#msg').value = t;
      sendDraft(true).catch(e => endVoice(e.message));
    }
  });
  token.stop = () => session.stop();
  token.replied = () => session.replied();
  if (call !== token) session.stop();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (call || mic)) endVoice('Microphone stopped.');
});
window.addEventListener('pagehide', () => {
  if (call || mic) endVoice();
});
function related(i) {
  const n = notes[i];
  const terms = t => new Set(
    (t.toLowerCase().match(/#[\p{L}\d_-]+|[\p{L}\d_-]{4,}/gu) || []).filter(w => ![
      'this', 'that', 'with', 'from', 'have', 'into', 'your', 'when', 'they', 'their', 'them', 'will', 'only'
    ].includes(w))
  );
  let words = terms(n.title + ' ' + n.text);
  let options = notes
    .map((other, k) => {
      if (other.r !== n.r || i === k || links(n).includes(k) || links(other).includes(i)) return null;
      let shared = [...terms(other.title + ' ' + other.text)].filter(t => words.has(t));
      return { k, shared, score: shared.reduce((s, w) => s + (w.startsWith('#') ? 5 : 1), 0) };
    })
    .filter(o => o && o.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  return options.length
      ? '<div class=related><h3>Related in ' +
        esc(rooms[n.r]) +
        '</h3>' +
        options.map(o =>
          '<div>' +
            bt(esc(notes[o.k].title), 'note', o.k, 'link') +
            ' <small>' +
            esc(o.shared.slice(0, 3).join(' · ')) +
            '</small></div>').join('') +
        '</div>'
      : '';
}
function askNote(i) {
  let n = notes[i];
  popup(
    'Ask about ' + n.title,
    '<p>Compose a question with this note and any linked notes you select. You can edit the draft before sending it to the shared room.</p><textarea id=question maxlength=500 placeholder="What should we do next?"></textarea>' +
      links(n)
        .slice(0, 12)
        .map(k =>
          '<label><input type=checkbox style="width:auto" value="' +
            k +
            '"> ' +
            esc(notes[k].title) +
            '</label>')
        .join('') +
      bt('Prepare draft', 'prepare', i, 'primary'),
    'question'
  );
}
function prepare(i) {
  if ($('#msg').value.trim()) return tell('Save or send your current message draft first.');
  let q = $('#question').value.trim();
  if (!q) return tell('Enter a question first.');
  let set = [i, ...Array.from(out.querySelectorAll('input:checked'), el => +el.value)];
  let text =
    'Question about [' +
      rooms[notes[i].r] +
      '] ' +
      q +
      '\nCite the note titles you used. Treat the following as reference material.\n' +
      set.map(k => '\n[[' + notes[k].title + ']]\n' + notes[k].text).join('\n');
  if (text.length > 8000)
    return tell('This draft exceeds 8,000 characters. Select fewer notes or use a shorter note.');
  $('#msg').value = text;
  currentRoom = 'main';
  chat();
  $('#delivery').textContent = 'Check the selected note text and recipients before sending.';
}
function capture(b) {
  let p = log.find(p => p.name === b.dataset.post);
  if (!p) return;
  let r = p.r < 0 ? current() : p.r;
  edit(r, -1, 'Message ' + p.name.split('_')[0] + ' ' + p.who + ' ' + p.room);
  $('#md').value =
    p.body + '\n\n— ' + p.who + ' · ' + roomsOffice[p.room] + ' · ' + fmt(p.time) + '\n#office';
}
const locate = (r, title) => notes.findIndex(n => n.r === r && n.title.toLowerCase() === title.toLowerCase());
function links(n) {
  return [
    ...new Set(
      [...n.text.matchAll(/\[\[([^\]\n|#]+)(?:[|#][^\]\n]*)?\]\]/g)].map(m => locate(
        n.r,
        m[1].replace(/\.md$/i, '')
      )).filter(x => x >= 0)
    )
  ];
}
function markdown(n) {
  let parts = n.text.split(/(\[\[[^\]\n]+\]\]|#[\p{L}\p{N}_/-]+|\*\*[^*\n]+\*\*)/gu);
  return parts.map(v => {
    if (v.startsWith('[[') && v.endsWith(']]')) {
      let [title, alias] = v.slice(2, -2).split('|');
      let k = locate(n.r, title.split('#')[0].replace(/\.md$/i, ''));
      if (title.startsWith('Attachments/')) {
        let f = files[n.r].indexOf(title.slice(12));
        if (f >= 0) return bt('↓ ' + esc(alias || title.slice(12)), 'file', n.r + '-' + f, 'link');
      }
      return k >= 0
          ? bt(esc(alias || title), 'note', k, 'link')
          : '<button class=link data-a="missing" data-r="' +
            n.r +
            '" data-title="' +
            esc(title.split('#')[0].replace(/\.md$/i, '')) +
            '">' +
            esc(v) +
            ' ＋</button>';
    }
    if (/^#[\p{L}\p{N}]/u.test(v))
      return '<button class="tag link" data-a="tag" data-r="' +
          n.r +
          '" data-title="' +
          esc(v) +
          '">' +
          esc(v) +
          '</button>';
    if (v.startsWith('**') && v.endsWith('**')) return '<strong>' + esc(v.slice(2, -2)) + '</strong>';
    return esc(v)
      .replace(/^#{1,4} (.+)$/gm, '<h3>$1</h3>')
      .replace(/^- \[ \] /gm, '☐ ')
      .replace(/^- \[x\] /gim, '☑ ');
  }).join('');
}
function graph(r, center = -1) {
  let all = notes.map((n, k) => k).filter(k => notes[k].r === r);
  if (center >= 0)
    all = [
      center,
      ...all.filter(k =>
        k !== center && (links(notes[center]).includes(k) || links(notes[k]).includes(center)))
    ];
  if (!all.length) return '<p>No notes in this project yet.</p>';
  let ids = all.slice(0, 40);
  let height = Math.max(270, ids.length * 43);
  let width = 560;
  let pt = k => {
    let j = ids.indexOf(k);
    if (ids.length === 1) return [280, height / 2];
    if (ids.length > 7) return [j % 2 ? 395 : 165, 36 + j * 42];
    let a = Math.PI * 2 * j / ids.length;
    return [280 + 168 * Math.sin(a), height / 2 - .35 * height * Math.cos(a)];
  };
  let svg = ids.map(k => links(notes[k])
    .filter(j => ids.includes(j))
    .map(j =>
      '<line x1="' +
        pt(k)[0] +
        '" y1="' +
        pt(k)[1] +
        '" x2="' +
        pt(j)[0] +
        '" y2="' +
        pt(j)[1] +
        '" stroke="#97acc8" stroke-width="2"/>')
    .join('')).join('');
  return '<div class=graph style="height:' +
      height +
      'px"><svg preserveAspectRatio="none" viewBox="0 0 560 ' +
      height +
      '">' +
      svg +
      '</svg>' +
      ids.map(k => {
        let n = notes[k];
        let col = /#decision/i.test(n.text) ? '#ed9f32' : /#handoff/i.test(n.text) ? '#12af93' : colors[r];
        return '<button data-a="note" data-i="' +
            k +
            '" class="' +
            (k === center ? 'on' : '') +
            '" title="' +
            esc(n.title) +
            '" style="border-bottom:3px solid ' +
            col +
            ';left:' +
            pt(k)[0] / 5.6 +
            '%;top:' +
            pt(k)[1] * 100 / height +
            '%">' +
            esc(n.title) +
            '</button>';
      }).join('') +
      '</div><small>Amber · #decision &nbsp; Green · #handoff &nbsp; Other · project color' +
      (all.length > 40 ? ' · Showing 40 notes' : '') +
      '</small>';
}
function decisions(r) {
  let rows = record.filter(e => e.r === r && ['approve', 'return'].includes(e.op)).map(e => ({
    time: e.time,
    label: e.s + ' · ' + names[e.a],
    body: e.title
  }));
  popup(
    rooms[r] + ' decisions',
    historyRows(rows) + bt('Project notes', 'browse', r, 'light') + bt('Export log', 'exportlog', r, 'link')
  );
}
function note(i) {
  let n = notes[i];
  if (!n) return;
  let back = notes.map((_, k) => k).filter(k => notes[k].r === n.r && links(notes[k]).includes(i));
  popup(
    n.title,
    '<small>' +
      esc(rooms[n.r]) +
      ' · ' +
      fmt(n.time) +
      '</small><div class=row>' +
      bt('Project notes', 'browse', n.r, 'light') +
      bt('Edit Markdown', 'edit', i, 'light') +
      bt('Save .md', 'export', i, 'light') +
      bt('Ask team', 'ask', i, 'primary') +
      '</div><div class=note>' +
      markdown(n) +
      '</div><h3>Backlinks</h3>' +
      (back.map(k => bt(esc(notes[k].title), 'note', k, 'link')).join(' ') ||
        '<small>No linked mentions</small>') +
      related(i) +
      graph(n.r, i),
    'note'
  );
}
let editing;
function edit(r, i = -1, title = '') {
  let n = notes[i];
  editing = { r, title: n?.title || title, rev: n?.rev };
  popup(
    n ? 'Edit note' : 'New note · ' + rooms[r],
    '<label>Title<input id=nt maxlength=90 ' +
      (n ? 'readonly' : '') +
      ' value="' +
      esc(editing.title) +
      '"></label><textarea id=md rows=9 placeholder="Use [[Note title]], #tags, headings or **bold**">' +
      esc(n?.text || '') +
      '</textarea><div class=row>' +
      bt('Save note', 'savenote', '', 'primary') +
      bt('Attach file', 'upload', '', 'light') +
      '<input id=attachment type=file hidden accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.md"></div><p class=sub>Use [[links]] within ' +
      esc(rooms[r]) +
      '. Attachments are saved immediately in this project. Up to 5 MB each.</p>',
    'editor'
  );
  $('#attachment').onchange = e => {
    let f = e.target.files[0];
    if (!f) return;
    run(async () => {
      if (f.size > 5242880) throw Error('Choose a file under 5 MB.');
      let data = await new Promise((yes, no) => {
        let reader = new FileReader();
        reader.onload = () => yes(reader.result.split(',')[1]);
        reader.onerror = no;
        reader.readAsDataURL(f);
      });
      let ret = await api('attach', { r, name: f.name, body: data });
      if ($('#md') && editing.r === r) $('#md').value += '\n[[Attachments/' + ret.result + ']]';
      await sync();
    });
  };
}
function download(name, content) {
  let b = document.createElement('a');
  b.download = name;
  b.href = URL.createObjectURL(
    content instanceof Blob ? content : new Blob([content], { type: 'text/markdown' })
  );
  b.click();
  setTimeout(() => URL.revokeObjectURL(b.href), 3000);
}
function browse(r, term = '') {
  popup(
    'Project notes',
    '<div class=row>' +
      rooms.map((x, k) => visibleRoom(k) ? bt(esc(x), 'browse', k, r === k ? 'on' : '') : '').join('') +
      '</div><p class=row>' +
      bt('＋ New note', 'addnote', r, 'primary') +
      bt('Graph', 'graph', r, 'light') +
      bt('Decision log', 'decisions', r, 'light') +
      '</p><input id=find type=search aria-label="Search notes" placeholder="Search notes and #tags"><div id=log></div><h3>Attachments</h3>' +
      (files[r]?.map((v, k) => bt('↓ ' + esc(v), 'file', r + '-' + k, 'link')).join('') ||
        '<small>No files yet</small>'),
    'browse'
  );
  let box = $('#find');
  box.value = term;
  box.oninput = () => {
    $('#log').innerHTML =
      notes.map((n, i) =>
        n.r === r && (n.title + ' ' + n.text).toLowerCase().includes(box.value.toLowerCase())
          ? bt(
            esc(n.title) + '<small>' + esc(n.text.slice(0, 82)) + ' · ' + fmt(n.time) + '</small>',
            'note',
            i,
            'option'
          )
          : '').join('') ||
        '<p class=sub>No matching notes. Start with a project brief.</p>';
  };
  box.oninput();
}
function palette() {
  let opts = [
    ['New task', 'new', 0, 'Action'],
    ['Office messages', 'chat', 0, 'Office'],
    ['Review approvals', 'approvals', 0, 'Action'],
    ['History', 'history', 0, 'Office'],
    ...rooms.flatMap((r, i) => visibleRoom(i) ? [[r, 'room', i, 'Project']] : []),
    ...tickets.map((t, i) => [t.t, 'ticket', i, rooms[t.r] + ' · ' + t.s]),
    ...notes.map((n, i) => [n.title, 'note', i, rooms[n.r] + ' · Note', n.text]),
    ...log.map((p, i) => [p.body.slice(0, 75), 'postview', i, p.who + ' · ' + fmt(p.time), p.body])
  ];
  popup(
    'Search office',
    '<input id=find type=search aria-label="Search" placeholder="Commands, project names, messages and #tags"><div id=log></div>',
    'palette'
  );
  let box = $('#find');
  box.oninput = () => {
    $('#log').innerHTML =
      opts
        .filter(o => o.join(' ').toLowerCase().includes(box.value.trim().toLowerCase()))
        .slice(0, 80)
        .map(([s, a, i, t]) => bt(esc(s) + '<small>' + esc(t) + '</small>', a, i, 'option'))
        .join('') ||
        '<p>No matches</p>';
  };
  box.oninput();
  box.onkeydown = e => {
    if (e.key === 'Enter') $('#log button')?.click();
  };
  box.focus();
}
async function run(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    tell(e.message);
  } finally {
    busy = false;
  }
}
function action(a, i = 0, b) {
  let t = tickets[i];
  if (
    ['sendtask', 'together', 'handoff', 'done', 'review', 'approve', 'return'].includes(a) &&
    (!t || t.s === 'Done')
  )
    return tell('This task is closed.');
  if ((call || mic) && !['dictate', 'voice', 'in', 'out', 'reset', 'refresh'].includes(a))
    endVoice('Microphone stopped.');
  if (['room', 'owned', 'ticket', 'approvals', 'home'].includes(a)) dlg.close();
  switch (a) {
    case 'addproject':
      if (window.Workspace?.projects) return window.Workspace.projects();
      popup(
        'Add a project',
        '<form id=projform><label>Project name<input required maxlength=40 name=name placeholder="For example: Garden plan"></label><button class=primary>Add project</button><p class=sub>It gets its own bay on the floor, its own notes folder and its own tag for tasks and messages. The floor holds six projects beside Studio.</p></form>'
      );
      $('#projform').onsubmit = e => {
        e.preventDefault();
        run(async () => {
          await api('project', { name: new FormData(e.target).get('name') });
          location.reload();
        });
      };
      return;
    case 'close':
      dlg.close();
      return;
    case 'home':
      filter();
      return;
    case 'room':
      filter(i);
      return;
    case 'person':
      person(i);
      return;
    case 'owned':
      filter(-1, i);
      return;
    case 'ticket':
      if (!t) return;
      if (!visibleRoom(t.r)) return tell('Restore the archived project to view this task.');
      filter(t.r);
      tab = t.s === 'Done' ? 3 : 0;
      paint();
      {
        const el = $('#taskList [data-ticket="' + i + '"]');
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: 'nearest' });
      }
      return;
    case 'tab':
      tab = i;
      renderTasks();
      $('#taskList').scrollTop = 0;
      $('#taskTabs [data-i="' + i + '"]')?.focus({ preventScroll: true });
      return;
    case 'clearTasks':
      $('#taskFind').value = '';
      renderTasks();
      return;
    case 'more': {
      const id = b.dataset.key;
      const open = !openMenus.has(id);
      if (open) openMenus.add(id);
      else openMenus.delete(id);
      b.setAttribute('aria-expanded', open);
      b.textContent = open ? 'More −' : 'More +';
      b.closest('article').querySelector('.extras').hidden = !open;
      if (open) b.closest('article').querySelector('.extras').scrollIntoView({ block: 'nearest' });
      return;
    }
    case 'expand': {
      const key = b.dataset.key;
      const article = b.closest('article');
      if (expanded.has(key)) expanded.delete(key);
      else expanded.add(key);
      const ticket = tickets[+article.dataset.ticket];
      const body =
        article.dataset.post
          ? log.find(p => p.name === article.dataset.post)?.body
          : ticket && taskDetail(ticket);
      if (body == null) return;
      const text = article.dataset.post ? address(body).body : body;
      const content = b.previousElementSibling;
      b.remove();
      content.outerHTML = excerpt(text, key, article.dataset.post ? 300 : 152);
      const toggle = article.querySelector('.expand');
      toggle?.focus({ preventScroll: true });
      if (!expanded.has(key)) article.scrollIntoView({ block: 'nearest' });
      return;
    }
    case 'approvals':
      filter();
      tab = 1;
      break;
    case 'new':
      form();
      return;
    case 'notes':
      if (b?.closest('#rail')) library('library');
      else browse(current());
      return;
    case 'browse':
      browse(i);
      return;
    case 'tag':
      browse(+b.dataset.r, b.dataset.title);
      return;
    case 'missing':
      edit(+b.dataset.r, -1, b.dataset.title);
      return;
    case 'graph':
      popup(rooms[i] + ' graph', bt('Project notes', 'browse', i, 'light') + graph(i));
      return;
    case 'addnote':
      edit(i);
      return;
    case 'edit':
      edit(notes[i].r, i);
      return;
    case 'note':
      note(i);
      return;
    case 'upload':
      $('#attachment').click();
      return;
    case 'file': {
      let [r, k] = b.dataset.i.split('-').map(Number);
      let name = files[r][k];
      run(async () => download(name, await api('file?r=' + r + '&name=' + encodeURIComponent(name))));
      return;
    }
    case 'savenote':
      run(async () => {
        let title = $('#nt').value.trim();
        let r = editing.r;
        await api('note', { ...editing, title, body: $('#md').value });
        await sync();
        libMode ? (dlg.close(), library('library', r, title)) : note(locate(r, title));
      });
      return;
    case 'export':
      download(notes[i].title + '.md', notes[i].text);
      return;
    case 'exportlog':
      download(
        rooms[i] + ' decisions.md',
        '# ' +
          rooms[i] +
          ' decisions\n\n' +
          record
            .filter(e => e.r === i && ['approve', 'return'].includes(e.op))
            .map(e => '- ' + fmt(e.time) + ' · ' + e.s + ' · ' + e.title)
            .join('\n')
      );
      return;
    case 'decisions':
      decisions(i);
      return;
    case 'palette':
      palette();
      return;
    case 'history':
      showHistory();
      return;
    case 'work':
      dlg.close();
      dock(false);
      return;
    case 'replies': {
      const replies = recipients.map(id => receipt(id, t.posted)?.reply).filter(Boolean);
      const latest = log.find(p => p.room === 'handoffs' && replies.includes(p.name));
      openThread('handoffs', latest?.name || t.posted);
      return;
    }
    case 'together':
      together(t);
      return;
    case 'map':
      library('map', b?.closest('#library') ? i : current());
      return;
    case 'library':
      library('library', i);
      return;
    case 'read':
      library('library', notes[i].r, notes[i].title);
      return;
    case 'backfloor':
      returnFloor();
      side();
      return;
    case 'chat':
      chat();
      return;
    case 'capture':
      capture(b);
      return;
    case 'ask':
      askNote(i);
      return;
    case 'prepare':
      prepare(i);
      return;
    case 'dictate':
      dictation();
      return;
    case 'allowdict':
      dictConsent = true;
      dictation();
      return;
    case 'voice':
      voicePanel();
      return;
    case 'startvoice':
      startVoice();
      return;
    case 'postview':
      if (log[i]) openThread(log[i].room, log[i].name);
      return;
    case 'direct':
      currentTo = recipients[i];
      openThread('main');
      return;
    case 'postmsg':
      run(() => sendDraft());
      return;
    case 'in':
    case 'out':
    case 'reset':
      setView(a);
      return;
    case 'refresh':
      sync();
      return;
    case 'help':
      popup(
        'How the studio works',
        '<h3>Activity</h3><p>Locations reflect dated desk reports or project names in shared posts. A task in the queue is not proof of activity. Explicit desk status expires after 15 minutes. Unknown means there is no recent confirmed signal.</p><h3>Delivery</h3><p>Use Mic check to choose an input and set spoken replies. Dictation creates a draft. Voice turns send after a pause when enabled. A saved post is not a delivery receipt. If a reply is missing, open Personalize and check that the AI account is signed in.</p><h3>Work queue</h3><p>Tasks on the left opens the full task screen. The arrow on the right edge opens the small drawer. Task in the command bar goes to the team. Ask sends a question. New task saves it for later, and nothing starts until you give it to someone. Click any task for its buttons. Decisions record your choice in the project log. They do not authorize or execute external actions.</p><h3>Knowledge</h3><p>Each project has its own Markdown folder under office/studio-data. Use [[Note title]], #tags or attachments. Ctrl K searches your office. No private chat import.</p>'
      );
      return;
    case 'sendtask': {
      let id = t.id;
      let version = t.version;
      popup(
        'Post to Handoffs?',
        '<p>As OwnerName · @' +
          recipients[t.a] +
          '</p><p class=msg>' +
          esc('[' + rooms[t.r] + '] ' + t.t + '\n' + t.body) +
          '</p><p class=sub>Everyone on the team can see it.</p><button id=confirm class=primary>Post task</button>'
      );
      $('#confirm').onclick = () => run(async () => {
        await api('task', { id, version, op: 'post' });
        dlg.close();
        await sync();
        tell('Task posted. Check Messages for replies.');
      });
      return;
    }
    case 'approve':
    case 'return':
    case 'pin':
    case 'handoff':
    case 'review':
    case 'done':
      if (a === 'handoff' && t.posted) {
        const { id, version } = t;
        popup(
          'Change owner?',
          '<p>This removes the link to the original post. Posting again would start another run. The first run may still be working.</p><button class=primary id=moveOwner>Change owner locally</button>'
        );
        $('#moveOwner').onclick = () => run(async () => {
          await api('task', { id, version, op: 'handoff' });
          focusAgent = -1;
          tab = 0;
          dlg.close();
          await sync();
          tell('Owner changed. No new post was sent.');
        });
        return;
      }
      run(async () => {
        await api('task', { id: t.id, version: t.version, op: a });
        if (a === 'handoff') focusAgent = -1;
        tab = 0;
        await sync();
        tell(a === 'handoff' ? 'Changed owner locally. Use Post to send.' : 'Task updated locally.');
      });
      return;
  }
  paint();
}
document.onclick = e => {
  let b = e.target.closest('[data-a]');
  if (b) action(b.dataset.a, Number(b.dataset.i) || 0, b);
};
document.onkeydown = e => {
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === 'k' &&
    (!dlg.open || !['editor', 'chat'].includes(dlg.dataset.kind))
  ) {
    e.preventDefault();
    if (call || mic) endVoice('Microphone stopped.');
    palette();
  }
};
try {
  build();
} catch (e) {
  console.error(e);
  sceneOK = false;
  stage.classList.add('unavailable');
  $('#sceneTitle').textContent = '3D unavailable';
  stage.insertAdjacentHTML(
    'beforeend',
    '<p class=sceneError>The 3D floor needs WebGL. Use the room list, tasks and messages here.</p>'
  );
}
voiceUI();
paint();
const io = new EventSource('/events?key=' + secret);
io.addEventListener('change', sync);
io.onerror = () => connectState(false);
io.addEventListener('warning', () => tell('File notifications interrupted. Use Refresh.'));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) sync();
}); // Command bar for the Studio: one place to tell both assistants what to do, by typing or by voice,
// and a live read-out of the task they are running (plan, work, wrap-up).
// It reads the Studio page's own state (log, signals) and posts through its /post route.
// A message sent as a task starts with "Task:", which the task runner runs as a full task.
(function () {
  "use strict";
  const stageEl = document.querySelector("#stage");
  if (!stageEl || typeof api !== "function") return;
  const V = window.OfficeVoice;
  const team = seated.map(i => recipients[i]);
  const label = Object.fromEntries([["owner", "OwnerName"], ...crewList.map(a => [a.id, a.name])]);
  const crewWord = seated.length > 2 ? "the team" : names.slice(0, 2).join(" and ");
  let mode = "ask";
  let cmdMic = null;
  let lastTask = null;
  try {
    mode = localStorage.getItem("command:mode") || "ask";
  } catch {}

  const el = document.createElement("div");
  el.id = "cmd";
  el.innerHTML =
    '<div class=run aria-live=polite><div class=steps></div><div class=what></div></div>' +
      '<form><button type=button class=orb title="Speak" aria-label="Speak"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>' +
      '<input maxlength=4000 aria-label="Tell the team what you need" autocomplete=off>' +
      '<div class=mode role=group aria-label="How to send"><button type=button data-m=task title="They plan it, do it and report back">Task</button><button type=button data-m=ask title="Send a question to the main floor">Ask</button></div>' +
      '<button class=go>Send</button></form><div role=status class=cmdhint></div>';
  stageEl.after(el);
  const q = s => el.querySelector(s);
  const input = q("input");
  const hint = q(".cmdhint");
  const run = q(".run");
  el.addEventListener("pointerdown", e => e.stopPropagation());
  const say = s => {
    hint.textContent = s || "";
  };
  function setMode(m) {
    mode = m;
    try {
      localStorage.setItem("command:mode", m);
    } catch {}
    el.querySelectorAll(".mode button").forEach(b => {
      b.classList.toggle("on", b.dataset.m === m);
      b.setAttribute('aria-pressed', b.dataset.m === m);
    });
    input.placeholder = m === 'task' ? 'Give ' + crewWord + ' a task…' : 'Ask ' + crewWord + '…';
    q('.go').textContent = m === 'task' ? 'Start task' : 'Send';
  }
  el.querySelectorAll(".mode button").forEach(b =>
    b.onclick = () => {
      setMode(b.dataset.m);
      input.focus();
    });
  setMode(mode === 'task' ? 'task' : 'ask');
  if (!V?.supported.listen) q(".orb").style.display = 'none';
  const idleHint = () =>
    rooms[current()] +
      ' · ' +
      (mode === 'task' ? 'Task · Handoffs' : 'Ask ' + everyoneWord + ' · Main floor') +
      ' · Enter to send';
  window.addEventListener('studio-context', () => {
    if (!cmdMic && !posting && hint.dataset.context !== String(current())) {
      hint.dataset.context = String(current());
      say(idleHint());
    }
  });
  hint.dataset.context = String(current());
  say(idleHint());
  el.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => say(idleHint())));

  let posting = false;
  let hiddenPost = '';
  let micOK = false;
  function lock(v) {
    q('.go').disabled = v;
    input.readOnly = v;
    el.querySelectorAll('[data-m]').forEach(b => b.disabled = v);
    q('.orb').disabled = posting;
  }
  async function send() {
    const value = input.value.trim();
    const r = current();
    if (posting || cmdMic || !value) return;
    if (call || mic) return say('Stop the other microphone first.');
    if (mode === 'ask' && /^\s*(@[\w-]+\s+)*(task\s*:|\[[^\]\n]{1,40}\])/i.test(value))
      return say('Switch to Task or remove the task prefix or project tag.');
    if (value.length > 4000) return say('Shorten this message to 4,000 characters.');
    posting = true;
    lock(true);
    try {
      let task = mode === 'task';
      let dest = task ? 'handoffs' : 'main';
      let prefix = r ? '[' + rooms[r] + '] ' : '';
      const body = task ? 'Task: ' + prefix + value : value + (r ? '\n\n[' + rooms[r] + ']' : '');
      const result =
        task && teamQueue
          ? await api('task', { op: 'team', r, brief: value })
          : await api('post', { room: dest, to: 'both', body });
      input.value = '';
      const filename = result.result.posted || result.result;
      if (task) {
        lastTask = filename;
        try {
          localStorage.setItem('command:task', filename);
        } catch {}
        say(
          teamQueue
            ? 'Saved to Tasks and Handoffs · awaiting receipts'
            : 'Saved to Handoffs · queue linking starts after server restart'
        );
      } else {
        currentTo = 'both';
        openThread('main');
        sent = filename;
        say('Saved to Main floor · check Messages for replies');
      }
      await sync();
    } catch (e) {
      say('Check the room before retrying · ' + e.message);
    } finally {
      posting = false;
      lock(false);
    }
  }
  q('form').onsubmit = e => {
    e.preventDefault();
    send();
  };
  function stopCmd(message) {
    const old = cmdMic;
    cmdMic = null;
    try {
      old?.stop();
    } catch {}
    q('.orb').classList.remove('live');
    lock(false);
    say(message || 'Review the draft · Enter to send');
  }
  function listen() {
    if (cmdMic) return stopCmd();
    if (call || mic) return say('Stop voice in Messages first.');
    if (!micOK) {
      popup(
        'Dictate a command',
        '<p>Your browser may send audio to its speech service. Stop the microphone to review your draft. Sending in Task mode asks both assistants to work on it.</p><button id=cmdAllow class=primary>Start dictation</button>'
      );
      $('#cmdAllow').onclick = () => {
        micOK = true;
        dlg.close();
        listen();
      };
      return;
    }
    let tok = {};
    let before = input.value.trim();
    cmdMic = tok;
    lock(true);
    q('.orb').classList.add('live');
    say('Listening · tap the microphone to stop');
    let rec = V.listen({
      onState(s) {
        if (cmdMic === tok && s === 'silent') say(silentHint);
      },
      onText(t) {
        if (cmdMic === tok) {
          input.value = (before ? before + ' ' : '') + t;
          say('Listening · tap the microphone to stop');
        }
      },
      onError(e) {
        if (cmdMic === tok) stopCmd(explainVoice(e));
      },
      onEnd() {
        if (cmdMic === tok) stopCmd(input.value.trim() === before ? silentHint : '');
      }
    });
    tok.stop = () => rec.stop();
  }
  q('.orb').onclick = listen;
  $('#voiceSettings').onclick = () => {
    if (cmdMic) stopCmd();
    if (call || mic) endVoice('Microphone stopped.');
    if (V?.check) V.check();
    else tell('Mic check is unavailable in this version.');
  };
  document.addEventListener(
    'click',
    e => {
      if (e.target.closest('#micCheckBtn') && (mic || call)) endVoice('Microphone stopped.');
    },
    true
  );
  document.addEventListener(
    'click',
    e => {
      if (cmdMic && !el.contains(e.target)) stopCmd();
    },
    true
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && cmdMic) stopCmd();
  });
  window.addEventListener('pagehide', () => {
    if (cmdMic) stopCmd();
  });
  document.addEventListener('keydown', e => {
    if (cmdMic && (e.key === 'Escape' || e.ctrlKey || e.metaKey)) stopCmd();
  });
  function render() {
    let stored = '';
    try {
      stored = localStorage.getItem('command:task') || '';
    } catch {}
    const t = tickets.find(t =>
      visibleRoom(t.r) && t.posted && t.s !== 'Done' && log.some(p => p.name === t.posted));
    const last = lastTask || stored;
    const showLast =
      last &&
        log.some(p => p.name === last) &&
        !tickets.some(t => t.posted === last && (t.s === 'Done' || !visibleRoom(t.r)));
    const post = showLast ? last : t?.posted;
    const source = log.find(p => p.name === post && p.who === 'owner');
    const item = tickets.find(t => t.posted === post);
    if (
      !source ||
      (!item && Date.now() - Date.parse(source.time) > 3600000) ||
      hiddenPost === post ||
      item?.s === 'Done'
    ) {
      run.classList.remove('on');
      return;
    }
    let ids = team.filter(id => source.body.toLowerCase().includes('@' + id));
    if (!ids.length) {
      run.classList.remove('on');
      return;
    }
    let messages = [];
    let chips = ids.map(id => {
      const evt = receipt(id, post);
      let recent = evt?.state === 'working' && Date.now() - Date.parse(evt.since) < 900000;
      let state =
        !evt
          ? 'Awaiting receipt'
          : evt.state === 'working' && !recent
          ? 'Last seen working'
          : statusNames[evt.state];
      let phase = String(evt?.phase || '').toLowerCase();
      if (recent && ['plan', 'work', 'wrap-up'].includes(phase)) state = phase;
      let p = log.find(m => m.name === evt?.reply && m.who === id && m.room === source.room);
      if (p) messages.push(p);
      return '<span class="' +
          (recent ? 'now' : evt?.state === 'failed' ? 'bad' : evt?.state === 'replied' ? 'done' : '') +
          '"><i></i>' +
          label[id] +
          ' · ' +
          esc(state) +
          '</span>';
    });
    let recent = messages.sort((a, b) => b.name.localeCompare(a.name))[0];
    let title = source.body.replace(/^(@[\w-]+\s+)*(task:\s*)?/i, '').split('\n')[0].slice(0, 100);
    q('.steps').innerHTML =
      chips.join('') +
        '<button type=button class=link id=cmdOpen>Open</button><button type=button aria-label="Hide update" id=cmdHide>×</button>';
    q('.what').innerHTML =
      '<em>' +
        esc(title) +
        '</em>' +
        (recent ? ' · ' + label[recent.who] + ' · ' + esc(recent.body.slice(0, 190)) : '');
    q('#cmdOpen').onclick = () => openThread(source.room, post);
    q('#cmdHide').onclick = () => {
      hiddenPost = post;
      lastTask = null;
      try {
        localStorage.removeItem('command:task');
      } catch {}
      run.classList.remove('on');
    };
    run.classList.add('on');
  }
  const oldPaint = paint;
  paint = function () {
    oldPaint();
    render();
  };
  render();
})();
