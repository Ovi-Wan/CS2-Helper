// Console commands for a local practice server.
export const GROUPS = [
  {
    title: "Grenades",
    options: [
      { id: "ammo", label: "Unlimited grenades", on: true, lines: ["sv_infinite_ammo 1"] },
      { id: "limit", label: "Carry one of every grenade", on: true, lines: ["ammo_grenade_limit_total 5"] },
      { id: "preview", label: "Show where it will land", on: true, lines: ["sv_grenade_trajectory_prac_pipreview 1"] },
      { id: "trail", label: "Draw the flight path for 8 seconds", on: true, lines: ["sv_grenade_trajectory_prac_trailtime 8"] },
    ],
  },
  {
    title: "Round and money",
    options: [
      { id: "round", label: "60 minute rounds, no freeze time", on: true, lines: ["mp_freezetime 0", "mp_roundtime 60", "mp_roundtime_defuse 60"] },
      { id: "money", label: "Full money, buy anywhere", on: true, lines: ["mp_maxmoney 60000", "mp_startmoney 60000", "mp_buytime 9999", "mp_buy_anywhere 1"] },
      { id: "respawn", label: "Respawn after dying", on: false, lines: ["mp_respawn_on_death_ct 1", "mp_respawn_on_death_t 1"] },
    ],
  },
  {
    title: "Bots and teams",
    options: [
      { id: "bots", label: "Remove bots", on: true, lines: ["bot_kick"] },
      { id: "teams", label: "Let everyone join the same team", on: true, lines: ["mp_limitteams 0", "mp_autoteambalance 0"] },
    ],
  },
  {
    title: "Aim",
    options: [{ id: "impacts", label: "Show bullet impacts", on: false, lines: ["sv_showimpacts 1"] }],
  },
];

export const BINDS = [
  { id: "rethrow", label: "Throw the last grenade again", command: "sv_rethrow_last_grenade", key: "n", on: true },
  { id: "noclip", label: "Fly through walls", command: "noclip", key: "v", on: true },
];

export const MAP_FILES = { mirage: "de_mirage", inferno: "de_inferno", ancient: "de_ancient", dust2: "de_dust2", nuke: "de_nuke", overpass: "de_overpass", anubis: "de_anubis" };
