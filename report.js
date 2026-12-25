(function () {
  "use strict";
  var h = Govu.h, $ = function (id) { return document.getElementById(id); };
  var form = $("report-form"), where = $("where-status"), photoData = "", photoJob = 0, spot = null, pin = null;
  var map = Govu.makeMap("pin-map");

  function setSpot(ll, text, zoom) {
    spot = { lat: ll.lat, lng: ll.lng };
    if (!pin) {
      pin = L.marker(ll, { draggable: true, keyboard: false, icon: L.divIcon({ className: "pin", iconSize: [34, 44], iconAnchor: [17, 42] }) }).addTo(map);
      pin.on("dragend", function () { setSpot(pin.getLatLng(), "Pin moved. Drag it again if needed."); });
    } else pin.setLatLng(ll);
    if (zoom) map.setView(ll, 18);
    where.textContent = text;
    $("where-error").textContent = "";
  }
  map.on("click", function (e) { setSpot(e.latlng, "Pin placed. Drag it to adjust."); });
  $("centre").addEventListener("click", function () { setSpot(map.getCenter(), "Pin placed at the centre of the map. Drag it to adjust."); });

  $("locate").addEventListener("click", function () {
    if (!navigator.geolocation) { where.textContent = "This browser cannot share a location. Tap the map instead."; return; }
    where.textContent = "Finding your location…";
    navigator.geolocation.getCurrentPosition(function (p) {
      setSpot(L.latLng(p.coords.latitude, p.coords.longitude),
        "Location found, accurate to about " + Math.round(p.coords.accuracy) + " m. Drag the pin onto the pile.", true);
    }, function (e) {
      where.textContent = e.code === 1 ? "Location is blocked for this site. Allow it in browser settings, or tap the map."
        : "Could not find your location. Tap the map to place the pin.";
    }, { enableHighAccuracy: true, timeout: 15000 });
  });

  // Shrinks the photo. Redrawing it also strips hidden data such as GPS and phone model.
  $("photo").addEventListener("change", function () {
    var file = this.files[0], job = ++photoJob;
    photoData = ""; $("preview").replaceChildren(); $("photo-error").textContent = "";
    if (!file) return;
    var img = new Image(), src = URL.createObjectURL(file);
    img.onload = function () {
      URL.revokeObjectURL(src);
      if (job !== photoJob) return;
      var k = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      photoData = c.toDataURL("image/jpeg", 0.6);
      $("preview").replaceChildren(h("img", { src: photoData, alt: "Your photo of the pile" }),
        h("button", { type: "button", class: "link", onclick: function () {
          photoJob++; photoData = ""; $("photo").value = ""; $("preview").replaceChildren();
        } }, "Remove photo"));
    };
    img.onerror = function () { URL.revokeObjectURL(src); if (job === photoJob) $("photo-error").textContent = "That file could not be opened as a photo. Choose a JPG or PNG."; };
    img.src = src;
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!spot) {
      $("where-error").textContent = "Place the pin on the pile before sending.";
      $("locate").focus();
      return;
    }
    var button = $("send"), data = new FormData(form);
    button.disabled = true; $("send-error").textContent = "";
    var r = {
      lat: spot.lat, lng: spot.lng, photo: photoData,
      foodInPlastic: data.has("foodInPlastic"), cattle: data.has("cattle"), size: data.get("size"),
      place: data.get("place").trim(), note: data.get("note").trim()
    };
    try {
      var id = await GovuStore.add(r);
      var text = "Garbage pile cattle can reach" + (r.place ? ": " + r.place : "") + "\n" +
        (r.foodInPlastic ? "Food in plastic bags. " : "") + (r.cattle ? "Cattle seen nearby. " : "") + "Size: " + r.size + ".\n" + Govu.directions(r);
      var done = $("done");
      done.replaceChildren(
        h("h1", { tabindex: "-1" }, "Report sent"),
        h("p", {}, GovuStore.shared ? "The pile is on the map and has been scored." : "The pile is on the map in this browser. Share it on WhatsApp so a crew can see it."),
        h("p", { class: "actions" },
          h("a", { class: "button", href: "map.html#" + id }, "See it on the map"),
          h("a", { class: "button plain", href: Govu.whatsapp(text), target: "_blank", rel: "noopener" }, "Share on WhatsApp")),
        h("p", {}, h("a", { href: "report.html" }, "Report another pile")));
      $("report-page").hidden = true; done.hidden = false;
      window.scrollTo(0, 0); done.querySelector("h1").focus();
    } catch (err) {
      $("send-error").textContent = err.message;
      button.disabled = false;
    }
  });
})();
