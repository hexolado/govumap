(async function () {
  "use strict";
  var h = Govu.h, $ = function (id) { return document.getElementById(id); };
  function hours(v) { return v === null ? "No data yet" : v < 48 ? Govu.plural(Math.round(v), "hour") : (v / 24).toFixed(1) + " days"; }
  async function draw() {
    try {
      var reports = await GovuStore.list();
      Govu.notice(reports, draw);
      var p = GovuRisk.pilot(reports, Date.now(), 14);
      $("median").textContent = hours(p.medianHours);
      $("within").textContent = p.within24 === null ? "No data yet" : p.within24 + "%";
      $("cleared").textContent = p.cleared + " of " + p.total;
      var max = Math.max.apply(null, p.daily.map(function (d) { return d.open; }).concat([1]));
      $("bars").replaceChildren(...p.daily.map(function (d) {
        var date = new Date(d.day);
        return h("li", {},
          h("span", { class: "n" }, String(d.open)),
          h("span", { class: "bar", style: "height:" + Math.round(d.open / max * 180) + "px" }),
          h("span", { class: "d" }, h("span", { class: "sr" }, date.toLocaleDateString("en-IN", { month: "long" }) + " "), String(date.getDate())));
      }));
      var peak = p.daily.reduce(function (a, b) { return b.open > a.open ? b : a; }), today = p.daily[13].open;
      $("trend").textContent = !peak.open ? "No plastic-bagged food piles reported in the last 14 days."
        : today < peak.open ? "Down from a peak of " + peak.open + " on " + new Date(peak.day).toLocaleDateString("en-IN", { day: "numeric", month: "long" }) + " to " + today + " today."
        : today + " open today, the highest in the last 14 days.";
    } catch (e) { $("trend").textContent = e.message; }
  }
  draw();
})();
