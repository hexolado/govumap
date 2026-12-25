# Govu Map

A web app that turns citizen reports of garbage piles into a priority list, so plastic-bagged food waste is cleared before cattle eat it. "Govu" is Kannada for cow.

Student prototype by G. Aravindan, CSE A Sec. Not a BBMP service.

## Put it online with GitHub Pages

1. Create a new public repository on GitHub.
2. Choose **Add file > Upload files**, then drag in everything inside this folder. `index.html` must sit at the top level of the repository.
3. Commit the files.
4. Open **Settings > Pages**. Under **Source** choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
5. After a minute or two the site is live at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

There is nothing to install or build.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | The problem, the field visit and the three riskiest piles |
| `report.html` | Report form: photo, location, cattle seen, pile size |
| `map.html` | Hotspot map and ranked list, mark cleared, WhatsApp share, CSV |
| `pilot.html` | Report-to-clearance time, open piles per day, scoring table |

## Demo mode and shared mode

**Demo mode** is the default. Reports stay in the browser that made them, and invented sample reports fill the map. Press **Remove samples** to start clean.

**Shared mode** is needed for the pilot, so everyone sees the same reports:

1. Create a project at <https://console.firebase.google.com> and add a **Realtime Database**.
2. Paste `firebase/database.rules.json` into its **Rules** tab and publish.
3. Copy the database address into `firebaseUrl` in `js/config.js`.

In shared mode anyone with the link can read reports, add one, or mark one cleared. That suits a small supervised pilot. Add crew sign-in before wider use.

## Change the settings

`js/config.js` holds the map centre, WhatsApp number, hotspot radius and risk weights. If you change the weights, update the table in `pilot.html` too.

## Not included yet

- An automatic WhatsApp bot. It needs a WhatsApp Business account and a server, which GitHub Pages does not provide. The app opens WhatsApp with the message ready to send.
- Google Maps as the base map. It needs a billing-enabled key, so the map uses OpenStreetMap. Directions open in Google Maps.

## Colours

Café Noir `#4C3D19`, Kombu Green `#354024`, Moss Green `#889063`, Tan `#CFBB99`, Bone `#E5D7C4`. They are set once at the top of `css/style.css`; map tiles are recoloured in `js/common.js`.

## Test the scoring

`node --test tests/risk.test.js`

## Credits

[Leaflet](https://leafletjs.com) (BSD 2-Clause), [Anek Latin](https://github.com/EkType/Anek) (SIL Open Font License), map data © OpenStreetMap contributors. Licences are in `vendor/`.
