// Dictation and spoken replies, with the browser's own speech features. No key and nothing to install.
// In Edge and Chrome, dictation sends the audio to the browser maker's speech service.
//
//   OfficeVoice.listen({onText, onEnd, onError, onState, onMic, lang})   start dictation; returns {stop()}
//   OfficeVoice.speak(who, text)                                         read a reply aloud in that assistant's voice
//   OfficeVoice.talk({send, onText, onState})                            a conversation: dictate, send on a pause, listen again
//   OfficeVoice.announce(posts)                                          reads new replies aloud, if the owner turned that on
//   OfficeVoice.check()                                                  opens the "Voice and microphone" panel
(function (root) {
  "use strict";
  const synth = root.speechSynthesis;
  const Rec = root.SpeechRecognition || root.webkitSpeechRecognition;
  const picked = {};
  const team = [];
  try { // the rest of the table, each a little higher or lower so they can be told apart
    JSON
      .parse(document.querySelector("meta[name=studio-team]").content)
      .filter(a => !a.off && /^[a-z]{2,14}$/.test(a.id))
      .forEach((a, i) => {
        picked[a.id] = { pitch: [1.15, .95, 1.05, .85, 1.25, .75][i % 6], rate: 1.02 };
        team.push([a.id, a.name]);
      });
  } catch {}
  // VR sound devices that Windows may make the default microphone although nobody speaks into them.
  const silentDevice = /virtual desktop|steam streaming|oculus virtual/i;
  const aliasId = id => id === "default" || id === "communications";
  let queue = 0;
  let idle = [];
  let generation = 0;
  let live = new Set();
  let listening = 0;
  let talking = 0;
  let held = [];
  let newest = null;
  let trackSupport = null;

  function load(key) {
    try {
      return JSON.parse(root.localStorage.getItem("office:" + key));
    } catch (e) {
      return null;
    }
  }
  function save(key, value) {
    try {
      root.localStorage.setItem("office:" + key, JSON.stringify(value));
    } catch (e) {}
  }
  for (const [who, name] of Object.entries(load("voices") || {})) if (picked[who]) picked[who].name = name;

  function clean(text, limit) {
    return String(text || "")
      .replace(/```[\s\S]*?```/g, " code block. ")
      .replace(/`([^`]*)`/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/https?:\/\/\S+/g, " link ")
      .replace(/([^\s.!?:;,])[ \t]*\n+/g, "$1. ")
      .replace(/[*_#>|]/g, " ")
      .replace(/@([a-z0-9-]+)/gi, "$1")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, limit || 1200);
  }
  const sentences = text => text.split(/(?<=[.!?])\s+/).filter(Boolean);
  // Browsers cut long passages off, so a reply is spoken in short pieces.
  function pieces(text) {
    const out = [];
    for (const s of sentences(text))
      for (const part of s.match(/.{1,220}(?:\s|$)|.{1,220}/g) || []) {
        const last = out.length - 1;
        if (last >= 0 && out[last].length + part.length < 220) out[last] += " " + part.trim();
        else out.push(part.trim());
      }
    return out.filter(Boolean);
  }
  // The opening of a post, for reading aloud without reciting a whole report.
  function opening(body) {
    let text = "";
    let all = sentences(clean(body, 4000));
    let i = 0;
    while (i < all.length && (!text || text.length + all[i].length < 320))
      text += (text ? " " : "") + all[i++];
    return text.slice(0, 500) + (i < all.length || text.length > 500 ? " The rest is in Messages." : "");
  }
  function voiceList() {
    // Some Edge builds list broken entries named "undefined"; skip them.
    return synth ? synth.getVoices().filter(v => /^en/i.test(v.lang) && !/undefined/i.test(v.name)) : [];
  }
  function voiceFor(who) {
    const all = voiceList();
    const want = picked[who] || {};
    if (want.name) {
      const v = all.find(v => v.name === want.name);
      if (v) return v;
    }
    // Two members should not share a voice: prefer natural voices, and give each a different one.
    const good = all.filter(v => /natural|online|neural/i.test(v.name));
    const pool = good.length > 1 ? good : all;
    const order = Object.keys(picked);
    const i = Math.max(0, order.indexOf(who));
    return pool.length ? pool[i % pool.length] : null;
  }
  function settle() {
    if (!queue) {
      const f = idle;
      idle = [];
      f.forEach(x => x());
    }
  }

  // Can this browser dictate from a chosen microphone? If it can, a wrong argument is refused at once.
  function canChoose() {
    if (trackSupport !== null) return Promise.resolve(trackSupport);
    return new Promise(done => {
      const p = new Rec();
      const answer = v => {
        if (trackSupport === null) trackSupport = v;
        done(trackSupport);
      };
      p.onend = () => answer(false);
      try {
        p.start({});
      } catch (e) {
        p.onend = null;
        answer(e instanceof TypeError);
        return;
      }
      // An older browser ignored the argument and began listening. Cancel that and use its default microphone.
      try {
        p.abort();
      } catch (e) {}
      setTimeout(() => answer(false), 1500);
    });
  }
  // The saved microphone, or a real one when the Windows default is a known silent device. Null means the default is fine.
  async function chooseMic() {
    if (!navigator.mediaDevices) return null;
    let list = await api.devices();
    if (!list.some(d => d.named)) {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach(t => t.stop());
      list = await api.devices();
    }
    const saved = load("mic");
    const real = list.filter(d => !aliasId(d.id));
    if (saved) {
      const m = list.find(d => d.id === saved.id) || real.find(d => d.label === saved.label);
      if (m) return m;
    }
    const usual = list.find(d => d.id === "default") || list[0];
    return usual && silentDevice.test(usual.label)
        ? real.find(d => !silentDevice.test(d.label)) || null
        : null;
  }

  const api = {
    supported: { speak: ! !synth && ! !root.SpeechSynthesisUtterance, listen: ! !Rec },
    get speaking() {
      return queue > 0;
    },
    voices(who, set) {
      picked[who] = Object.assign(picked[who] || {}, set);
      if (set && "name" in set)
        save(
          "voices",
          Object.fromEntries(Object.entries(picked).filter(e => e[1].name).map(e => [e[0], e[1].name]))
        );
    },
    list() {
      return voiceList().map(v => v.name);
    },
    speak(who, text) {
      const parts = api.supported.speak ? pieces(clean(text)) : [];
      if (!parts.length) return false;
      const v = voiceFor(who);
      const want = picked[who] || {};
      const mine = generation;
      for (const part of parts) {
        const u = new SpeechSynthesisUtterance(part);
        if (v) {
          u.voice = v;
          u.lang = v.lang;
        }
        u.rate = want.rate || 1;
        u.pitch = want.pitch || 1;
        queue++;
        live.add(u);
        u.onend = u.onerror = () => {
          live.delete(u);
          if (mine !== generation) return;
          queue = Math.max(0, queue - 1);
          settle();
        };
        synth.speak(u);
      }
      return true;
    },
    stop() {
      generation++;
      queue = 0;
      held = [];
      if (synth) synth.cancel();
      settle();
    },
    whenQuiet(f) {
      queue ? idle.push(f) : f();
    },
    replies(on) {
      if (on !== undefined) {
        save("replies", ! !on);
        if (!on) api.stop();
      }
      return load("replies") === true;
    },
    announce(posts) {
      if (!posts || !posts.length) return;
      if (newest === null) {
        newest = posts[0].name;
        return;
      }
      const fresh = posts.filter(p => p.name > newest && picked[p.who]).reverse();
      if (posts[0].name > newest) newest = posts[0].name;
      // A voice conversation reads its own replies.
      if (!fresh.length || !api.replies() || talking)
        return;
      for (const p of fresh.slice(-3)) {
        // With two windows open, only the first one speaks.
        if ((load("spoken") || "") >= p.name)
          continue;
        save("spoken", p.name);
        if (listening) held.push(p);
        else api.speak(p.who, opening(p.body));
      }
    },
    microphone(set) {
      if (set !== undefined) save("mic", set ? { id: set.id, label: set.label } : null);
      return load("mic");
    },
    listen(opt) {
      opt = opt || {};
      if (!Rec) {
        if (opt.onError) opt.onError("unsupported");
        return { stop() {}, clear() {} };
      }
      const r = new Rec();
      const state = s => {
        if (opt.onState) opt.onState(s);
      };
      let done = "";
      let got = false;
      let wordless = 0;
      let fatal = false;
      let cancelled = false;
      let running = false;
      let ended = false;
      let watch = 0;
      let stream = null;
      listening++;
      function release() {
        ended = true;
        clearTimeout(watch);
        if (stream) stream.getTracks().forEach(t => t.stop());
        stream = null;
        listening = Math.max(0, listening - 1);
        if (!listening && !talking) {
          const wait = held;
          held = [];
          wait.forEach(p => api.speak(p.who, opening(p.body)));
        }
      }
      function finish() {
        if (ended) return;
        release();
        if (opt.onEnd) opt.onEnd(done);
      }
      function fail(code) {
        if (ended) return;
        release();
        if (opt.onError) opt.onError(code);
      }
      function begin() {
        const track = stream && stream.getAudioTracks()[0];
        try {
          if (track && track.readyState === "live") r.start(track);
          else r.start();
          running = true;
        } catch (e) {
          fail("busy");
        }
      }
      r.lang = opt.lang || navigator.language || "en-US";
      r.continuous = true;
      r.interimResults = true;
      r.onresult = e => {
        got = true;
        wordless = 0;
        let now = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) {
            done = (done + " " + t).trim();
            if (opt.onText) opt.onText(done, true);
          } else now += t;
        }
        if (now && opt.onText) opt.onText((done + " " + now).trim(), false);
      };
      r.onaudiostart = () => state("audio");
      r.onsoundstart = () => state("sound");
      r.onspeechstart = () => state("speech");
      r.onerror = e => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        fatal = true;
        if (!ended && opt.onError) opt.onError(e.error);
      };
      r.onend = () => {
        running = false;
        // Browsers close dictation after a short silence. Reopen it a few times, then let it end.
        if (!cancelled && !fatal && !ended && wordless++ < 4)
          setTimeout(() => {
            if (cancelled) finish();
            else if (!ended) begin();
          }, 250);
        else finish();
      };
      (async () => {
        try {
          if (await canChoose() && !cancelled) {
            const mic = await chooseMic();
            if (mic && !cancelled) {
              const s = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: mic.id } } });
              if (cancelled || ended) s.getTracks().forEach(t => t.stop());
              else {
                stream = s;
                if (opt.onMic) opt.onMic(mic.label);
              }
            }
          }
        } catch (e) {
          if (e.name === "NotAllowedError") return cancelled ? finish() : fail("not-allowed");
        }
        if (cancelled || ended) return finish();
        watch = setTimeout(() => {
          if (!got && !ended) state("silent");
        }, 7000);
        begin();
      })();
      return {
        stop() {
          if (cancelled) return;
          cancelled = true;
          clearTimeout(watch);
          if (running) r.stop();
          else setTimeout(finish, 0);
        },
        clear() {
          done = "";
        }
      };
    },
    talk(opt) {
      let on = true;
      let mic = null;
      let timer = 0;
      let heard = "";
      const state = s => opt.onState && opt.onState(s);
      talking++;
      function off() {
        if (!on) return;
        on = false;
        talking = Math.max(0, talking - 1);
      }
      function hear() {
        if (!on) return;
        let sent = false;
        // Each turn is sent once, even if the browser settles another phrase while the microphone closes.
        const deliver = () => {
          clearTimeout(timer);
          if (!on || sent) return;
          sent = true;
          mic.stop();
          state("sent");
          opt.send(heard);
        };
        heard = "";
        state("listening");
        mic = api.listen({
          onText(t, final) {
            if (!on || sent) return;
            heard = t;
            if (opt.onText) opt.onText(t, final);
            clearTimeout(timer);
            // A pause of a second and a half after a settled phrase sends it.
            if (final && heard)
              timer = setTimeout(deliver, opt.pause || 1500);
          },
          onError(e) {
            off();
            clearTimeout(timer);
            state("error:" + e);
          },
          onEnd() {
            if (!on || sent) return;
            if (heard) deliver();
            else setTimeout(hear, 300);
          }
        });
      }
      hear();
      return {
        // Call when the replies to the last message have been queued with speak().
        replied() {
          state("speaking");
          api.whenQuiet(hear);
        },
        stop() {
          off();
          clearTimeout(timer);
          if (mic) mic.stop();
          api.stop();
          state("off");
        }
      };
    }
  };
  const reasons = {
    network: "The browser's speech service did not answer. Press Windows + H to dictate instead, or open Studio in Chrome.",
    "not-allowed": "The microphone is blocked for this page. Click the lock or microphone icon next to the address and allow it.",
    "service-not-allowed": "This browser has its speech service switched off. Press Windows + H to dictate instead.",
    "audio-capture": "That microphone could not be opened. Choose another one in Mic check, or look at the input device in Windows sound settings.",
    "language-not-supported": "The browser's speech service does not support this language.",
    unsupported: "This browser has no dictation. Press Windows + H to dictate instead.",
    busy: "Dictation is already running.",
    silent: "The browser is listening but no words are coming back. Open Mic check to see whether the microphone hears you."
  };
  api.explain = code =>
    Object.prototype.hasOwnProperty.call(reasons, code) ? reasons[code] : "Dictation stopped: " + code + ".";
  api.devices = async () => {
    if (!navigator.mediaDevices) return [];
    return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput").map(d => ({
      id: d.deviceId,
      label: d.label || "Microphone",
      named: ! !d.label
    }));
  };
  api.meter = async opt => {
    opt = opt || {};
    if (!navigator.mediaDevices) throw new Error("audio-capture");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: opt.deviceId ? { deviceId: { exact: opt.deviceId } } : true
    });
    const Ctx = root.AudioContext || root.webkitAudioContext;
    const ctx = new Ctx();
    const an = ctx.createAnalyser();
    const buf = new Float32Array(1024);
    an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const timer = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      if (opt.onLevel) opt.onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 6));
    }, 70);
    const track = stream.getAudioTracks()[0];
    return {
      label: track.label,
      id: track.getSettings().deviceId,
      stop() {
        clearInterval(timer);
        stream.getTracks().forEach(t => t.stop());
        ctx.close();
      }
    };
  };

  // One panel: choose the microphone, see that it hears you, try dictation, and set up spoken replies.
  const panelStyle = `
#micCheck{width:min(560px,94vw);max-height:92dvh;overflow:auto;padding:20px;border:1px solid #2f4460;border-radius:15px;background:#0f1624;color:#e5eefa;font:15px/1.5 'Segoe UI Variable','Segoe UI',sans-serif;box-shadow:0 24px 80px #000c,0 0 40px #29c7ff1c}
#micCheck::backdrop{background:#030714cc;backdrop-filter:blur(4px)}
#micCheck .vh{display:flex;align-items:center;gap:10px}#micCheck .vh b{font-size:18px;margin-right:auto}
#micCheck h4{margin:18px 0 6px;font-weight:600;font-size:13px;color:#8fe9fb}
#micCheck select{width:100%;padding:8px;background:#101a2b;color:#e3ecfa;border:1px solid #30405a;border-radius:8px}
#micCheck .bar{height:10px;background:#0a101c;border:1px solid #2a3a54;border-radius:7px;margin-top:9px;overflow:hidden}
#micCheck .bar i{display:block;height:100%;width:100%;transform:scaleX(0);transform-origin:left;background:linear-gradient(90deg,#38f9d3,#58caff);transition:transform .07s}
#micCheck .info{font-size:13px;color:#9fb3cf;margin-top:5px}
#micCheck .words{min-height:44px;padding:9px;background:#0a101c;border:1px solid #2a3a54;border-radius:8px}
#micCheck .verdict{margin-top:9px;padding:10px;border-radius:8px;background:#141f32;font-size:14px}
#micCheck .verdict.good{background:#0e3538}#micCheck .verdict.bad{background:#3d2b22}
#micCheck label{display:flex;align-items:center;gap:10px;margin:8px 0;font-weight:400}#micCheck label span{flex:none;width:70px}#micCheck label select{margin:0}
#micCheck input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#57cdff}
#micCheck button{background:#17233a;color:#cfe6ff;border:1px solid #30405a;border-radius:8px;padding:7px 13px;cursor:pointer;font:600 13px 'Segoe UI',sans-serif}
#micCheck button:hover{border-color:#579aaf}#micCheck :focus-visible{outline:2px solid #6ae9fc;outline-offset:2px}`;
  api.check = () => {
    const d = root.document;
    if (!d || d.getElementById("micCheck")) return;
    if (!d.getElementById("micCheckStyle")) {
      const css = d.createElement("style");
      css.id = "micCheckStyle";
      css.textContent = panelStyle;
      d.head.append(css);
    }
    const el = d.createElement("dialog");
    el.id = "micCheck";
    el.setAttribute("aria-label", "Voice and microphone");
    el.innerHTML =
      '<div class=vh><b>Voice and microphone</b><button type=button data-x>Close</button></div>' +
        '<h4>Microphone</h4><select data-dev aria-label="Microphone"></select><div class=bar><i data-bar></i></div><div class=info data-lvl role=status>Opening the microphone…</div>' +
        '<h4>Dictation</h4><div class=words data-txt>Say a sentence.</div><div class=verdict data-verdict role=status>Listening…</div>' +
        '<h4>Spoken replies</h4><label><input type=checkbox data-replies> Read new replies aloud</label>' +
        team.map(([id, n]) =>
          '<label><span>' +
            n +
            '</span><select data-voice=' +
            id +
            '></select><button type=button data-say=' +
            id +
            '>Test</button></label>').join('') +
        '<div class=info data-sayinfo role=status></div>';
    d.body.append(el);
    el.showModal();
    const q = s => el.querySelector(s);
    let m = null;
    let mic = null;
    let peak = 0;
    let words = "";
    let err = "";
    let shown = "";
    let open = true;
    let turn = 0;
    let turnMic = 0;
    function verdict() {
      const heard = peak > .08;
      const kind = words ? "good" : err || heard ? "bad" : "";
      const text =
        words
          ? "Dictation works. The microphone hears you and the words come back."
          : err
          ? api.explain(err)
          : heard
          ? "The microphone hears you, but no words have come back yet. If this stays, use Windows + H or open Studio in Chrome."
          : "No sound from this microphone yet. Speak, or choose another microphone above.";
      if (text !== shown) {
        shown = text;
        const v = q("[data-verdict]");
        v.textContent = text;
        v.className = "verdict " + kind;
      }
    }
    async function start(id) {
      const mine = ++turn;
      if (m) m.stop();
      m = null;
      peak = 0;
      try {
        if (!id) {
          const best = await chooseMic();
          id = best && best.id;
        }
        const next = await api.meter({
          deviceId: id,
          onLevel(l) {
            if (mine !== turn) return;
            peak = Math.max(peak * .995, l);
            q("[data-bar]").style.transform = "scaleX(" + l.toFixed(3) + ")";
            verdict();
          }
        });
        if (!open || mine !== turn) {
          next.stop();
          return;
        }
        m = next;
        const list = await api.devices();
        const sel = q("[data-dev]");
        const real = list.filter(x => !aliasId(x.id));
        sel.textContent = "";
        for (const x of real.length ? real : list) {
          const o = d.createElement("option");
          o.value = x.id;
          o.textContent = x.label;
          sel.append(o);
        }
        // "Default" is an alias, so select the device it stands for.
        const using = real.find(x => x.id === m.id) || real.find(x => m.label.includes(x.label));
        if (using) sel.value = using.id;
        const choose = !api.supported.listen || await canChoose();
        if (mine !== turn || !open) return;
        q("[data-lvl]").textContent =
          (silentDevice.test(m.label)
            ? "This is a virtual VR device and is usually silent. Choose your real microphone. "
            : "") +
            (choose
              ? "Studio remembers the microphone you choose here."
              : "This browser can only dictate from the Windows default microphone. Change it in Windows sound settings, or open Studio in Chrome.");
      } catch (e) {
        if (open && mine === turn)
          q("[data-lvl]").textContent = api.explain(
            e.name === "NotAllowedError" ? "not-allowed" : "audio-capture"
          );
      }
    }
    function dictate() {
      const mine = ++turnMic;
      if (mic) mic.stop();
      mic = null;
      if (!api.supported.listen) {
        err = "unsupported";
        verdict();
        return;
      }
      const now = () => open && mine === turnMic;
      mic = api.listen({
        onText(t) {
          if (now()) {
            words = t;
            q("[data-txt]").textContent = t;
            verdict();
          }
        },
        onError(e) {
          if (now()) {
            err = e;
            verdict();
          }
        },
        onEnd() {
          if (now() && !err && !words)
            q(
              "[data-txt]"
            ).textContent = "Dictation paused. Choose a microphone or reopen this panel to try again.";
        }
      });
    }
    q("[data-dev]").onchange = async e => {
      const o = e.target.selectedOptions[0];
      api.microphone({ id: o.value, label: o.textContent });
      words = err = "";
      q("[data-txt]").textContent = "Say a sentence.";
      await start(o.value);
      if (open) dictate();
    };
    function fillVoices() {
      if (!open) return;
      const names = api.list();
      for (const sel of el.querySelectorAll("[data-voice]")) {
        const who = sel.dataset.voice;
        const v = voiceFor(who);
        sel.textContent = "";
        for (const n of names) {
          const o = d.createElement("option");
          o.value = o.textContent = n;
          sel.append(o);
        }
        if (v) sel.value = v.name;
        sel.onchange = () => api.voices(who, { name: sel.value });
      }
      q("[data-sayinfo]").textContent =
        names.length
          ? ""
          : "This browser has not listed any voices yet. Try Test once, or open Studio in Chrome.";
    }
    fillVoices();
    if (synth && synth.addEventListener) synth.addEventListener("voiceschanged", fillVoices);
    q("[data-replies]").checked = api.replies();
    q("[data-replies]").disabled = !api.supported.speak;
    q("[data-replies]").onchange = e => api.replies(e.target.checked);
    el.querySelectorAll("[data-say]").forEach(b =>
      b.onclick = () => {
        api.stop();
        q("[data-sayinfo]").textContent =
          api.speak(b.dataset.say, "Voice check. If you can hear this, spoken replies work.")
            ? "You should hear a line now. If not, check the speakers in Windows sound settings."
            : "This browser cannot speak.";
      });
    q("[data-x]").onclick = () => el.close();
    el.addEventListener("close", () => {
      open = false;
      turn++;
      turnMic++;
      if (m) m.stop();
      if (mic) mic.stop();
      if (synth && synth.removeEventListener) synth.removeEventListener("voiceschanged", fillVoices);
      el.remove();
    });
    // The meter asks for permission first, so the browser shows one question instead of two.
    start().then(() => {
      if (open) dictate();
    });
  };
  if (synth) synth.getVoices();
  // Offer the check wherever the page has a Dictate button.
  if (root.document)
    root.document.addEventListener("DOMContentLoaded", () => {
      const dict = root.document.getElementById("dict");
      if (!dict || root.document.getElementById("micCheckBtn")) return;
      const b = root.document.createElement("button");
      b.id = "micCheckBtn";
      b.type = "button";
      b.className = "light";
      b.textContent = "Mic check";
      b.onclick = api.check;
      dict.parentElement.insertBefore(b, dict.nextSibling);
    });
  root.OfficeVoice = api;
})(typeof window !== "undefined" ? window : globalThis);
