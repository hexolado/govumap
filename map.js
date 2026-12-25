(function () {
  "use strict";
  var h = Govu.h, list = document.getElementById("hotspots"), count = document.getElementById("count");
  var filter = document.getElementById("level"), map = Govu.makeMap("map"), layer = L.layerGroup().addTo(map);
  var all = [], shown = [], fitted = false;

  function select(id, fromMap) {
    list.querySelectorAll("li").forEach(function (li) { li.classList.toggle("on", li.dataset.id === id); });
    var li = list.querySelector('li[data-id="' + CSS.escape(id) + '"]'), s = shown.find(function (x) { return x.id === id; });
    if (!s) return;
    if (fromMap) li.scrollIntoView({ block: "nearest" });
    else { map.setView(s, 18); document.getElementById("map").scrollIntoView({ block: "nearest" }); }
  }

  async function clear(s) {
    var ids = s.reports.map(function (r) { return r.id; });
    try {
      await GovuStore.setCleared(ids, true); await draw();
      Govu.toast("Marked cleared: " + s.place, "Undo", async function () {
        try { await GovuStore.setCleared(ids, false); await draw(); } catch (e) { Govu.toast(e.message); }
      });
    } catch (e) { Govu.toast(e.message); }
  }

  function item(s) {
    var photos = s.reports.filter(function (r) { return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo || ""); }).slice(-3);
    var notes = s.reports.filter(function (r) { return r.note; });
    return h("li", { "data-id": s.id },
      h("span", { class: "score " + s.level }, String(s.score)),
      h("div", {},
        h("h2", {}, s.place),
        h("p", { class: "why" }, s.level.charAt(0).toUpperCase() + s.level.slice(1) + " risk. " + Govu.reasons(s)),
        notes.length ? h("p", { class: "note" }, notes[notes.length - 1].note) : null,
        photos.length ? h("div", { class: "photos" }, ...photos.map(function (r) { return h("img", { src: r.photo, alt: "Reported pile at " + s.place }); })) : null,
        h("p", { class: "actions" },
          h("button", { type: "button", class: "button small", onclick: function () { clear(s); } }, "Mark cleared"),
          h("button", { type: "button", class: "link", onclick: function () { select(s.id); } }, "Show on map"),
          h("a", { href: Govu.directions(s), target: "_blank", rel: "noopener" }, "Directions"))));
  }

  function render() {
    shown = all.filter(function (s) { return filter.value === "all" || s.level === filter.value; });
    count.textContent = Govu.plural(shown.length, "open hotspot");
    list.replaceChildren(...shown.map(item));
    if (!shown.length) list.append(h("li", { class: "empty" }, all.length ? "No hotspots at this level." : "No open piles right now."));
    layer.clearLayers();
    shown.slice().reverse().forEach(function (s) {
      var n = { high: 46, medium: 40, low: 34 }[s.level];
      L.marker(s, { title: s.place, alt: s.place + ", risk score " + s.score, zIndexOffset: s.score * 10,
        icon: L.divIcon({ className: "score " + s.level, html: String(s.score), iconSize: [n, n] }) })
        .on("click", function () { select(s.id, true); }).addTo(layer);
    });
  }

  async function draw() {
    try {
      var reports = await GovuStore.list();
      Govu.notice(reports, draw);
      all = GovuRisk.hotspots(reports, Date.now(), GOVU_CONFIG);
      render();
      if (!fitted) {
        fitted = true;
        var want = decodeURIComponent(location.hash.slice(1));
        var hit = want && all.find(function (s) { return s.reports.some(function (r) { return r.id === want; }); });
        if (hit) select(hit.id);
        else if (all.length) map.fitBounds(L.latLngBounds(all), { padding: [40, 40], maxZoom: 17 });
      }
    } catch (e) { count.textContent = e.message; }
  }

  document.getElementById("share").addEventListener("click", function () {
    if (!shown.length) { Govu.toast("There are no hotspots to share."); return; }
    var text = "Clear these first\n\n" + shown.slice(0, 10).map(function (s, i) {
      return (i + 1) + ". " + s.place + " (risk " + s.score + ")\n" + Govu.reasons(s) + "\n" + Govu.directions(s);
    }).join("\n\n");
    window.open(Govu.whatsapp(text), "_blank", "noopener");
  });

  document.getElementById("csv").addEventListener("click", function () {
    if (!shown.length) { Govu.toast("There are no hotspots to download."); return; }
    var cell = function (v) {
      if (typeof v === "string" && /^[=+\-@\t\r]/.test(v)) v = "'" + v; // stop spreadsheets running it as a formula
      return '"' + String(v).replace(/"/g, '""') + '"';
    };
    var rows = [["Priority", "Place", "Risk score", "Risk level", "Reports", "Food in plastic", "Cattle seen", "First reported", "Latitude", "Longitude", "Directions"]]
      .concat(shown.map(function (s, i) {
        return [i + 1, s.place, s.score, s.level, s.reports.length, s.foodInPlastic ? "Yes" : "No", s.cattle ? "Yes" : "No",
          new Date(s.since).toLocaleString("en-IN"), s.lat.toFixed(6), s.lng.toFixed(6), Govu.directions(s)];
      }));
    var a = h("a", { download: "priority-list.csv", href: URL.createObjectURL(new Blob(["\ufeff" + rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n")], { type: "text/csv" })) });
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  filter.addEventListener("change", render);
  if (GovuStore.shared) setInterval(function () { if (!document.hidden) draw(); }, 60000);
  draw();
})();
