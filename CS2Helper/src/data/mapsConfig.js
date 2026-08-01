// Imagini hărți (folosite în Utility.jsx și MapUtility.jsx)
import mirageImg from "../assets/maps/mirage.png";
import mirageLogo from "../assets/maps/mirage-logo.png";
import infernoImg from "../assets/maps/inferno.png";
import infernoLogo from "../assets/maps/inferno-logo.png";
import ancientImg from "../assets/maps/ancient.png";
import ancientLogo from "../assets/maps/ancient-logo.png";
import dust2Img from "../assets/maps/dust2.png";
import dust2Logo from "../assets/maps/dust2-logo.png";
import nukeImg from "../assets/maps/nuke.png";
import nukeLogo from "../assets/maps/nuke-logo.png";
import overpassImg from "../assets/maps/overpass.png";
import overpassLogo from "../assets/maps/overpass-logo.png";
import anubisImg from "../assets/maps/anubis.png";
import anubisLogo from "../assets/maps/anubis-logo.png";

// Toate datele de lineup-uri (rămân separate pe hartă/side, exact ca acum)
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

// Lista hărților afișate în /utility.
// Pentru a adăuga o hartă nouă în viitor: adaugi un obiect aici + 2 fișiere de date (ct/t).
export const maps = [
  { id: "mirage", name: "Mirage", image: mirageImg, logo: mirageLogo },
  { id: "inferno", name: "Inferno", image: infernoImg, logo: infernoLogo },
  { id: "ancient", name: "Ancient", image: ancientImg, logo: ancientLogo },
  { id: "dust2", name: "Dust II", image: dust2Img, logo: dust2Logo },
  { id: "nuke", name: "Nuke", image: nukeImg, logo: nukeLogo },
  { id: "overpass", name: "Overpass", image: overpassImg, logo: overpassLogo },
  { id: "anubis", name: "Anubis", image: anubisImg, logo: anubisLogo },
];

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
