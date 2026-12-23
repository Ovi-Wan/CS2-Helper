// Imagini hărți (webp, optimizate din PNG-urile originale)
import mirageImg from "../assets/img/mirage.webp";
import mirageLogo from "../assets/img/mirage-logo.webp";
import infernoImg from "../assets/img/inferno.webp";
import infernoLogo from "../assets/img/inferno-logo.webp";
import ancientImg from "../assets/img/ancient.webp";
import ancientLogo from "../assets/img/ancient-logo.webp";
import dust2Img from "../assets/img/dust2.webp";
import dust2Logo from "../assets/img/dust2-logo.webp";
import nukeImg from "../assets/img/nuke.webp";
import nukeLogo from "../assets/img/nuke-logo.webp";
import overpassImg from "../assets/img/overpass.webp";
import overpassLogo from "../assets/img/overpass-logo.webp";
import anubisImg from "../assets/img/anubis.webp";
import anubisLogo from "../assets/img/anubis-logo.webp";

// Toate datele de lineup-uri (rămân separate pe hartă/side, exact ca înainte)
import mirageCtLineups from "./mirage-ct-lineups";
import mirageTLineups from "./mirage-t-lineups";
import infernoCtLineups from "./inferno-ct-lineups";
import infernoTLineups from "./inferno-t-lineups";
import ancientCtLineups from "./ancient-ct-lineups";
import ancientTLineups from "./ancient-t-lineups";
import dust2CtLineups from "./dust2-ct-lineups";
import dust2TLineups from "./dust2-t-lineups";
import nukeCtLineups from "./nuke-ct-lineups";
import nukeTLineups from "./nuke-t-lineups";
import overpassCtLineups from "./overpass-ct-lineups";
import overpassTLineups from "./overpass-t-lineups";
import anubisCtLineups from "./anubis-ct-lineups";
import anubisTLineups from "./anubis-t-lineups";

// Lista hărților. Pentru a adăuga o hartă nouă: un obiect aici, 2 fișiere de date (ct/t),
// culorile ei în THEMES și geometria în data/geometry/<id>.json.
export const maps = [
  { id: "mirage", name: "Mirage", image: mirageImg, logo: mirageLogo, focus: "38% 50%" },
  { id: "inferno", name: "Inferno", image: infernoImg, logo: infernoLogo, focus: "50% 50%" },
  { id: "ancient", name: "Ancient", image: ancientImg, logo: ancientLogo, focus: "50% 40%" },
  { id: "dust2", name: "Dust II", image: dust2Img, logo: dust2Logo, focus: "55% 50%" },
  { id: "nuke", name: "Nuke", image: nukeImg, logo: nukeLogo, focus: "52% 50%" },
  { id: "overpass", name: "Overpass", image: overpassImg, logo: overpassLogo, focus: "55% 50%" },
  { id: "anubis", name: "Anubis", image: anubisImg, logo: anubisLogo, focus: "58% 50%" },
];

// The page takes on each map's own light.
// ground / raise / line: page colours. low / high: floor and rooftop colour of the 3D model.
export const THEMES = {
  mirage: { ground: "#17414d", raise: "#1f5160", line: "#3b7180", low: "#a87b4a", high: "#f3d9a4", accent: "#ffc861" },
  inferno: { ground: "#47201f", raise: "#5a2b29", line: "#87504a", low: "#a9603f", high: "#f5cfa6", accent: "#ffb27a" },
  ancient: { ground: "#1e3f35", raise: "#295145", line: "#4c7869", low: "#6f7d5c", high: "#dfe0bd", accent: "#d9d584" },
  dust2: { ground: "#33405c", raise: "#404f6e", line: "#65769a", low: "#a88e62", high: "#f4e6c3", accent: "#f0d592" },
  nuke: { ground: "#124764", raise: "#1a597b", line: "#3f82a5", low: "#7fa3b5", high: "#f0f6f8", accent: "#f5e34b" },
  overpass: { ground: "#38432b", raise: "#465336", line: "#6f7f58", low: "#8d7553", high: "#ecdcb8", accent: "#ffb648" },
  anubis: { ground: "#34305f", raise: "#423d75", line: "#6b65a5", low: "#ac7844", high: "#f7dba8", accent: "#f7c97f" },
};

// Toate lineup-urile, indexate după id-ul hărții și side (ct/t).
export const lineupsData = {
  mirage: { ct: mirageCtLineups, t: mirageTLineups },
  inferno: { ct: infernoCtLineups, t: infernoTLineups },
  ancient: { ct: ancientCtLineups, t: ancientTLineups },
  dust2: { ct: dust2CtLineups, t: dust2TLineups },
  nuke: { ct: nukeCtLineups, t: nukeTLineups },
  overpass: { ct: overpassCtLineups, t: overpassTLineups },
  anubis: { ct: anubisCtLineups, t: anubisTLineups },
};

export function getMapById(mapId) {
  return maps.find((m) => m.id === mapId);
}
