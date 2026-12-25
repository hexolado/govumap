/* Groups nearby reports into hotspots and scores each one from 0 to 100. */
(function (root) {
  "use strict";
  var HOUR = 3600000;

  function distance(a, b) { // metres
    var rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    var s = Math.pow(Math.sin(dLat / 2), 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.pow(Math.sin(dLng / 2), 2);
    return 12742000 * Math.asin(Math.sqrt(s));
  }

  function score(reports, now, cfg) {
    var w = cfg.weights;
    var oldest = Math.min.apply(null, reports.map(function (r) { return r.createdAt; }));
    var size = Math.max.apply(null, reports.map(function (r) {
      return { small: 0, medium: 0.5, large: 1 }[r.size] || 0;
    }));
    var any = function (key) { return reports.some(function (r) { return r[key]; }) ? 1 : 0; };
    var waited = Math.max(0, now - oldest) / HOUR;
    return Math.round(
      w.foodInPlastic * any("foodInPlastic") +
      w.cattleSeen * any("cattle") +
      w.repeatReports * Math.min(1, (reports.length - 1) / 4) +
      w.waiting * Math.min(1, waited / 72) +
      w.pileSize * size
    );
  }

  function level(value, cfg) {
    return value >= cfg.highFrom ? "high" : value >= cfg.mediumFrom ? "medium" : "low";
  }

  // Only open reports count. Each group is anchored on its earliest report.
  function hotspots(reports, now, cfg) {
    var groups = [];
    reports.filter(function (r) { return r.status === "open"; })
      .sort(function (a, b) { return a.createdAt - b.createdAt; })
      .forEach(function (r) {
        var best = null, bestD = cfg.clusterRadius;
        groups.forEach(function (g) {
          var d = distance(g[0], r);
          if (d <= bestD) { best = g; bestD = d; }
        });
        if (best) best.push(r); else groups.push([r]);
      });
    return groups.map(function (g) {
      var s = score(g, now, cfg);
      return {
        id: g[0].id, lat: g[0].lat, lng: g[0].lng, reports: g,
        score: s, level: level(s, cfg), since: g[0].createdAt,
        place: (g.find(function (r) { return r.place; }) || {}).place || "Unnamed spot",
        cattle: g.some(function (r) { return r.cattle; }),
        foodInPlastic: g.some(function (r) { return r.foodInPlastic; })
      };
    }).sort(function (a, b) { return b.score - a.score || a.since - b.since; });
  }

  // Figures for the pilot: speed of clearance and open plastic-bagged food piles per day.
  function pilot(reports, now, days) {
    var hours = reports.filter(function (r) { return r.status === "cleared" && r.clearedAt; })
      .map(function (r) { return (r.clearedAt - r.createdAt) / HOUR; })
      .sort(function (a, b) { return a - b; });
    var m = Math.floor(hours.length / 2);
    var end = new Date(now); end.setHours(23, 59, 59, 999);
    var daily = [];
    for (var i = days - 1; i >= 0; i--) {
      var d = new Date(end); d.setDate(d.getDate() - i);
      var t = Math.min(d.getTime(), now);
      daily.push({
        day: d.getTime(),
        open: reports.filter(function (r) {
          return r.foodInPlastic && r.createdAt <= t && !(r.status === "cleared" && r.clearedAt <= t);
        }).length
      });
    }
    return {
      total: reports.length,
      open: reports.filter(function (r) { return r.status === "open"; }).length,
      cleared: hours.length,
      medianHours: !hours.length ? null : hours.length % 2 ? hours[m] : (hours[m - 1] + hours[m]) / 2,
      within24: !hours.length ? null : Math.round(100 * hours.filter(function (h) { return h <= 24; }).length / hours.length),
      daily: daily
    };
  }

  var api = { distance: distance, score: score, level: level, hotspots: hotspots, pilot: pilot };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GovuRisk = api;
})(this);
