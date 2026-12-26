// The same figures as small still pictures, for the round signs beside the names and the choices on the Team page.
(function () {
  "use strict";
  if (!window.StudioFigures || !window.THREE) return;
  const T = window.THREE;
  const lines = { ...(window.StudioFigurePicks || {}) };
  const line = key => typeof lines[key] === "string" ? { shape: lines[key] } : lines[key];
  function dress(list) {
    const now = { ...lines };
    for (const a of list) {
      const key = String(a.name).toLowerCase();
      if (!a.figure) continue;
      now[key] = { ...line(key), ...a.figure };
      if (a.figure.shape) delete now[key].design;
    }
    window.StudioFigurePicks = now;
  }
  const made = new Map();
  let draw = null;
  let rest = 0;
  let broken = false;
  function studio() {
    const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.setSize(160, 160, false);
    r.setClearColor(0, 1);
    const cam = new T.PerspectiveCamera(24, 1, .1, 50);
    cam.layers.enable(1);
    return { r, cam };
  }
  function picture(look, color) {
    const key = JSON.stringify([look, color]);
    if (made.has(key)) return made.get(key);
    if (broken) return "";
    let url = "";
    try {
      draw = draw || studio();
      const scene = new T.Scene();
      const f = StudioFigures.make(T, look, color, "calm");
      scene.add(f.group);
      f.tick(2, .35);
      scene.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(f.group);
      const mid = box.getCenter(new T.Vector3());
      const size = box.getSize(new T.Vector3());
      draw.cam.position.set(
        mid.x,
        mid.y,
        mid.z + Math.max(size.x, size.y) / 2 / Math.tan(12 * Math.PI / 180) + size.z / 2
      );
      draw.cam.lookAt(mid);
      draw.r.render(scene, draw.cam);
      url = draw.r.domElement.toDataURL("image/png");
      f.group.traverse(m => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
    } catch (e) {
      console.warn("The small figure could not be drawn:", e.message);
      broken = true;
    }
    made.set(key, url);
    clearTimeout(rest);
    rest = setTimeout(() => { // a page may only hold a few of these
      if (draw) {
        draw.r.dispose();
        draw.r.forceContextLoss();
      }
      draw = null;
    }, 4000);
    return url;
  }
  // The black around it disappears, because the picture is laid over the page as light.
  const icon = (look, color) => {
    const url = picture(look, color);
    return url && '<img class=fig alt="" src="' + url + '">';
  };
  window.StudioIcons = {
    dress,
    icon,
    of: (name, color) => {
      const p = StudioFigures.pick(name, color);
      return icon(p.look, p.color);
    }
  };
})();
