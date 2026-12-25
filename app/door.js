// The passcode page of the phone website.
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const code = $("#code");
  const say = $("#say");
  const go = $("button");
  $("form").onsubmit = async e => {
    e.preventDefault();
    say.textContent = "";
    if (!code.value) return code.focus();
    go.disabled = true;
    try {
      const r = await fetch("/door", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.value })
      });
      if (r.ok) return location.replace("/");
      say.textContent = (await r.json().catch(() => ({
        error: "The connection answered instead of the Studio. Reload and try again."
      }))).error;
    } catch {
      say.textContent = "The Studio did not answer. Reload and try again.";
    }
    go.disabled = false;
  };
})();
