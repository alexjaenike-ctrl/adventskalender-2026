/* Touchdown-Album – Teams, Produkte, Boxen, Werte, Belohnungen. Die echten Checklisten stehen in sets26.js. */
"use strict";
const TEAMS_RAW = [
  ["BUF","Buffalo Bills","AFC East","#00338D","#C60C30","Josh Allen|QB|5;James Cook|RB|4;DJ Moore|WR|4;Khalil Shakir|WR|3;Dalton Kincaid|TE|3;Dion Dawkins|OT|3;Ed Oliver|DT|3;Greg Rousseau|EDGE|3;Terrel Bernard|LB|3;Christian Benford|CB|3;Amani Hooker|S|2"],
  ["MIA","Miami Dolphins","AFC East","#008E97","#FC4C02","Malik Willis|QB|3;De'Von Achane|RB|5;Kyle McCord|QB|1;Zach Sieler|DT|3;Jordyn Brooks|LB|3;Chop Robinson|EDGE|3;Kenneth Grant|DT|2;Patrick Paul|OT|2;Aaron Brewer|OL|2;Daniel Carlson|K|2;Ollie Gordon II|RB|1"],
  ["NE","New England Patriots","AFC East","#002244","#C60C30","Drake Maye|QB|5;TreVeyon Henderson|RB|3;Rhamondre Stevenson|RB|3;A.J. Brown|WR|4;Hunter Henry|TE|3;Will Campbell|OT|3;Christian Gonzalez|CB|4;Milton Williams|DT|3;Harold Landry III|EDGE|3;Robert Spillane|LB|3;Carlton Davis III|CB|2"],
  ["NYJ","New York Jets","AFC East","#125740","#FFFFFF","Geno Smith|QB|3;Breece Hall|RB|4;Garrett Wilson|WR|4;Minkah Fitzpatrick|S|3;Olu Fashanu|OT|3;Armand Membou|OT|3;Will McDonald IV|EDGE|3;Jamien Sherwood|LB|3;Mason Taylor|TE|2;Joe Tippmann|OL|2;David Bailey|EDGE|2"],
  ["BAL","Baltimore Ravens","AFC North","#241773","#9E7C0C","Lamar Jackson|QB|5;Derrick Henry|RB|4;Zay Flowers|WR|4;Mark Andrews|TE|3;Trey Hendrickson|EDGE|4;Roquan Smith|LB|4;Kyle Hamilton|S|5;Marlon Humphrey|CB|3;Nnamdi Madubuike|DT|3;Ronnie Stanley|OT|3;Malaki Starks|S|2"],
  ["CIN","Cincinnati Bengals","AFC North","#FB4F14","#000000","Joe Burrow|QB|5;Ja'Marr Chase|WR|5;Tee Higgins|WR|4;Chase Brown|RB|3;Boye Mafe|EDGE|3;Shemar Stewart|EDGE|2;Orlando Brown Jr.|OT|2;B.J. Hill|DT|2;Mike Gesicki|TE|2;DJ Turner II|CB|2;Evan McPherson|K|2"],
  ["CLE","Cleveland Browns","AFC North","#311D00","#FF3C00","Shedeur Sanders|QB|2;Denzel Ward|CB|4;Quinshon Judkins|RB|3;Jerry Jeudy|WR|3;Harold Fannin Jr.|TE|2;Mason Graham|DT|3;Carson Schwesinger|LB|3;Grant Delpit|S|2;Tytus Howard|OT|2;Elgton Jenkins|OL|3;Tyson Campbell|CB|3"],
  ["PIT","Pittsburgh Steelers","AFC North","#101820","#FFB612","T.J. Watt|EDGE|5;DK Metcalf|WR|4;Jalen Ramsey|CB|3;Cameron Heyward|DT|3;Alex Highsmith|EDGE|3;Patrick Queen|LB|3;Michael Pittman Jr.|WR|3;Jaylen Warren|RB|2;Pat Freiermuth|TE|2;Derrick Harmon|DT|2;Chris Boswell|K|3"],
  ["HOU","Houston Texans","AFC South","#03202F","#A71930","C.J. Stroud|QB|4;Nico Collins|WR|4;Will Anderson Jr.|EDGE|5;Danielle Hunter|EDGE|4;Derek Stingley Jr.|CB|5;David Montgomery|RB|3;Azeez Al-Shaair|LB|3;Kamari Lassiter|CB|3;Jalen Pitre|S|2;Dalton Schultz|TE|2;Ka'imi Fairbairn|K|2"],
  ["IND","Indianapolis Colts","AFC South","#002C5F","#A2AAAD","Riley Leonard|QB|2;Jonathan Taylor|RB|5;Anthony Richardson Sr.|QB|2;Alec Pierce|WR|3;Tyler Warren|TE|3;Charvarius Ward|CB|2;Sauce Gardner|CB|4;Grover Stewart|DT|3;Laiatu Latu|EDGE|3;Bernhard Raimann|OT|2;Camryn Bynum|S|2"],
  ["JAX","Jacksonville Jaguars","AFC South","#006778","#D7A22A","Trevor Lawrence|QB|4;Travis Hunter|WR|4;Brian Thomas Jr.|WR|4;Josh Hines-Allen|EDGE|4;Travon Walker|EDGE|3;Jessie Bates III|S|3;Jordan Davis|DT|3;Foyesade Oluokun|LB|3;Brenton Strange|TE|2;Bhayshul Tuten|RB|2;Cam Little|K|2"],
  ["TEN","Tennessee Titans","AFC South","#0C2340","#4B92DB","Cam Ward|QB|3;Carnell Tate|WR|3;Calvin Ridley|WR|3;Tony Pollard|RB|3;JC Latham|OT|3;Peter Skoronski|OL|2;Keldric Faulk|EDGE|2;Nicholas Singleton|RB|2;Jermaine Johnson II|EDGE|2;Cedric Gray|LB|2;Elic Ayomanor|WR|2"],
  ["DEN","Denver Broncos","AFC West","#FB4F14","#002244","Bo Nix|QB|4;Courtland Sutton|WR|3;Patrick Surtain II|CB|5;Nik Bonitto|EDGE|4;Zach Allen|DT|4;RJ Harvey|RB|3;Garett Bolles|OT|3;Quinn Meinerz|OL|3;Jonathon Cooper|EDGE|3;Evan Engram|TE|2;Wil Lutz|K|2"],
  ["KC","Kansas City Chiefs","AFC West","#E31837","#FFB81C","Patrick Mahomes|QB|5;Kenneth Walker III|RB|4;Rashee Rice|WR|4;Josh Downs|WR|3;Xavier Worthy|WR|3;Chris Jones|DT|4;Creed Humphrey|OL|3;Travis Kelce|TE|4;George Karlaftis|EDGE|3;Nick Bolton|LB|3;Harrison Butker|K|3"],
  ["LV","Las Vegas Raiders","AFC West","#000000","#A5ACAF","Fernando Mendoza|QB|3;Brock Bowers|TE|5;Ashton Jeanty|RB|4;Maxx Crosby|EDGE|5;Tyler Linderbaum|OL|3;Kolton Miller|OT|3;Tre Tucker|WR|2;Jack Bech|WR|2;Jeremy Chinn|S|2;Malcolm Koonce|EDGE|2;Eric Stokes|CB|2"],
  ["LAC","Los Angeles Chargers","AFC West","#0080C6","#FFC20E","Justin Herbert|QB|5;Ladd McConkey|WR|4;Quentin Johnston|WR|3;Omarion Hampton|RB|3;Joe Alt|OT|4;Rashawn Slater|OT|3;Derwin James Jr.|S|4;Khalil Mack|EDGE|4;Tuli Tuipulotu|EDGE|3;Cam Hart|CB|2;Cameron Dicker|K|3"],
  ["DAL","Dallas Cowboys","NFC East","#003594","#869397","Dak Prescott|QB|4;CeeDee Lamb|WR|5;George Pickens|WR|4;Javonte Williams|RB|3;Jake Ferguson|TE|3;Tyler Smith|OL|4;Tyler Booker|OL|2;Quinnen Williams|DT|4;Rashan Gary|EDGE|3;DaRon Bland|CB|3;Brandon Aubrey|K|3"],
  ["NYG","New York Giants","NFC East","#0B2265","#A71930","Jaxson Dart|QB|3;Malik Nabers|WR|5;Cam Skattebo|RB|3;Theo Johnson|TE|2;Andrew Thomas|OT|3;Abdul Carter|EDGE|4;Brian Burns|EDGE|4;Kayvon Thibodeaux|EDGE|3;Arvell Reese|LB|3;Paulson Adebo|CB|2;Jevon Holland|S|3"],
  ["PHI","Philadelphia Eagles","NFC East","#004C54","#A5ACAF","Jalen Hurts|QB|5;Saquon Barkley|RB|4;Dallas Goedert|TE|3;DeVonta Smith|WR|4;Landon Dickerson|OL|3;Jordan Mailata|OT|3;Jalen Carter|DT|5;Nolan Smith|EDGE|3;Zack Baun|LB|4;Quinyon Mitchell|CB|4;Cooper DeJean|CB|3"],
  ["WAS","Washington Commanders","NFC East","#5A1414","#FFB612","Jayden Daniels|QB|5;Terry McLaurin|WR|4;Stefon Diggs|WR|4;Jacory Croskey-Merritt|RB|2;Odafe Oweh|EDGE|3;Laremy Tunsil|OT|3;Josh Conerly Jr.|OT|2;Daron Payne|DT|3;Jer'Zhan Newton|DT|2;Frankie Luvu|LB|3;Austin Ekeler|RB|3"],
  ["CHI","Chicago Bears","NFC North","#0B162A","#C83803","Caleb Williams|QB|4;Rome Odunze|WR|3;Luther Burden III|WR|3;Colston Loveland|TE|3;D'Andre Swift|RB|2;Joe Thuney|OL|3;Montez Sweat|EDGE|3;Grady Jarrett|DT|2;T.J. Edwards|LB|2;Jaylon Johnson|CB|4;Dillon Thieneman|S|2"],
  ["DET","Detroit Lions","NFC North","#0076B6","#B0B7BC","Jared Goff|QB|4;Jahmyr Gibbs|RB|5;Amon-Ra St. Brown|WR|5;Jameson Williams|WR|3;Sam LaPorta|TE|3;Penei Sewell|OT|5;Aidan Hutchinson|EDGE|5;Alim McNeill|DT|2;Jack Campbell|LB|4;Brian Branch|S|3;Kerby Joseph|S|3"],
  ["GB","Green Bay Packers","NFC North","#203731","#FFB612","Jordan Love|QB|4;Josh Jacobs|RB|4;Jayden Reed|WR|3;Matthew Golden|WR|3;Tucker Kraft|TE|3;Christian Watson|WR|3;Micah Parsons|EDGE|5;Lukas Van Ness|EDGE|2;Edgerrin Cooper|LB|3;Xavier McKinney|S|4;Trey Smack|K|1"],
  ["MIN","Minnesota Vikings","NFC North","#4F2683","#FFC62F","Kyler Murray|QB|3;Kirk Cousins|QB|3;Justin Jefferson|WR|5;Jordan Addison|WR|3;T.J. Hockenson|TE|3;Aaron Jones Sr.|RB|2;Christian Darrisaw|OT|3;Brian O'Neill|OT|3;Andrew Van Ginkel|LB|3;Josh Metellus|S|2;Will Reichard|K|2"],
  ["ATL","Atlanta Falcons","NFC South","#A71930","#000000","Andy Dalton|QB|2;Michael Penix Jr.|QB|3;Bijan Robinson|RB|5;Drake London|WR|4;Kyle Pitts|TE|3;Chris Lindstrom|OL|3;Jake Matthews|OT|2;Jalon Walker|EDGE|3;James Pearce Jr.|EDGE|3;Za'Darius Smith|EDGE|3;A.J. Terrell|CB|3"],
  ["CAR","Carolina Panthers","NFC South","#0085CA","#101820","Bryce Young|QB|3;Tetairoa McMillan|WR|4;Jalen Coker|WR|2;Chuba Hubbard|RB|2;Tommy Tremble|TE|1;Ikem Ekwonu|OT|3;Robert Hunt|OL|2;Derrick Brown|DT|4;Jaelan Phillips|EDGE|3;Nic Scourton|EDGE|2;Jaycee Horn|CB|4"],
  ["NO","New Orleans Saints","NFC South","#101820","#D3BC8D","Tyler Shough|QB|2;Alvin Kamara|RB|3;Chris Olave|WR|4;Juwan Johnson|TE|2;Kelvin Banks Jr.|OT|3;Erik McCoy|OL|3;Cameron Jordan|EDGE|3;Chase Young|EDGE|3;Bryan Bresee|DT|3;Kool-Aid McKinstry|CB|2;Julian Blackmon|S|2"],
  ["TB","Tampa Bay Buccaneers","NFC South","#D50A0A","#34302B","Baker Mayfield|QB|4;Bucky Irving|RB|3;Emeka Egbuka|WR|3;Chris Godwin Jr.|WR|3;Cade Otton|TE|2;Tristan Wirfs|OT|4;Graham Barton|OL|2;Vita Vea|DT|3;Yaya Diaby|EDGE|3;Antoine Winfield Jr.|S|4;Chase McLaughlin|K|2"],
  ["ARI","Arizona Cardinals","NFC West","#97233F","#000000","Carson Beck|QB|2;James Conner|RB|2;Trey Benson|RB|2;Jeremiyah Love|RB|3;Trey McBride|TE|5;Paris Johnson Jr.|OT|3;Walter Nolen|DT|3;Josh Sweat|EDGE|3;Will Johnson|CB|3;Garrett Williams|CB|2;Budda Baker|S|3"],
  ["LAR","Los Angeles Rams","NFC West","#003594","#FFA300","Matthew Stafford|QB|5;Ty Simpson|QB|2;Kyren Williams|RB|3;Puka Nacua|WR|5;Davante Adams|WR|3;Myles Garrett|EDGE|5;Alaric Jackson|OT|2;Byron Young|EDGE|3;Kobie Turner|DT|3;Braden Fiske|DT|2;Trent McDuffie|CB|4"],
  ["SF","San Francisco 49ers","NFC West","#AA0000","#B3995D","Brock Purdy|QB|4;Christian McCaffrey|RB|4;Mike Evans|WR|4;Keenan Allen|WR|3;DeForest Buckner|DT|3;George Kittle|TE|4;Trent Williams|OT|4;Nick Bosa|EDGE|4;Mykel Williams|EDGE|2;Fred Warner|LB|5;Deommodore Lenoir|CB|3"],
  ["SEA","Seattle Seahawks","NFC West","#002244","#69BE28","Sam Darnold|QB|4;Jalen Milroe|QB|2;Zach Charbonnet|RB|2;Jaxon Smith-Njigba|WR|5;Cooper Kupp|WR|3;Charles Cross|OT|3;Leonard Williams|DT|3;DeMarcus Lawrence|EDGE|3;Ernest Jones IV|LB|3;Devon Witherspoon|CB|4;Nick Emmanwori|S|3"]
];
const SLOT_POS = {QB:"QB", RB:"RB", WR:"WR", TE:"TE", OT:"OL", OL:"OL", DT:"DL", EDGE:"DL", LB:"LB", CB:"CB", S:"S", K:"K"};
const hashN = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const TIER_OVR = [0, 50, 58, 66, 74, 82];
const TEAMS = TEAMS_RAW.map(r => {
  const name = r[1];
  return {k:r[0], n:name, s:name.split(" ").pop(), div:r[2], conf:r[2].slice(0, 3), c1:r[3], c2:r[4],
    pl:r[5].split(";").map(x => { const a = x.split("|"); return {n:a[0], p:a[1], t:+a[2]}; })};
});
const TEAM = {}; TEAMS.forEach(t => { TEAM[t.k] = t; });
// Spielerliste der Vorversion (nur noch für die Übernahme alter Spielstände)
const OLD_PL = [];
TEAMS.forEach(t => t.pl.forEach(p => OLD_PL.push({t:t.k, n:p.n, p:p.p, sl:SLOT_POS[p.p], ti:p.t, ovr:TIER_OVR[p.t] + hashN(p.n) % 4})));
const lastName = n => n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" ").slice(1).join(" ") || n;

/* ===================================================================
   Produkte nach dem Vorbild der echten NFL-Kartenserien 2026, mit eigenen Namen.
   Checklisten, Parallels und Quoten stehen in sets26.js (aus den
   veröffentlichten Checklisten übernommen, Quoten = "1 in X Packs").
   =================================================================== */
const PROD = {
  f:{n:"Serie 26", ico:"📘", c1:"#0b3d91", c2:"#e9eef8", d:"Die große Jahres-Serie auf Papier: 400 Basiskarten (300 Stars, 100 Rookies), Regenbogenfolie, nummerierte Farben, über 20 Inserts, Relics und Autogramme. Hobby- und Jumbo-Boxen mit Silberpack."},
  c:{n:"Chrom 26", ico:"💿", c1:"#3a3f4a", c2:"#c8d3e6", d:"Die Chrom-Serie: 400 glänzende Karten und die berühmte Refraktor-Leiter von Gelb /275 bis Superfraktor 1/1. Wenige Karten pro Pack, dafür die begehrtesten Rookie-Autogramme und Case-Hits."},
  h:{n:"Holiday 26", ico:"🎄", c1:"#0e5130", c2:"#c8202b", d:"Die Weihnachts-Serie: 200 Karten im Winterlook, Glitzer- und Lichterketten-Parallels, Hidden Elf, Chrom-Karten und Autogramme."}
};
const P_ORDER = ["f", "c", "h"];
const GRP = {base:"Basis", var:"Varianten", ins:"Inserts", auto:"Autogramme", ar:"Auto-Relics", rel:"Relics"};
const GRP_ORDER = ["base", "var", "ins", "rel", "auto", "ar"];
// Checklisten entpacken: SETS.f[3].cards[12] = {no:"12", pid, t (Team-Nr., -1 = mehrere), rc}
const SETS = {};
for (const p in SETS_RAW) SETS[p] = SETS_RAW[p].map((s, si) => ({p, si, n:s.n, g:s.g, run:s.run, o:s.o, fill:s.fill, v:s.v,
  par:s.par.map(a => ({n:a[0], run:a[1], o:a[2], pm:a[3]})),
  cards:s.c.split(";").map(x => { const a = x.split(","); return {no:a[0], pid:+a[1], t:+a[2], rc:+a[3]}; })}));
const secName = s => s.n === "Base" ? "Basis-Set" : s.n.replace(/^Base Rookies$/, "Basis Rookies").replace(/^Base /, "").replace(/ Checklist$/, "");
const verName = (s, vi) => vi ? s.par[vi - 1].n : "Basis";
const verRun = (s, vi) => vi ? s.par[vi - 1].run : s.run;
const isHit = s => s.g === "auto" || s.g === "ar" || s.g === "rel";
const isAuto = s => s.g === "auto" || s.g === "ar";
// Kann man diese Version aus Packs ziehen? (Basis nur, wenn der Abschnitt eine Quote hat oder Füllkarten liefert)
const verObtainable = (s, vi) => vi ? true : !!(Object.keys(s.o).length || s.fill.length);
const versions = s => [0].concat(s.par.map((x, i) => i + 1)).filter(vi => verObtainable(s, vi));

/* Boxen wie im Laden. Preise: Dollar × 100 = Taler (Topps-Preis zum Erscheinen; * = Ladenpreis geschätzt).
   np = Packs, cnt = Karten pro Pack, f = Format für die Quoten, g = Garantie pro Box, slv = Silberpack obendrauf */
const BOX = {
  fpk: {p:"f", f:"hob", n:"Hobby-Pack", ico:"📘", np:1, cnt:12, cost:650, d:"1 Pack aus der Hobby-Box · 12 Karten", c1:"#0b3d91", c2:"#8fb4ff"},
  ffat:{p:"f", f:"fat", n:"Fat Pack", ico:"🥓", np:1, cnt:36, cost:999, d:"1 dickes Pack · 36 Karten", c1:"#1d4a8a", c2:"#ffd25e", est:1},
  fhan:{p:"f", f:"han", n:"Hanger-Box", ico:"🪝", np:1, cnt:59, cost:1499, d:"1 Pack · 59 Karten · mit Diamante-Parallels", c1:"#16407a", c2:"#bff3ff"},
  fblb:{p:"f", f:"blb", n:"Value-Blaster", ico:"🛒", np:6, cnt:12, cost:2499, d:"6 Packs × 12 Karten = 72 Karten · mit Football-Parallels", c1:"#1d4a8a", c2:"#9ec3ff"},
  fmeg:{p:"f", f:"meg", n:"Mega-Box", ico:"📦", np:12, cnt:15, cost:4999, d:"12 Packs × 15 Karten = 180 Karten · mit Crackle-Parallels", c1:"#14306b", c2:"#6fa8ff"},
  fhob:{p:"f", f:"hob", n:"Hobby-Box", ico:"🗃️", np:20, cnt:12, slv:1, cost:12999, g:{hit:1}, d:"20 Packs × 12 Karten + 1 Silberpack × 5 = 245 Karten · 1 Autogramm oder Relic garantiert", c1:"#0b2a66", c2:"#ffd25e"},
  fjum:{p:"f", f:"jum", n:"Jumbo-Box", ico:"🧳", np:10, cnt:40, slv:1, cost:26999, g:{auto:1, relic:1}, d:"10 Packs × 40 Karten + 1 Silberpack × 5 = 405 Karten · 1 Autogramm + 1 Relic garantiert", c1:"#081d4a", c2:"#ffb81c"},
  team:{p:"f", f:"team", n:"Team-Set", ico:"❤️", np:1, cnt:0, cost:1000, d:"Alle Basiskarten deines Lieblingsteams aus Serie 26", c1:"#8a1020", c2:"#ffb81c", favc:1},
  chan:{p:"c", f:"han", n:"Hanger-Box", ico:"🪝", np:1, cnt:14, cost:1999, d:"1 Pack × 14 Karten · mit Pulsar-Refraktoren", c1:"#3a3f4a", c2:"#c8d3e6"},
  cblb:{p:"c", f:"blb", n:"Value-Blaster", ico:"🛒", np:7, cnt:4, cost:3499, d:"7 Packs × 4 Karten = 28 Karten · mit RayWave-Refraktoren", c1:"#2c3340", c2:"#c8d3e6", est:1},
  cmeg:{p:"c", f:"meg", n:"Mega-Box", ico:"📀", np:6, cnt:7, cost:7999, d:"6 Packs × 7 Karten = 42 Karten · mit X-Fraktoren", c1:"#2c3340", c2:"#9fe6ff"},
  cbrk:{p:"c", f:"brk", n:"Breaker's Delight", ico:"💠", np:1, cnt:12, cost:59999, g:{auto:2}, d:"1 Pack × 12 Karten · fast nur Refraktoren · 2 Autogramme garantiert", c1:"#1d2230", c2:"#ff9ad5", est:1},
  chob:{p:"c", f:"hob", n:"Hobby-Box", ico:"💿", np:20, cnt:4, cost:44999, g:{auto:1}, d:"20 Packs × 4 Karten = 80 Karten · 1 Autogramm garantiert", c1:"#1d2230", c2:"#e9f1ff"},
  cjum:{p:"c", f:"jum", n:"Jumbo-Box", ico:"🧰", np:12, cnt:11, cost:79999, g:{auto:2}, d:"12 Packs × 11 Karten = 132 Karten · 2 Autogramme garantiert", c1:"#111622", c2:"#ffd25e"},
  hmeg:{p:"h", f:"meg", n:"Mega-Box", ico:"🎄", np:10, cnt:10, cost:2999, d:"10 Packs × 10 Karten = 100 Karten · 2 Rookies pro Pack", c1:"#0e5130", c2:"#c8202b"}
};
const SLV = {n:"Silberpack", cnt:5};   // Bonus-Pack der Hobby- und Jumbo-Box: 1991-Chrom-Karten
const FMT_N = {hob:"Hobby", jum:"Jumbo", meg:"Mega", blb:"Value-Blaster", han:"Hanger", fat:"Fat Pack", brk:"Breaker's Delight", slv:"Silberpack"};
const FREE_PK = "fpk";  // Gratis-Pack
const FREE_PACK_H = 3;  // alle 3 Std. ein Gratis-Pack
const FREE_MAX = 3;     // höchstens 3 gespeichert

/* ---------- Kartenwerte (Marktwert in Dollar × 100 = Taler) ----------
   Grundwert je Teilset: v = [normal, Star-Faktor, normal Rookie, Star-Faktor Rookie].
   Beliebtheit (0–100) aus sets26.js: wie oft der Spieler in Inserts/Autos vorkommt + Hype.
   Parallels: Faktor pm aus Auflage bzw. Seltenheit. Untergrenzen für nummerierte Karten. */
const FLOOR = [[1, 75], [5, 25], [10, 15], [25, 8], [50, 5], [99, 3], [199, 1.5], [399, .8], [2026, .4]];
const VAL = new Map();
function cardUSD(p, si, ci, vi) {
  const s = SETS[p][si], c = s.cards[ci], pop = PL[c.pid][1] / 100, rc = c.rc && s.g === "base";
  let x = rc ? s.v[2] * Math.pow(s.v[3], Math.pow(pop, 1.5)) : s.v[0] * Math.pow(s.v[1], Math.pow(pop, 1.5));
  if (vi) x *= s.par[vi - 1].pm;
  const r = verRun(s, vi);
  if (r) { const f = FLOOR.find(a => r <= a[0]); if (f) x = Math.max(x, f[1] * (isHit(s) ? 2 : 1) * (p === "c" ? 1.5 : 1)); }
  return x;
}
const niceT = x => x < 100 ? Math.max(1, Math.round(x)) : x < 1000 ? Math.round(x / 5) * 5 : x < 1e4 ? Math.round(x / 10) * 10 : x < 1e5 ? Math.round(x / 100) * 100 : Math.round(x / 1000) * 1000;
const SELL_HI = .8, SELL_LO = .3, SELL_LIM = 1000;  // ab 10 $: 80 % (Gebühren), darunter nur Ramschpreis
const BUY_RATE = 1.25, BUY_MIN = 100;               // Händler: Wert + 25 %, mindestens 1 $ (Versand)
// Wert-Grenzen: ab 10 $, 50 $, 200 $ und 1.000 $ wird das Aufdecken immer spektakulärer
const VT = [1000, 5000, 20000, 100000];
const vtier = v => VT.filter(x => v >= x).length;   // 0 … 4

/* ---------- Sammler-Level ---------- */
const XP_NEW = 3;                                   // neue Karte (noch nicht in der Sammlung)
const XP_VT = [0, 10, 30, 80, 250];                 // Bonus je Wert-Stufe
const xpNeed = l => 100 + l * 40;                   // XP von Level l auf l + 1
const LVL_TITLES = [[1, "Rookie-Sammler"], [5, "Fan"], [10, "Sammler"], [20, "Kenner"], [30, "Experte"], [40, "Profi-Sammler"], [50, "Meister-Sammler"], [75, "Legende"], [100, "Hall of Famer"]];
const lvlTitle = l => LVL_TITLES.filter(t => l >= t[0]).pop()[1];
// Belohnung für jedes neue Level, alle 5 Level zusätzlich eine Box
const lvlReward = l => ({tal:300 + l * 100, pk:l % 5 ? null : l >= 40 ? "fhob" : l >= 25 ? "cmeg" : l >= 10 ? "fmeg" : "fblb"});

/* ---------- Sets: jedes Teilset in jeder Version, Team-Sets, Master-Sets ---------- */
const SET_R_RATE = .1, SET_R_MIN = 500, SET_R_MAX = 50000;  // Belohnung: 10 % des Set-Werts
const TEAM_R = 200, TEAM_R_FAV = 2000;
const MASTER_R = 5000;

/* ---------- Tagesgeschenk (7-Tage-Serie) ---------- */
const GIFT = [{tal:1500}, {pk:"fpk"}, {tal:2500}, {pk:"fblb"}, {tal:3500}, {tal:4000}, {pk:"fmeg"}];

/* ---------- Tagesaufgaben (3 pro Tag) ---------- */
const MISSIONS = [
  {k:"open3", n:"Öffne 3 Packs", ev:"pack", goal:3, r:1000},
  {k:"open10", n:"Öffne 10 Packs", ev:"pack", goal:10, r:2500},
  {k:"new20", n:"Finde 20 neue Karten", ev:"newC", goal:20, r:1500},
  {k:"new60", n:"Finde 60 neue Karten", ev:"newC", goal:60, r:3000},
  {k:"par", n:"Ziehe 3 Parallels oder Inserts", ev:"glanz", goal:3, r:1500},
  {k:"num", n:"Ziehe eine nummerierte Karte", ev:"num", goal:1, r:2500},
  {k:"fav", n:"Ziehe 3 Karten deines Lieblingsteams", ev:"fav", goal:3, r:1500},
  {k:"rc", n:"Ziehe 5 Rookie-Karten", ev:"rc", goal:5, r:1250},
  {k:"box", n:"Öffne eine Box (Value-Blaster oder größer)", ev:"bigpack", goal:1, r:2000},
  {k:"val", n:"Ziehe Karten im Wert von 2.000 Taler", ev:"val", goal:2000, r:2000}
];
const MISSION_BONUS = "fblb";   // alle 3 geschafft

/* ---------- Adventskalender: jedes Türchen ein Geschenk ---------- */
const DOORS = [null,
  {ico:"🎄", pk:{hmeg:1}}, {ico:"🪙", tal:10000}, {ico:"📘", pk:{fpk:3}}, {ico:"🛒", pk:{fblb:1}}, {ico:"🎄", pk:{hmeg:1}},
  {ico:"🥾", n:"Nikolaus", pk:{hmeg:2}, tal:10000}, {ico:"📦", pk:{fmeg:1}}, {ico:"🪙", tal:15000}, {ico:"🎄", pk:{hmeg:1}},
  {ico:"❤️", pk:{fhan:2}}, {ico:"🪝", pk:{chan:2}}, {ico:"🎄", pk:{hmeg:1}}, {ico:"📀", pk:{cmeg:1}}, {ico:"🪙", tal:20000},
  {ico:"🌟", n:"Weihnachts-Star", pk:{hmeg:1}, star:"x"}, {ico:"📦", pk:{fmeg:1}}, {ico:"🪝", pk:{chan:2}}, {ico:"🦌", pk:{hmeg:2}},
  {ico:"🗃️", pk:{fhob:1}}, {ico:"🛷", tal:25000}, {ico:"🎄", pk:{hmeg:1}}, {ico:"📀", pk:{cmeg:1}}, {ico:"🎁", pk:{fhob:1, hmeg:1}},
  {ico:"👑", n:"Heiligabend", pk:{chob:1}, star:"x24"}
];
const DOOR_ORDER = [7, 15, 2, 21, 11, 4, 18, 9, 13, 1, 23, 6, 16, 10, 3, 20, 12, 24, 8, 17, 5, 22, 14, 19];

/* ---------- Erfolge (Belohnung kommt sofort) ---------- */
const anyCard = f => Object.keys(S.cards).some(k => f(kinfo(k)));
const ACH = [
  {k:"p20", n:"Erste Schritte", d:"20 Packs geöffnet", ok:s => s.st.packs >= 20, r:2000},
  {k:"p100", n:"Pack-Fan", d:"100 Packs geöffnet", ok:s => s.st.packs >= 100, r:3000},
  {k:"p500", n:"Pack-Profi", d:"500 Packs geöffnet", ok:s => s.st.packs >= 500, r:10000},
  {k:"p2000", n:"Pack-Legende", d:"2.000 Packs geöffnet", ok:s => s.st.packs >= 2000, r:15000},
  {k:"b1", n:"Erste Box", d:"Eine Box geöffnet", ok:s => s.st.boxes >= 1, r:2000},
  {k:"b25", n:"Box-Sammler", d:"25 Boxen geöffnet", ok:s => s.st.boxes >= 25, r:10000},
  {k:"c250", n:"Dicker Stapel", d:"250 verschiedene Karten", ok:() => Object.keys(S.cards).length >= 250, r:1500},
  {k:"c1000", n:"Volle Kisten", d:"1.000 verschiedene Karten", ok:() => Object.keys(S.cards).length >= 1000, r:4000},
  {k:"c2500", n:"Sammler-Zimmer", d:"2.500 verschiedene Karten", ok:() => Object.keys(S.cards).length >= 2500, r:10000},
  {k:"bs", n:"Serie komplett", d:"Serie 26 Basis-Set: alle 400 Karten", ok:s => !!s.sets[setId("f", 0, 0)], r:10000},
  {k:"bc", n:"Chrom komplett", d:"Chrom 26: alle 300 Basis- und 100 Rookie-Karten", ok:s => !!s.sets[setId("c", 0, 0)] && !!s.sets[setId("c", 1, 0)], r:15000},
  {k:"bh", n:"Frohes Fest", d:"Holiday 26 Basis-Set komplett", ok:s => !!s.sets[setId("h", 0, 0)], r:5000},
  {k:"ef", n:"Es glänzt", d:"Erste Parallel-Karte", ok:() => anyCard(i => i.vi > 0), r:1000},
  {k:"en", n:"Mit Nummer", d:"Erste nummerierte Karte", ok:() => anyCard(i => i.run > 0), r:1500},
  {k:"ej", n:"Trikot-Stück", d:"Erstes Relic", ok:() => anyCard(i => i.s.g === "rel" || i.s.g === "ar"), r:1500},
  {k:"ea", n:"Autogramm!", d:"Erstes Autogramm", ok:() => anyCard(i => isAuto(i.s)), r:3000},
  {k:"e5", n:"Fast einmalig", d:"Eine Karte mit Auflage 5 oder weniger", ok:() => anyCard(i => i.run && i.run <= 5), r:12500},
  {k:"ei", n:"Einzelstück", d:"Eine 1/1 gezogen", ok:() => anyCard(i => i.run === 1), r:15000},
  {k:"ct", n:"Case-Hit!", d:"Ein Insert, das seltener als 1:2.000 Hobby-Packs ist", ok:() => anyCard(i => caseHit(i)), r:12500},
  {k:"sp", n:"Besondere Nummer", d:"Eine Karte mit Seriennummer 1 oder der letzten Nummer", ok:() => Object.keys(S.cards).some(specialSerial), r:4000},
  {k:"i1", n:"Insert-Set", d:"Ein Insert-Set komplett", ok:s => Object.keys(s.sets).some(k => { const i = setInfo(k); return i && i.s.g === "ins"; }), r:5000},
  {k:"m1", n:"Master-Set", d:"Ein Teilset in allen Versionen komplett", ok:s => Object.keys(s.sets).some(k => k.startsWith("m:")), r:10000},
  {k:"t1", n:"Erstes Team-Set", d:"Alle Basiskarten eines Teams aus einer Serie", ok:s => Object.keys(s.sets).some(k => k.startsWith("t:")), r:2000},
  {k:"t32", n:"Die ganze Liga", d:"Alle 32 Team-Sets der Serie 26", ok:s => Object.keys(s.sets).filter(k => k.startsWith("t:f:")).length >= 32, r:10000},
  {k:"v50", n:"Kleiner Schatz", d:"Sammlungswert 50.000", ok:() => collValue() >= 5e4, r:2000},
  {k:"v250", n:"Wertvolle Sammlung", d:"Sammlungswert 250.000", ok:() => collValue() >= 2.5e5, r:4000},
  {k:"v1m", n:"Millionär", d:"Sammlungswert 1 Million", ok:() => collValue() >= 1e6, r:12500},
  {k:"l10", n:"Sammler", d:"Sammler-Level 10", ok:s => s.lvl >= 10, r:2500},
  {k:"l25", n:"Profi", d:"Sammler-Level 25", ok:s => s.lvl >= 25, r:10000},
  {k:"l50", n:"Meister", d:"Sammler-Level 50", ok:s => s.lvl >= 50, r:15000},
  {k:"st7", n:"Eine Woche dabei", d:"7 Tage am Stück das Tagesgeschenk geholt", ok:s => s.gift.best >= 7, r:3000},
  {k:"st30", n:"Treuer Sammler", d:"30 Tage am Stück", ok:s => s.gift.best >= 30, r:12500}
];
