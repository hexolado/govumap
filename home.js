(async function () {
  "use strict";
  var h = Govu.h, list = document.getElementById("top-list");
  async function draw() {
    try {
      var reports = await GovuStore.list();
      Govu.notice(reports, draw);
      var spots = GovuRisk.hotspots(reports, Date.now(), GOVU_CONFIG).slice(0, 3);
      list.replaceChildren();
      if (!spots.length) list.append(h("li", { class: "empty" }, "No open piles. Seen one? Report it and it will appear here."));
      spots.forEach(function (s) {
        list.append(h("li", {},
          h("a", { href: "map.html#" + s.id, class: "row" },
            h("span", { class: "score " + s.level, "aria-label": "Risk score " + s.score }, String(s.score)),
            h("span", {}, h("strong", {}, s.place), h("span", { class: "why" }, Govu.reasons(s))))));
      });
    } catch (e) { list.replaceChildren(h("li", { class: "empty" }, e.message)); }
  }
  draw();
})();
