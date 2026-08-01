<div align="center">

# 🎯 CS2 Helper

**Utility lineups for Counter-Strike 2, organized by map and side — search, filter, and watch the throw in seconds.**

[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Status](https://img.shields.io/badge/status-in%20progress-orange)]()

[Demo](#) · [Report a bug](../../issues) · [Request a feature](../../issues)

</div>

---

## 📸 Preview

<p align="center"> <img src="./docs/Screenshot1.png" width="45%" /> <img src="./docs/Screenshot2.png" width="45%" /> </p>


## 🧠 What is this?

CS2 Helper is a lookup tool for **smoke, flashbang, molotov and HE grenade lineups** in Counter-Strike 2. Instead of digging through YouTube or scattered notes mid-match, you pick a map, pick a side, and get a searchable, filterable list of lineups — with embedded video walkthroughs and copy-paste spawn positions where available.

Built as a personal project to practice React, client-side routing, and organizing a data-heavy UI without a backend.

## ✨ Features

- 🗺️ **7 competitive maps** — Mirage, Inferno, Ancient, Dust II, Nuke, Overpass, Anubis
- 🎯 **CT / T side split** for every map
- 🔍 **Live search** across lineup names and descriptions, with match highlighting
- 🧰 **Filter by utility type** — smokes, molotovs, flashbangs, HE grenades (adapts automatically per map)
- 🎥 **Embedded video walkthroughs** for lineups that have one, plus optional throw instructions (e.g. `W + Jumpthrow`)
- 🧭 **Callouts page** for map callout reference
- ⚡ **Fully client-side** — static data, no backend, fast page transitions with fade-in

## 🛠️ Tech stack

| | |
|---|---|
| **Framework** | React 19 |
| **Build tool** | Vite |
| **Routing** | React Router 7 (dynamic routes for map/side) |
| **Styling** | Plain CSS, component-scoped |
| **Data** | Static JS modules, one file per map/side |
| **Linting** | ESLint + `eslint-plugin-react-hooks` |

No backend, no database — all lineup data lives in versioned `.js` files under `src/data/`, which keeps the project easy to run and easy to contribute to.

## 🚀 Getting started

```bash
# 1. Clone the repo
git clone https://github.com/<your-username>/CS2-Helper.git
cd CS2-Helper/CS2Helper

# 2. Install dependencies
npm install

# 3. Run the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

Other useful commands:

```bash
npm run build     # production build → dist/
npm run preview   # preview the production build locally
npm run lint      # run ESLint
```

## 📁 Project structure

```
CS2Helper/
├── src/
│   ├── components/        # Navbar, SearchBar, MapCard, SideCard...
│   ├── data/
│   │   ├── mapsConfig.js  # central registry: maps + lineup data lookup
│   │   └── *-lineups.js   # one file per map/side (e.g. mirage-ct-lineups.js)
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Utility.jsx            # map selection grid
│   │   ├── Callouts.jsx
│   │   └── utility/
│   │       ├── MapUtility.jsx         # side selection (CT/T) for a given map
│   │       └── sides/
│   │           └── MapSideLineups.jsx # lineup list for a given map + side
│   └── App.jsx             # routes, including dynamic /utility/:map/sides/:side
└── public/
```

Routing is dynamic: `/utility/:map` and `/utility/:map/sides/:side` are each handled by a single component, driven entirely by the data in `mapsConfig.js`. Adding a new map means adding two data files and one entry in `mapsConfig.js` — no new components or routes required.

## 🗺️ Roadmap

This project is a work in progress. Planned next:

- [ ] Fill in missing descriptions and video links across all maps (currently Mirage is the most complete)
- [ ] Add lineup images/screenshots as a fallback for maps without video
- [ ] "Favorites" / "learned" tracking per lineup (local storage)
- [ ] Mobile layout pass
- [ ] Deploy a live demo (Vercel/Netlify)
- [ ] Add a few basic tests around filtering/search logic

Contributions and suggestions are welcome — feel free to open an issue.

## 👥 Authors

- [Ovi-Wan](https://github.com/Ovi-Wan)
- [HStefan340](https://github.com/HStefan340)

## 📄 License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.
