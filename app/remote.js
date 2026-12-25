// Only on the phone website: asks for changes in a loop, because that link cannot carry a live stream. Loads first.
(function () {
  "use strict";
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return;
  const id = crypto.randomUUID();
  const pause = ms => new Promise(r => setTimeout(r, ms));
  window.EventSource = class extends EventTarget {
    constructor() {
      super();
      this.readyState = 0;
      this.onerror = null;
      this.run();
    }
    async run() {
      let slow = 1000;
      while (this.readyState !== 2) {
        if (document.hidden) {
          await new Promise(r => document.addEventListener("visibilitychange", r, { once: true }));
          continue;
        }
        try {
          const r = await fetch("/wait?id=" + id, {
            headers: { "x-studio": document.querySelector("meta[name=studio-session]").content },
            redirect: "manual"
          });
          if (r.type === "opaqueredirect" || r.status === 401 || r.status === 403) {
            this.readyState = 2;
            this.fail();
            return;
          }
          if (!r.ok) throw 0;
          this.readyState = 1;
          slow = 1000;
          for (const part of (await r.text()).split("\n\n")) {
            const name = /^event: (.+)$/m.exec(part);
            const data = /^data: (.*)$/m.exec(part);
            if (name) this.dispatchEvent(new MessageEvent(name[1], { data: data ? data[1] : "" }));
          }
        } catch {
          this.readyState = 0;
          this.fail();
          await pause(slow);
          slow = Math.min(20000, slow * 2);
        }
      }
    }
    fail() {
      const e = new Event("error");
      this.dispatchEvent(e);
      if (this.onerror) this.onerror(e);
    }
    close() {
      this.readyState = 2;
    }
  };
})();
