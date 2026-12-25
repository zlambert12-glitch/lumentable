// The Spotify player. It lives in its own frame on its own port and only ever receives Spotify's access token.
(function () {
  "use strict";
  const home = document.querySelector("meta[name=studio]").content;
  const tell = (type, data) => parent.postMessage({ type, data }, home);
  let player = null;
  let waiting = [];
  const song = t =>
    t &&
      {
        name: t.name,
        by: (t.artists || []).map(a => a.name).join(", "),
        ms: t.duration_ms || 0,
        uri: t.uri || "",
        art:
          ((t.album && t.album.images || []).slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0] ||
            {}).url ||
            ""
      };
  window.onSpotifyWebPlaybackSDKReady = () => {
    player = new Spotify.Player({
      name: "StudioName",
      volume: .5,
      enableMediaSession: true,
      getOAuthToken: cb => {
        waiting.push(cb);
        tell("token");
      }
    });
    player.addListener("ready", d => tell("ready", d.device_id));
    player.addListener("not_ready", () => tell("gone"));
    player.addListener(
      "player_state_changed",
      s => tell(
        "state",
        s &&
          {
            song: song(s.track_window.current_track),
            next: (s.track_window.next_tracks || []).map(song),
            context: s.context && s.context.uri || "",
            at: s.position,
            ms: s.duration,
            paused: s.paused,
            shuffle: s.shuffle
          }
      )
    );
    player.addListener("autoplay_failed", () => tell("blocked"));
    for (const kind of ["initialization_error", "authentication_error", "account_error", "playback_error"])
      player.addListener(kind, () => tell("problem", kind));
    player.connect().then(ok => {
      if (!ok) tell("problem", "connect");
    });
  };
  addEventListener("message", e => {
    if (e.origin !== home || e.source !== parent || !e.data) return;
    const { type, data } = e.data;
    if (type === "token") {
      const l = waiting;
      waiting = [];
      l.forEach(cb => cb(data));
    } else if (!player) return;
    else if (type === "toggle") player.togglePlay();
    else if (type === "next") player.nextTrack();
    else if (type === "prev") player.previousTrack();
    else if (type === "volume") player.setVolume(Math.min(1, Math.max(0, +data || 0)));
    else if (type === "wake") player.activateElement();
    else if (type === "stop") player.disconnect();
  });
  addEventListener(
    "error",
    e => {
      if (e.target && e.target.tagName === "SCRIPT") tell("problem", "script");
    },
    true
  );
})();
