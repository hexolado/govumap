/* Saves reports on this device, or in Firebase when config.js has an address. */
(function () {
  "use strict";
  var KEY = "govu-reports-v1";
  var url = (window.GOVU_CONFIG.firebaseUrl || "").trim().replace(/\/+$/, "");
  var HOUR = 3600000;

  function samples() {
    // Invented reports so the map is not empty. [north m, east m, hours ago, bagged food, cattle, size, place, cleared after h]
    var c = window.GOVU_CONFIG.mapCentre, now = Date.now();
    return [
      [120, -80, 70, 1, 1, "large", "Sample: roadside crates"], [130, -70, 52, 1, 1, "medium", ""],
      [112, -92, 30, 1, 0, "large", ""], [125, -84, 6, 1, 1, "large", ""],
      [-260, 310, 40, 1, 1, "medium", "Sample: corner by tea stall"], [-252, 300, 9, 1, 0, "medium", ""],
      [420, 260, 20, 1, 0, "large", "Sample: behind the market"],
      [-430, -300, 28, 0, 1, "small", "Sample: empty plot"],
      [60, 560, 5, 0, 0, "medium", "Sample: bus stop"],
      [500, -420, 320, 1, 1, "large", "", 74], [-100, -520, 300, 1, 0, "medium", "", 90],
      [300, 80, 290, 1, 1, "medium", "", 61], [-380, 90, 270, 1, 1, "large", "", 66],
      [210, 420, 250, 1, 0, "small", "", 48], [-200, -210, 200, 1, 1, "medium", "", 30],
      [380, -150, 150, 1, 0, "medium", "", 22], [-60, 240, 120, 1, 1, "large", "", 15],
      [-330, 430, 90, 0, 1, "small", "", 11]
    ].map(function (s, i) {
      var at = now - s[2] * HOUR;
      var r = {
        id: "sample-" + (i + 1), sample: true, createdAt: at,
        lat: c.lat + s[0] / 111320, lng: c.lng + s[1] / (111320 * Math.cos(c.lat * Math.PI / 180)),
        foodInPlastic: !!s[3], cattle: !!s[4], size: s[5], place: s[6], note: "", photo: "", status: "open"
      };
      if (s[7]) { r.status = "cleared"; r.clearedAt = at + s[7] * HOUR; }
      return r;
    });
  }

  function read() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
    if (raw === null) {
      var first = samples();
      try { write(first); } catch (e) { /* show samples without saving */ }
      return first;
    }
    try { return JSON.parse(raw) || []; } catch (e) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); }
    catch (e) { throw new Error("This browser has no space left to save the report. Remove the photo and try again."); }
  }
  async function call(path, method, body) {
    var res;
    try {
      res = await fetch(url + path, { method: method, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch (e) { throw new Error("Could not reach the report database. Check your connection and try again."); }
    if (!res.ok) throw new Error("The report database refused the request (" + res.status + "). Check the Firebase address and rules.");
    return res.json();
  }
  function valid(r) {
    return r && isFinite(r.lat) && isFinite(r.lng) && isFinite(r.createdAt);
  }

  window.GovuStore = {
    shared: !!url,
    list: async function () {
      if (!url) return read().filter(valid);
      var data = (await call("/reports.json", "GET")) || {};
      return Object.keys(data).map(function (id) { return Object.assign({}, data[id], { id: id }); }).filter(valid);
    },
    add: async function (report) {
      var id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      var r = Object.assign({}, report, { createdAt: Date.now(), status: "open" });
      if (url) await call("/reports/" + id + ".json", "PUT", r);
      else write(read().concat([Object.assign({ id: id }, r)]));
      return id;
    },
    setCleared: async function (ids, cleared) {
      var at = Date.now();
      if (url) {
        var patch = {};
        ids.forEach(function (id) {
          patch[id + "/status"] = cleared ? "cleared" : "open";
          patch[id + "/clearedAt"] = cleared ? at : null;
        });
        await call("/reports.json", "PATCH", patch);
        return;
      }
      write(read().map(function (r) {
        if (ids.indexOf(r.id) < 0) return r;
        r = Object.assign({}, r, { status: cleared ? "cleared" : "open" });
        if (cleared) r.clearedAt = at; else delete r.clearedAt;
        return r;
      }));
    },
    removeSamples: async function () {
      write(read().filter(function (r) { return !r.sample; }));
    }
  };
})();
