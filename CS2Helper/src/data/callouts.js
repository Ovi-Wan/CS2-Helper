// The geometry files use the game's own area names (what the radar prints when you stand there).
// This table turns them into what players actually say, plus other names in common use.
// Format: AreaName: ["Main name", "other name", ...]. The first name is the one shown.
const NAMES = {
  mirage: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], CTSpawn: ["CT Spawn"], TSpawn: ["T Spawn"],
    SnipersNest: ["Window", "Sniper's Nest"], Middle: ["Mid"], TopofMid: ["Top Mid"],
    Catwalk: ["Catwalk", "Short", "B Short"], Shop: ["Market", "Shop"], Truck: ["Van", "Truck"],
    TicketBooth: ["Ticket Booth", "Ticket"], Tunnel: ["Underpass"], TunnelStairs: ["Underpass Stairs"],
    Apartments: ["B Apartments", "Apps"], Balcony: ["B Balcony"], House: ["House", "T Apartments"],
    BackAlley: ["Back Alley"], SideAlley: ["T Alley", "Side Alley"], PalaceAlley: ["Palace Alley"],
    PalaceInterior: ["Palace"], TRamp: ["A Ramp", "Ramp"], Ladder: ["Ladder Room"],
    Scaffolding: ["Scaffolding", "Palace Balcony"],
    Connector: ["Connector"], Jungle: ["Jungle"], Stairs: ["Stairs"],
  },
  inferno: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], CTSpawn: ["CT Spawn"], TSpawn: ["T Spawn"],
    Middle: ["Mid"], TopofMid: ["Top Mid"], LowerMid: ["Lower Mid"], SecondMid: ["Second Mid", "Alt Mid"],
    Ruins: ["Construction", "Ruins"], TRamp: ["T Ramp"], BackAlley: ["Back Alley"],
    Apartments: ["Apartments", "Apps"], Balcony: ["Balcony"],
    Arch: ["Arch"], Banana: ["Banana"], Bridge: ["Bridge"], Deck: ["Deck"], Graveyard: ["Graveyard"],
    Kitchen: ["Kitchen"], Library: ["Library"], Pit: ["Pit"], Quad: ["Quad"], Underpass: ["Underpass"],
    Upstairs: ["Upstairs"],
  },
  ancient: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], CTSpawn: ["CT Spawn"], TSpawn: ["T Spawn"],
    Middle: ["Mid"], TopofMid: ["Top Mid"], SideHall: ["Donut", "Side Hall"], MainHall: ["A Main", "Main Hall"],
    SideEntrance: ["Cave", "Side Entrance"], Ramp: ["B Ramp", "Ramp"], BackHall: ["Back Hall"],
    TSideLower: ["Lower T Side"], TSideUpper: ["Upper T Side"],
    Alley: ["Alley"], House: ["House"], Outside: ["Outside"], Ruins: ["Ruins"], Tunnel: ["Tunnel"],
    Water: ["Water"],
  },
  dust2: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], CTSpawn: ["CT Spawn"], TSpawn: ["T Spawn"],
    Middle: ["Mid"], TopofMid: ["Top Mid"], MidDoors: ["Mid Doors"], BDoors: ["B Doors"],
    LongA: ["A Long", "Long"], LongDoors: ["Long Doors"], OutsideLong: ["Outside Long"],
    ExtendedA: ["A Short", "Extended A"], ShortStairs: ["Short Stairs"], Short: ["Short Corner"],
    Hole: ["B Window", "Hole"], UpperTunnel: ["Upper Tunnels", "Upper B"], LowerTunnel: ["Lower Tunnels", "Lower B"],
    OutsideTunnel: ["Outside Tunnels"], TunnelStairs: ["Tunnel Stairs"], ARamp: ["A Ramp"], UnderA: ["Under A"],
    Side: ["Side Pit"], Ramp: ["Site Ramp"], TRamp: ["T Ramp"],
    Catwalk: ["Catwalk"], Pit: ["Pit"],
  },
  nuke: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], CTSpawn: ["CT Spawn"], TSpawn: ["T Spawn"],
    LockerRoom: ["Locker Room", "Lockers"], HutRoof: ["Hut Roof"], Decon: ["Decon"], Vents: ["Vent", "Vents"],
    Control: ["Control Room"], Observation: ["Observation"], Vending: ["Vending"],
    Admin: ["Admin"], Catwalk: ["Catwalk"], Crane: ["Crane"], Garage: ["Garage"], Heaven: ["Heaven"],
    Hell: ["Hell"], Hut: ["Hut"], Lobby: ["Lobby"], Mini: ["Mini"], Outside: ["Outside"],
    Rafters: ["Rafters"], Ramp: ["Ramp"], Roof: ["Roof"], Secret: ["Secret"], Silo: ["Silo"],
    Squeaky: ["Squeaky"], Trophy: ["Trophy"], Tunnels: ["Tunnels"],
  },
  overpass: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], TSpawn: ["T Spawn"],
    UpperPark: ["Upper Park", "Long", "A Long"], LowerPark: ["Lower Park"], Restroom: ["Toilets", "Bathrooms"],
    SnipersNest: ["Heaven", "Sniper's Nest"], BackofA: ["Back of A"], UnderA: ["Under A"], TStairs: ["T Stairs"],
    StorageRoom: ["Storage Room"], SideAlley: ["Side Alley"],
    Alley: ["Alley"], Bridge: ["Bridge"], Canal: ["Canal"], Connector: ["Connector"], Construction: ["Construction"],
    Fountain: ["Fountain"], Lobby: ["Lobby"], Pipe: ["Pipe"], Playground: ["Playground"], Stairs: ["Stairs"],
    Tunnels: ["Tunnels"], Walkway: ["Walkway"], Water: ["Water"],
  },
  anubis: {
    BombsiteA: ["A Site"], BombsiteB: ["B Site"], CTSpawn: ["CT Spawn"], TSpawn: ["T Spawn"],
    Middle: ["Mid"], MidDoors: ["Mid Doors"], BackofB: ["Back of B"], Main: ["A Main", "Main"],
    PalaceInterior: ["Palace"], OutsideLong: ["Outside Long", "B Long"], CTSideUpper: ["Upper CT Side"],
    TSideUpper: ["Upper T Side"], SnipersNest: ["Sniper's Nest"], TStairs: ["T Stairs"],
    Alley: ["Alley"], Bricks: ["Bricks"], Bridge: ["Bridge"], Canal: ["Canal"], Connector: ["Connector"],
    Fountain: ["Fountain"], Heaven: ["Heaven"], LowerTunnel: ["Lower Tunnel"], Ruins: ["Ruins"], Street: ["Street"],
    Tunnel: ["Tunnel"], TunnelStairs: ["Tunnel Stairs"], Walkway: ["Walkway"], Water: ["Water"],
  },
};

// Overpass has no area called CTSpawn in its nav data; CTs start in and around Storage Room.
const SPAWNS = { overpass: { ct: "StorageRoom" } };

export function calloutNames(mapId, area) {
  const row = NAMES[mapId]?.[area];
  if (row) return row;
  return [area.replace(/([a-z])([A-Z])/g, "$1 $2")];
}

export const calloutName = (mapId, area) => calloutNames(mapId, area)[0];

export function spawnArea(mapId, side) {
  return SPAWNS[mapId]?.[side] ?? (side === "ct" ? "CTSpawn" : "TSpawn");
}

export function knownAreas(mapId) {
  return Object.entries(NAMES[mapId] ?? {}).map(([area, names]) => ({ area, names }));
}
