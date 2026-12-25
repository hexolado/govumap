/* Small helpers shared by every page. */
(function () {
  "use strict";
  var cfg = window.GOVU_CONFIG;

  // Builds an element. Text is always set as text, so reports cannot inject HTML.
  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "class") el.className = props[k];
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), props[k]);
      else if (props[k] !== null && props[k] !== undefined) el.setAttribute(k, props[k]);
    });
    [].slice.call(arguments, 2).forEach(function (c) {
      if (c !== null && c !== undefined) el.append(c);
    });
    return el;
  }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return "just now";
    if (m < 60) return plural(m, "minute") + " ago";
    var hrs = Math.round(m / 60);
    return hrs < 48 ? plural(hrs, "hour") + " ago" : plural(Math.round(hrs / 24), "day") + " ago";
  }
  function reasons(s) {
    var out = [];
    if (s.foodInPlastic) out.push("food in plastic bags");
    if (s.cattle) out.push("cattle seen");
    out.push(plural(s.reports.length, "report"));
    var text = out.join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1) + ". First reported " + ago(s.since) + ".";
  }
  function directions(p) {
    return "https://www.google.com/maps/search/?api=1&query=" + p.lat.toFixed(6) + "," + p.lng.toFixed(6);
  }
  function whatsapp(text) {
    return "https://wa.me/" + (cfg.whatsappNumber || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
  }

  var timer;
  function toast(message, action, fn) {
    var box = document.getElementById("toast");
    clearTimeout(timer);
    box.replaceChildren(h("span", {}, message));
    if (action) box.append(h("button", { type: "button", onclick: function () { box.replaceChildren(); fn(); } }, action));
    timer = setTimeout(function () { box.replaceChildren(); }, 8000);
  }

  // Redraws map tiles using only the site palette, dark to light.
  var STOPS = [[0, 0x35, 0x40, 0x24], [120, 0x88, 0x90, 0x63], [195, 0xCF, 0xBB, 0x99], [238, 0xE5, 0xD7, 0xC4], [255, 0xCF, 0xBB, 0x99]];
  var LUT = [];
  for (var v = 0; v < 256; v++) {
    var i = 0;
    while (v > STOPS[i + 1][0]) i++;
    var a = STOPS[i], b = STOPS[i + 1], t = (v - a[0]) / (b[0] - a[0]);
    LUT.push([1, 2, 3].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * t); }));
  }
  function makeMap(id) {
    var map = L.map(id, { zoomControl: false }).setView(cfg.mapCentre, cfg.mapZoom);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    var Tiles = L.GridLayer.extend({
      createTile: function (c, done) {
        var canvas = document.createElement("canvas"), img = new Image();
        canvas.width = canvas.height = 256;
        img.crossOrigin = "anonymous";
        img.onload = function () {
          var g = canvas.getContext("2d");
          g.drawImage(img, 0, 0);
          var d = g.getImageData(0, 0, 256, 256), p = d.data;
          for (var i = 0; i < p.length; i += 4) {
            var q = LUT[Math.round(p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114)];
            p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2];
          }
          g.putImageData(d, 0, 0);
          done(null, canvas);
        };
        img.onerror = function () { done(new Error("Tile did not load"), canvas); };
        img.src = "https://tile.openstreetmap.org/" + c.z + "/" + c.x + "/" + c.y + ".png";
        return canvas;
      }
    });
    new Tiles({
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    return map;
  }

  // Says plainly when the page is showing invented or device-only data.
  function notice(reports, refresh) {
    var el = document.getElementById("notice");
    if (!el) return;
    el.replaceChildren();
    if (GovuStore.shared) return;
    if (reports.some(function (r) { return r.sample; })) {
      el.append(h("p", {}, "These are sample reports, not real ones."),
        h("button", { type: "button", class: "link", onclick: async function () {
          try { await GovuStore.removeSamples(); refresh(); } catch (e) { toast(e.message); }
        } }, "Remove samples"));
    } else {
      el.append(h("p", {}, "Demo mode: reports are saved only in this browser."));
    }
  }

  window.Govu = { h: h, plural: plural, ago: ago, reasons: reasons, directions: directions, whatsapp: whatsapp, toast: toast, makeMap: makeMap, notice: notice };
})();
