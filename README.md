<div align="center">

# 🎯 CS2 Helper

**Counter-Strike 2 grenade lineups, callouts and strats on interactive 3D maps. Pick your spawn, see the throw, practise it.**

[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![three.js](https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white)](https://threejs.org)
[![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com)
[![Version](https://img.shields.io/badge/version-1.0-2ea44f)](./CS2Helper/package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

[Report a bug](../../issues) · [Request a feature](../../issues)

</div>

---

## 📸 Preview

| Home: pick your spawn | Lineups |
|---|---|
| <img src="./docs/Screenshot1.png" alt="Home page with a 3D model of Mirage and a smoke thrown from T spawn to Window" /> | <img src="./docs/Screenshot2.png" alt="Lineup page with the list, the throw on the 3D map, the video and the spawn position" /> |
| **Strat planner** | **Callouts and routes** |
| <img src="./docs/Screenshot3.png" alt="Strat planner showing timed runs, smokes and a molotov on Mirage" /> | <img src="./docs/Screenshot4.png" alt="Route from CT spawn to Banana on Inferno with the time it takes" /> |

## 🧠 What is this?

CS2 Helper is a lookup and practice tool for **smoke, flashbang, molotov and HE grenade lineups** in Counter-Strike 2. Instead of digging through YouTube or scattered notes mid-match, you pick a map and a side, and see the lineup as a throw on a 3D model of the map, next to its video, the keys to press and a copy-paste spawn position.

Built as a personal project to practice React, client-side routing, and organizing a data-heavy UI without a backend.

## ✨ Features

**Lineups**
- 🎯 **Spawn picker**: choose your Mirage T spawn and get the instant window smoke for it
- 🎥 **Video, throw keys and `setpos` position** for lineups that have them
- 🔍 **Search and filters** by grenade type, saved and not learned yet
- ➕ **Add your own lineups**, then mark them as learned or saved

**Maps**
- 🗺️ **3D models of 7 maps** (Mirage, Inferno, Ancient, Dust II, Nuke, Overpass, Anubis) with a flat radar view
- 🧭 **Callouts** with the time each side needs to get there
- ⏱️ **Route timer** between any two callouts
- 🧠 **Callout quiz**: ten rounds, best score saved

**Team and practice**
- 📋 **Strat planner**: click the map to place runs and grenades, set the timing, play it back
- 🔗 **Share links** for lineups and plans. The data sits inside the link, nothing is uploaded
- 🛠️ **Practice config builder** that writes a `practice.cfg`

**Everywhere**
- ⌨️ **Site-wide search** with `/` or `Ctrl+K`. On lineup pages: `J` / `K` next and previous, `L` learned, `S` save
- 📦 **Works offline** after the first visit and installs as an app (videos still need internet)
- 📱 **Mobile layout**, reduced-motion support, and a 2D floor plan when the browser has no WebGL

### Lineup coverage

| Map | Lineups | Callouts, routes, quiz, planner |
|---|---|---|
| Mirage | 18 T, 3 CT | ✅ |
| Inferno, Ancient, Dust II, Nuke, Overpass, Anubis | Not yet, contributions welcome | ✅ |

## 🚀 Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer (or 22.12+).

**Windows, no terminal:** download the repo and double-click `start.bat`. It installs, builds and opens the site.

**Any system:**

```bash
git clone https://github.com/Ovi-Wan/CS2-Helper.git
cd CS2-Helper/CS2Helper
npm install
npm run dev
```

The dev server runs at `http://localhost:5173`.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with live reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build at `http://localhost:4173`, with the security headers on |
| `npm test` | Unit tests for map routes, lineup parsing and security |
| `npm run lint` | ESLint |

## 🛠️ Tech stack

| | |
|---|---|
| **Framework** | React 19 |
| **Build tool** | Vite 8 |
| **3D** | three.js, loaded only when a map model is on screen |
| **Routing** | React Router 7 (dynamic routes for map and side) |
| **Styling** | Plain CSS, with a colour theme per map |
| **Data** | Static JS modules, one file per map and side |
| **Storage** | `localStorage`, with backup and restore |
| **Testing and linting** | Vitest, ESLint |

No backend and no database. All lineup data lives in versioned `.js` files under `src/data/`, which keeps the project easy to run and easy to contribute to.

## 📁 Project structure

```
CS2-Helper/
├── start.bat                  # one-click start on Windows
├── docs/                      # screenshots
└── CS2Helper/
    ├── security.config.js     # content policy and headers, in one place
    ├── vercel.json            # hosting settings for Vercel
    ├── tests/
    ├── public/                # icons and app manifest
    └── src/
        ├── App.jsx            # routes
        ├── components/        # MapModel (3D), CommandPalette, LineupEditor...
        ├── pages/             # Home, Lineups, CalloutMap, Planner, Practice, Library...
        ├── hooks/
        ├── data/
        │   ├── mapsConfig.js  # maps, colours, lineup lookup
        │   ├── callouts.js    # what players call each area
        │   ├── practice.js    # console commands
        │   ├── geometry/      # floor plan and walkable links per map
        │   └── *-lineups.js   # one file per map and side
        └── lib/
            ├── modelScene.js  # the three.js scene
            ├── geometry.js    # route finding
            ├── lineups.js     # turns raw entries into what the UI shows
            ├── plans.js       # strat playback
            ├── validate.js    # checks everything that comes from outside
            ├── share.js       # packs a lineup or plan into a link
            └── store.js       # progress in localStorage
```

## ➕ Adding a lineup

The easy way: press **Add a lineup** in the site, fill it in, then **Copy as code** and paste the result into the matching `src/data/<map>-<side>-lineups.js`.

```js
{
  id: 19,
  name: "Smoke Jungle from Ramp",
  type: "smoke",               // smoke, flash, molly, heGrenade
  site: "A",                   // A, B, Mid
  action: "W + Jumpthrow",
  target: "Jungle",            // where it lands, an area name from callouts.js
  origin: "TRamp",             // where it's thrown from
  position: "setpos 1 2 3;setang 4 5 0", // optional, the output of getpos
  videoUrl: "https://www.youtube.com/embed/VIDEO_ID",
  description: "Where to aim and when to use it",
},
```

Entries that only have a name show up as "without a guide" until they get a video, keys or notes.

## 🔒 Security and privacy

- **No accounts, no tracking, no server.** What you save stays in your browser.
- **Strict content policy** on the built site: only its own scripts and styles run, and other sites can't embed it.
- **Outside data is checked first.** Backups and shared links go through `src/lib/validate.js`, which drops unknown fields, caps sizes and rebuilds console positions from plain numbers.
- **YouTube is sandboxed** on its no-cookie domain, and the player only loads when you press play.

## 🌍 Deploying

Project root `CS2Helper`, build command `npm run build`, output folder `dist`.

Netlify and Cloudflare Pages read the generated `_headers` and `_redirects`, and Vercel reads `vercel.json`. On any other host, send every path to `index.html` and copy the headers from `security.config.js`.

## 🗺️ Roadmap

- [x] Learned and saved tracking per lineup
- [x] Mobile layout
- [x] Automated tests
- [ ] Real lineups for the other six maps
- [ ] Descriptions and videos for the remaining Mirage CT lineups
- [ ] Deploy a live demo

Contributions and suggestions are welcome, feel free to open an issue.

## 👥 Authors

- [Ovi-Wan](https://github.com/Ovi-Wan)
- [HStefan340](https://github.com/HStefan340)

## 🙏 Credits

Map floor plans come from the navigation data in [awpy](https://github.com/pnxenopoulos/awpy) 1.3.1 (MIT), published in 2023, so later map updates may differ slightly. Route times assume a straight run at 250 units per second.

Counter-Strike 2 and its map images, logos and icons belong to Valve. This is a fan project, not affiliated with or endorsed by Valve.

## 📄 License

The code is distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.
