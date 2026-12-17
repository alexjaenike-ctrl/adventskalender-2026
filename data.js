/* Touchdown-Album – Sammeldaten. Teams und Spieler nach Kader-Stand 2026; Ratings, Werte und Editionen sind erfunden. */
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
// Basis-Rating nach echter Klasse des Spielers (1 = Ergänzungsspieler … 5 = Superstar).
// Basis-Karten sind bewusst schwach: Die richtig guten Karten sind die seltenen Sonder-Editionen.
const TIER_OVR = [0, 50, 58, 66, 74, 82];
const TEAMS = TEAMS_RAW.map(r => {
  const name = r[1];
  return {k:r[0], n:name, s:name.split(" ").pop(), div:r[2], conf:r[2].slice(0, 3), c1:r[3], c2:r[4],
    pl:r[5].split(";").map(x => { const a = x.split("|"); return {n:a[0], p:a[1], t:+a[2]}; })};
});
const TEAM = {}; TEAMS.forEach(t => { TEAM[t.k] = t; });
const PLAYERS = [];
TEAMS.forEach(t => t.pl.forEach(p => PLAYERS.push({t:t.k, n:p.n, p:p.p, sl:SLOT_POS[p.p], ti:p.t, ovr:TIER_OVR[p.t] + hashN(p.n) % 4})));
const lastName = n => n.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" ").slice(1).join(" ") || n;

/* ===================================================================
   Sammel-Serien nach dem Vorbild echter Sammelkarten-Jahrgänge
   (Aufbau, Pack-Inhalte, Box-Arten, Quoten und Preise angelehnt an echte
   NFL-Kartenserien 2026, aber mit eigenen Namen)
   =================================================================== */
const SERIES = {
  s:{n:"Serie 26", ico:"📘", c1:"#0b3d91", c2:"#e9eef8", d:"Die klassische Jahres-Serie auf Papier: viele Karten pro Pack, Regenbogenfolie, nummerierte Farben, Trikot-Karten und Autogramme. Ideal, um das Album zu füllen."},
  c:{n:"Chrom 26", ico:"💿", c1:"#3a3f4a", c2:"#c8d3e6", d:"Glänzende Chrom-Karten mit der großen Prisma-Farbleiter von Aqua /199 bis zum Super-Einzelstück 1/1. Wenige Karten pro Pack, dafür die begehrtesten Parallels, Autogramme und Case-Hits."},
  e:{n:"Edel 26", ico:"💼", c1:"#1a1208", c2:"#ffd25e", d:"Luxus-Serie: Jede Box enthält genau eine Karte – ein Patch-Autogramm eines Stars, höchstens 10 Stück weltweit."},
  x:{n:"Holiday 26", ico:"🎄", c1:"#0e5130", c2:"#c8202b", d:"Die Weihnachts-Serie: Serie-26-Karten im Winterlook und die seltene Schneeflocken-Parallel /24."}
};

/* Varianten einer Spielerkarte.
   set = Serie, kind = base (Basis), par (Parallel), ins (Insert), hit (Autogramm/Trikot)
   run = Auflage (Seriennummer x/run), mult = Wert × Basiswert des Spielers, o = Seltenheits-Rang 0–6,
   sty = Kartenlook, col = Farbe der Parallel */
const ED = {
  // ---- Serie 26 (Papier) ----
  s:  {n:"Basis", set:"s", kind:"base", mult:1, o:0, sty:"b"},
  sr: {n:"Regenbogenfolie", set:"s", kind:"par", mult:4, o:1, sty:"rf"},
  sg: {n:"Grün", set:"s", kind:"par", run:99, mult:30, o:2, sty:"num", col:"#3fd47a"},
  so: {n:"Gold", set:"s", kind:"par", run:50, mult:50, o:2, sty:"num", col:"#ffd25e"},
  sor:{n:"Orange", set:"s", kind:"par", run:25, mult:100, o:3, sty:"num", col:"#ff8a3d"},
  sb: {n:"Schwarz", set:"s", kind:"par", run:10, mult:250, o:4, sty:"num", col:"#111111"},
  sd: {n:"Rot", set:"s", kind:"par", run:5, mult:500, o:5, sty:"num", col:"#ff2a3d"},
  sp: {n:"Druckplatte", set:"s", kind:"par", run:1, mult:2000, o:6, sty:"plate"},
  si: {n:"Stars der Liga", set:"s", kind:"ins", mult:3, o:1, sty:"ins", ins:"si"},
  sj: {n:"Trikot-Karte", set:"s", kind:"hit", mult:50, o:2, sty:"e", relic:1},
  sa: {n:"Autogramm", set:"s", kind:"hit", mult:150, o:3, sty:"a", auto:1},
  sja:{n:"Trikot-Auto", set:"s", kind:"hit", run:25, mult:600, o:4, sty:"r", auto:1, relic:1},
  // ---- Chrom 26 ----
  c:  {n:"Chrom", set:"c", kind:"base", mult:2, o:0, sty:"cb"},
  cp: {n:"Prisma", set:"c", kind:"par", mult:6, o:1, sty:"g"},
  caq:{n:"Aqua", set:"c", kind:"par", run:199, mult:16, o:2, sty:"cn", col:"#3fe0e0"},
  cbl:{n:"Blau", set:"c", kind:"par", run:150, mult:22, o:2, sty:"cn", col:"#4da3ff"},
  cgr:{n:"Grün", set:"c", kind:"par", run:99, mult:35, o:2, sty:"cn", col:"#3fd47a"},
  cli:{n:"Lila", set:"c", kind:"par", run:75, mult:45, o:2, sty:"cn", col:"#b56bff"},
  cgo:{n:"Gold", set:"c", kind:"par", run:50, mult:80, o:3, sty:"cn", col:"#ffd25e"},
  cor:{n:"Orange", set:"c", kind:"par", run:25, mult:180, o:3, sty:"cn", col:"#ff8a3d"},
  csw:{n:"Schwarz", set:"c", kind:"par", run:10, mult:500, o:4, sty:"cn", col:"#1a1a1a"},
  crt:{n:"Rot", set:"c", kind:"par", run:5, mult:1200, o:5, sty:"cn", col:"#ff2a3d"},
  csf:{n:"Super 1/1", set:"c", kind:"par", run:1, mult:8000, o:6, sty:"i"},
  ci: {n:"Chrom-Kracher", set:"c", kind:"ins", mult:5, o:1, sty:"ins", ins:"ci"},
  ct: {n:"Titanen", set:"c", kind:"ins", mult:1500, o:5, sty:"tit", ins:"ct"},
  ca: {n:"Chrom-Auto", set:"c", kind:"hit", mult:400, o:3, sty:"a", auto:1},
  cag:{n:"Auto Gold", set:"c", kind:"hit", run:50, mult:1200, o:4, sty:"a", auto:1, col:"#ffd25e"},
  car:{n:"Auto Rot", set:"c", kind:"hit", run:5, mult:4000, o:5, sty:"a", auto:1, col:"#ff2a3d"},
  cas:{n:"Super-Auto", set:"c", kind:"hit", run:1, mult:20000, o:6, sty:"i", auto:1},
  // ---- Edel 26 ----
  ep: {n:"Patch-Auto", set:"e", kind:"hit", run:10, mult:3000, o:5, sty:"r", auto:1, patch:1},
  ep5:{n:"Patch-Auto Rot", set:"e", kind:"hit", run:5, mult:5000, o:5, sty:"r", auto:1, patch:1, col:"#ff2a3d"},
  ep1:{n:"Patch-Auto 1/1", set:"e", kind:"hit", run:1, mult:15000, o:6, sty:"i", auto:1, patch:1},
  // ---- Holiday 26 ----
  xs: {n:"Schneeflocke", set:"x", kind:"par", run:24, mult:100, o:3, sty:"x"}
};
// Rating-Bonus der Variante (je seltener, desto höher)
for (const k in ED) ED[k].plus = Math.round(Math.log2(ED[k].mult) * 1.4);
const ED_ORDER = Object.keys(ED);

// Basiswert eines Spielers (Taler für seine Serie-26-Basiskarte): Stars sind viel mehr wert
const TIER_VAL = [0, 1, 2, 4, 12, 60];
PLAYERS.forEach(p => { p.f = Math.round(TIER_VAL[p.ti] * (1 + .15 * (p.ovr - TIER_OVR[p.ti]))); });
const byOvr = PLAYERS.map((p, i) => i).sort((a, b) => PLAYERS[b].ovr - PLAYERS[a].ovr || PLAYERS[b].f - PLAYERS[a].f);
// Insert-Serien: wer ist drin?
const INS_SETS = {
  si:{n:"Stars der Liga", ico:"⭐", d:"Serie-26-Insert: die 50 besten Spieler", pl:byOvr.slice(0, 50), r:10000},
  ci:{n:"Chrom-Kracher", ico:"💥", d:"Chrom-26-Insert: alle Superstars (Klasse ★★★★★)", pl:PLAYERS.map((p, i) => i).filter(i => PLAYERS[i].ti === 5), r:25000},
  ct:{n:"Titanen", ico:"🗿", d:"Case-Hit: die 15 Größten, etwa 1 pro Kiste (12 Hobby-Boxen)", pl:byOvr.slice(0, 15), r:150000}
};
// Wer kann welche Variante haben? (Inserts nur ihre Spieler, Edel nur Klasse 3+)
const ELIG = {};
for (const v in ED) {
  const E = ED[v];
  ELIG[v] = E.ins ? INS_SETS[E.ins].pl : E.set === "e" ? PLAYERS.map((p, i) => i).filter(i => PLAYERS[i].ti >= 3) : null;
}
// Gewichte bei der Spielerauswahl: Basis gleichmäßig über die ganze Checkliste, Autogramme eher Stars
const W_HIT = [0, 1, 1, 1.4, 2, 2.6], W_EDEL = [0, 0, 0, 1, 2.2, 3.5];

/* Pack-Typen: cnt = Karten pro Pack, odds = Chance pro Pack (1/40 = "1:40 Packs").
   Jeder Treffer ersetzt eine Basiskarte. */
const PT = {
  sh: {n:"Serie Hobby-Pack", set:"s", cnt:12, lp:3,
    odds:{sr:1/2, si:1/2, sg:1/40, so:1/75, sor:1/150, sb:1/380, sd:1/760, sp:1/3000, sj:1/30, sa:1/36, sja:1/900}},
  sv: {n:"Serie Value-Pack", set:"s", cnt:8, lp:2,
    odds:{sr:1/5, si:1/3, sg:1/90, so:1/170, sor:1/340, sb:1/850, sd:1/1700, sp:1/8000, sj:1/120, sa:1/200}},
  sm: {n:"Serie Mega-Pack", set:"s", cnt:15, lp:3,
    odds:{sr:1/3, si:1/3, sg:1/45, so:1/85, sor:1/170, sb:1/420, sd:1/850, sp:1/4000, sj:1/90, sa:1/140}},
  sjb:{n:"Serie Jumbo-Pack", set:"s", cnt:40, lp:8,
    odds:{sr:1.1, si:1.5, sg:1/8, so:1/15, sor:1/30, sb:1/75, sd:1/150, sp:1/600, sj:1/9, sa:1/8, sja:1/150}},
  ch: {n:"Chrom Hobby-Pack", set:"c", cnt:4, lp:5,
    odds:{cp:.3, ci:1/4, caq:1/20, cbl:1/25, cgr:1/34, cli:1/45, cgo:1/67, cor:1/135, csw:1/340, crt:1/680, csf:1/4000, ct:1/240, ca:1/22, cag:1/500, car:1/3000, cas:1/15000}},
  cj: {n:"Chrom Jumbo-Pack", set:"c", cnt:11, lp:12,
    odds:{cp:.85, ci:.7, caq:1/7, cbl:1/9, cgr:1/12, cli:1/16, cgo:1/24, cor:1/48, csw:1/120, crt:1/240, csf:1/1450, ct:1/90, ca:1/7, cag:1/180, car:1/1100, cas:1/5500}},
  cm: {n:"Chrom Mega-Pack", set:"c", cnt:5, lp:4,
    odds:{cp:.6, ci:1/3, caq:1/16, cbl:1/20, cgr:1/28, cli:1/40, cgo:1/60, cor:1/120, csw:1/300, crt:1/600, csf:1/4500, ca:1/50, cag:1/1200}},
  chg:{n:"Chrom Hanger-Pack", set:"c", cnt:20, lp:6,
    odds:{cp:1, ci:1, caq:1/8, cbl:1/10, cgr:1/14, cli:1/18, cgo:1/28, cor:1/55, csw:1/140, crt:1/280, csf:1/2500, ca:1/45, cag:1/900}},
  ed: {n:"Edel-Pack", set:"e", cnt:1, lp:0, fixed:{ep:85, ep5:12, ep1:3}},
  xh: {n:"Holiday-Pack", set:"s", cnt:8, lp:2,
    odds:{sr:1/3, si:1/3, xs:1/8, sg:1/60, so:1/110, sor:1/220, sa:1/150}},
  ts: {n:"Team-Set", set:"s", cnt:11, lp:0, team:1}
};

/* Boxen und Packs im Laden. Preise wie im echten Laden (Dollar × 100 = Taler).
   np = Packs pro Box, pt = Pack-Typ, g = Garantien pro Box */
const PACKS = {
  spk: {s:"s", n:"Serie Hobby-Pack", ico:"📘", pt:"sh", np:1, cost:600, d:"1 Pack × 12 Karten", c1:"#0b3d91", c2:"#8fb4ff"},
  sval:{s:"s", n:"Serie Value-Box", ico:"🛒", pt:"sv", np:6, cost:2500, d:"6 Packs × 8 Karten = 48 Karten · aus dem Supermarkt", c1:"#1d4a8a", c2:"#9ec3ff"},
  smeg:{s:"s", n:"Serie Mega-Box", ico:"📦", pt:"sm", np:12, cost:5000, d:"12 Packs × 15 Karten = 180 Karten · mehr Regenbogenfolie", c1:"#14306b", c2:"#6fa8ff"},
  shob:{s:"s", n:"Serie Hobby-Box", ico:"🗃️", pt:"sh", np:20, cost:13000, g:{hit:1}, d:"20 Packs × 12 Karten = 240 Karten · 1 Autogramm oder Trikot-Karte garantiert", c1:"#0b2a66", c2:"#ffd25e"},
  sjum:{s:"s", n:"Serie Jumbo-Box", ico:"🧳", pt:"sjb", np:10, cost:28000, g:{auto:1, relic:1}, d:"10 Packs × 40 Karten = 400 Karten · 1 Autogramm + 1 Trikot-Karte garantiert", c1:"#081d4a", c2:"#ffb81c"},
  team:{s:"s", n:"Team-Set", ico:"❤️", pt:"ts", np:1, cost:1000, d:"Alle 11 Basiskarten deines Lieblingsteams, eine davon in Regenbogenfolie", c1:"#8a1020", c2:"#ffb81c", favc:1},
  chan:{s:"c", n:"Chrom Hanger-Box", ico:"🪝", pt:"chg", np:1, cost:2000, d:"1 Pack × 20 Karten · 1 Prisma und 1 Insert im Schnitt", c1:"#3a3f4a", c2:"#c8d3e6"},
  cmeg:{s:"c", n:"Chrom Mega-Box", ico:"📀", pt:"cm", np:10, cost:8000, g:{num:2}, d:"10 Packs × 5 Karten = 50 Karten · 2 nummerierte Karten garantiert", c1:"#2c3340", c2:"#9fe6ff"},
  chob:{s:"c", n:"Chrom Hobby-Box", ico:"💿", pt:"ch", np:20, cost:45000, g:{auto:1}, d:"20 Packs × 4 Karten = 80 Karten · 1 Autogramm garantiert", c1:"#1d2230", c2:"#e9f1ff"},
  cjum:{s:"c", n:"Chrom Jumbo-Box", ico:"🧰", pt:"cj", np:12, cost:80000, g:{auto:2}, d:"12 Packs × 11 Karten = 132 Karten · 2 Autogramme garantiert", c1:"#111622", c2:"#ffd25e"},
  ccase:{s:"c", n:"Chrom Hobby-Kiste", ico:"🏗️", pt:"ch", np:240, cost:400000, g:{auto:12, ct:1}, d:"12 Hobby-Boxen = 240 Packs · 12 Autogramme + 1 Titanen-Case-Hit garantiert", c1:"#05070c", c2:"#ff9ad5"},
  edel:{s:"e", n:"Edel-Box", ico:"💼", pt:"ed", np:1, cost:100000, d:"1 Karte: Patch-Autogramm eines Stars, /10, /5 oder 1/1", c1:"#1a1208", c2:"#ffd25e"},
  xbox:{s:"x", n:"Holiday-Box", ico:"🎄", pt:"xh", np:6, cost:4000, g:{xs:1}, d:"6 Packs × 8 Karten · 1 Schneeflocke /24 garantiert · nur im Dezember", c1:"#0e5130", c2:"#c8202b", season:1}
};
const FREE_PK = "spk";   // Gratis-Pack

// Wert-Grenzen: ab 10.000, 50.000, 100.000 und 1 Million werden Karten und Aufdecken immer spektakulärer
const VT = [10000, 50000, 100000, 1000000];
const vtier = v => VT.filter(x => v >= x).length;   // 0 … 4
const VT_NAME = ["unter 10.000", "ab 10.000", "ab 50.000", "ab 100.000", "ab 1 Million"];
// Wert einer Karte: Basiswert des Spielers × Faktor der Variante
const varValue = (pi, v) => { const x = PLAYERS[pi].f * ED[v].mult; return x < 1000 ? Math.round(x) : x < 1e5 ? Math.round(x / 10) * 10 : Math.round(x / 1000) * 1000; };
const SELL_RATE = .25;  // Verkaufen: 25 % des Werts
const BUY_RATE = 1.5;   // Händler: anderthalbfacher Wert
const FREE_PACK_H = 3;  // alle 3 Std. ein Gratis-Pack
const FREE_MAX = 3;     // höchstens 3 gespeichert

/* ---------- Album: 4 Stufen pro Team ---------- */
const SET_TIERS = [
  {k:"b", n:"Bronze", ico:"🥉", d:"alle 11 Spieler, egal welche Karte", ok:v => true, r:1000, rf:5000},
  {k:"s", n:"Silber", ico:"🥈", d:"alle 11 als Chrom-Karte", ok:v => ED[v].set === "c", r:2000, rf:10000},
  {k:"g", n:"Gold", ico:"🥇", d:"alle 11 nummeriert (Seriennummer)", ok:v => !!ED[v].run, r:6000, rf:30000, pk:"chan"},
  {k:"d", n:"Diamant", ico:"💎", d:"alle 11 mit Autogramm", ok:v => !!ED[v].auto, r:20000, rf:80000, pk:"chob"}
]
// Basis-Sets: die komplette Checkliste einer Serie in Basis
const BASE_SETS = {s:{n:"Serie 26 Basis-Set", v:"s", r:10000}, c:{n:"Chrom 26 Basis-Set", v:"c", r:50000}};
// Regenbogen: ein Spieler in der ganzen Chrom-Farbleiter (ohne 1/1)
const RAINBOW = ["c", "cp", "caq", "cbl", "cgr", "cli", "cgo", "cor", "csw", "crt"];

/* ---------- Sammler-Level ---------- */
const XP_CARD = {newP:8, newE:3, dup:0};          // neuer Spieler im Album, neue Variante, doppelt
const XP_O = [0, 2, 12, 35, 80, 160, 400];        // Bonus je Seltenheits-Rang
const xpNeed = l => 100 + l * 40;                 // XP von Level l auf l + 1
const LVL_TITLES = [[1, "Rookie-Sammler"], [5, "Fan"], [10, "Sammler"], [20, "Kenner"], [30, "Experte"], [40, "Profi-Sammler"], [50, "Meister-Sammler"], [75, "Legende"], [100, "Hall of Famer"]];
const lvlTitle = l => LVL_TITLES.filter(t => l >= t[0]).pop()[1];
// Belohnung für jedes neue Level, alle 5 Level zusätzlich eine Box
const lvlReward = l => ({tal:300 + l * 100, pk:l % 5 ? null : l >= 40 ? "chob" : l >= 25 ? "shob" : l >= 10 ? "smeg" : "sval"});

/* ---------- Tagesgeschenk (7-Tage-Serie) ---------- */
const GIFT = [{tal:1500}, {pk:"spk"}, {tal:2500}, {pk:"sval"}, {tal:3500}, {tal:4000}, {pk:"smeg"}];

/* ---------- Sammler-Chips: Doppelte eintauschen, fehlende Basiskarten holen ---------- */
const CHIPS_O = [1, 3, 10, 30, 60, 120, 0];   // Chips je doppelter Karte nach Seltenheit
const chipsPer = v => CHIPS_O[ED[v].o];
const CRAFT_EDS = ["s", "c", "sg"];   // Basis, Chrom und die erste nummerierte Farbe (Grün /99)
const craftCost = (pi, v) => v === "sg" ? Math.max(200, Math.round(varValue(pi, "sg") * .6)) : Math.max(v === "s" ? 5 : 50, Math.round(PLAYERS[pi].f * (v === "s" ? .3 : 3)));

/* ---------- Glücksbalken: bei 100 % ist im nächsten Pack ein Autogramm garantiert ---------- */
const LUCK_AUTO = {s:"sa", c:"ca", x:"sa", e:"ep"};

/* ---------- Tagesaufgaben (3 pro Tag) ---------- */
const MISSIONS = [
  {k:"open3", n:"Öffne 3 Packs", ev:"pack", goal:3, r:1000},
  {k:"open10", n:"Öffne 10 Packs", ev:"pack", goal:10, r:2500},
  {k:"new5", n:"Finde 5 neue Spieler fürs Album", ev:"newP", goal:5, r:1500},
  {k:"new15", n:"Finde 15 neue Spieler fürs Album", ev:"newP", goal:15, r:3000},
  {k:"par", n:"Ziehe 3 Parallels oder Inserts", ev:"glanz", goal:3, r:1500},
  {k:"num", n:"Ziehe eine nummerierte Karte", ev:"num", goal:1, r:2500},
  {k:"fav", n:"Ziehe 3 Spieler deines Lieblingsteams", ev:"fav", goal:3, r:1500},
  {k:"dup", n:"Tausche 20 Doppelte gegen Chips", ev:"dup", goal:20, r:1250},
  {k:"box", n:"Öffne eine Box (Value-Box oder größer)", ev:"bigpack", goal:1, r:2000},
  {k:"val", n:"Ziehe Karten im Wert von 5.000 Taler", ev:"val", goal:5000, r:2000}
];
const MISSION_BONUS = "sval";   // alle 3 geschafft

/* ---------- Adventskalender: jedes Türchen ein Geschenk ---------- */
const DOORS = [null,
  {ico:"🎄", pk:{xbox:1}}, {ico:"🪙", tal:10000}, {ico:"📘", pk:{spk:3}}, {ico:"🛒", pk:{sval:1}}, {ico:"🎄", pk:{xbox:1}},
  {ico:"🥾", n:"Nikolaus", pk:{xbox:2}, tal:10000}, {ico:"📦", pk:{smeg:1}}, {ico:"🪙", tal:15000}, {ico:"🎄", pk:{xbox:1}},
  {ico:"❤️", pk:{team:1}}, {ico:"🪝", pk:{chan:2}}, {ico:"🎄", pk:{xbox:1}}, {ico:"📀", pk:{cmeg:1}}, {ico:"🪙", tal:20000},
  {ico:"🌟", n:"Weihnachts-Star", pk:{xbox:1}, star:"x"}, {ico:"📦", pk:{smeg:1}}, {ico:"🪝", pk:{chan:2}}, {ico:"🦌", pk:{xbox:2}},
  {ico:"🗃️", pk:{shob:1}}, {ico:"🛷", tal:25000}, {ico:"🎄", pk:{xbox:1}}, {ico:"📀", pk:{cmeg:1}}, {ico:"🎁", pk:{shob:1, xbox:1}},
  {ico:"👑", n:"Heiligabend", pk:{chob:1}, star:"x24"}
];
const DOOR_ORDER = [7, 15, 2, 21, 11, 4, 18, 9, 13, 1, 23, 6, 16, 10, 3, 20, 12, 24, 8, 17, 5, 22, 14, 19];

/* ---------- Erfolge (Belohnung kommt sofort) ---------- */
const hasV = f => Object.keys(S.cards).some(k => f(ED[ced(k)], ced(k)));
const ACH = [
  {k:"p20", n:"Erste Schritte", d:"20 Packs geöffnet", ok:s => s.st.packs >= 20, r:2000},
  {k:"p100", n:"Pack-Fan", d:"100 Packs geöffnet", ok:s => s.st.packs >= 100, r:3000},
  {k:"p500", n:"Pack-Profi", d:"500 Packs geöffnet", ok:s => s.st.packs >= 500, r:10000},
  {k:"p2000", n:"Pack-Legende", d:"2.000 Packs geöffnet", ok:s => s.st.packs >= 2000, r:15000},
  {k:"b1", n:"Erste Box", d:"Eine Box geöffnet", ok:s => s.st.boxes >= 1, r:2000},
  {k:"b25", n:"Box-Sammler", d:"25 Boxen geöffnet", ok:s => s.st.boxes >= 25, r:10000},
  {k:"a100", n:"Dickes Album", d:"100 verschiedene Spieler", ok:() => albumCount() >= 100, r:1500},
  {k:"a250", n:"Fast alle", d:"250 verschiedene Spieler", ok:() => albumCount() >= 250, r:4000},
  {k:"a352", n:"Alle 352!", d:"Jeden Spieler der Liga gesammelt", ok:() => albumCount() >= PLAYERS.length, r:12500},
  {k:"bs", n:"Serie komplett", d:"Serie 26 Basis-Set: alle 352 Basiskarten", ok:s => !!s.sets["base:s"], r:10000},
  {k:"bc", n:"Chrom komplett", d:"Chrom 26 Basis-Set: alle 352 Chrom-Karten", ok:s => !!s.sets["base:c"], r:15000},
  {k:"ef", n:"Es glänzt", d:"Erste Regenbogenfolie oder Prisma", ok:() => hasV(E => E.sty === "rf" || E.sty === "g"), r:1000},
  {k:"en", n:"Mit Nummer", d:"Erste nummerierte Karte", ok:() => hasV(E => !!E.run), r:1500},
  {k:"ej", n:"Trikot-Stück", d:"Erste Trikot-Karte", ok:() => hasV(E => !!E.relic), r:1500},
  {k:"ea", n:"Autogramm!", d:"Erstes Autogramm", ok:() => hasV(E => !!E.auto), r:3000},
  {k:"e5", n:"Fast einmalig", d:"Eine Karte mit Auflage 5 oder weniger", ok:() => hasV(E => E.run && E.run <= 5), r:12500},
  {k:"ep", n:"Edel!", d:"Ein Patch-Autogramm aus Edel 26", ok:() => hasV(E => E.set === "e"), r:5000},
  {k:"ei", n:"Einzelstück", d:"Eine 1/1 gezogen", ok:() => hasV(E => E.run === 1), r:15000},
  {k:"ct", n:"Case-Hit!", d:"Eine Titanen-Karte gezogen", ok:() => hasV((E, v) => v === "ct"), r:12500},
  {k:"sp", n:"Besondere Nummer", d:"Eine Karte mit Seriennummer 1 oder der letzten Nummer", ok:() => Object.keys(S.cards).some(specialSerial), r:4000},
  {k:"i1", n:"Insert-Set", d:"Ein Insert-Set komplett", ok:s => Object.keys(s.sets).some(k => k.startsWith("ins:")), r:10000},
  {k:"v50", n:"Kleiner Schatz", d:"Sammlungswert 50.000", ok:() => collValue() >= 5e4, r:2000},
  {k:"v250", n:"Wertvolle Sammlung", d:"Sammlungswert 250.000", ok:() => collValue() >= 2.5e5, r:4000},
  {k:"v1m", n:"Millionär", d:"Sammlungswert 1 Million", ok:() => collValue() >= 1e6, r:12500},
  {k:"v5m", n:"Schatzkammer", d:"Sammlungswert 5 Millionen", ok:() => collValue() >= 5e6, r:15000},
  {k:"t1", n:"Erstes Team-Set", d:"Ein Team in Bronze komplett", ok:() => setCount("b") >= 1, r:2000},
  {k:"t32", n:"Die ganze Liga", d:"Alle 32 Teams in Bronze", ok:() => setCount("b") >= 32, r:10000},
  {k:"s1", n:"Chrom-Team", d:"Ein Team in Silber komplett", ok:() => setCount("s") >= 1, r:5000},
  {k:"g1", n:"Goldene Seite", d:"Ein Team in Gold komplett", ok:() => setCount("g") >= 1, r:7500},
  {k:"d1", n:"Diamant", d:"Ein Team in Diamant komplett", ok:() => setCount("d") >= 1, r:25000},
  {k:"rb5", n:"Halber Regenbogen", d:"Ein Spieler in 5 Farben der Chrom-Leiter", ok:() => PLAYERS.some((p, i) => rainbowOf(i) >= 5), r:10000},
  {k:"rb", n:"Regenbogen", d:"Ein Spieler in der ganzen Chrom-Farbleiter (10 Karten)", ok:() => PLAYERS.some((p, i) => rainbowOf(i) === RAINBOW.length), r:50000},
  {k:"l10", n:"Sammler", d:"Sammler-Level 10", ok:s => s.lvl >= 10, r:2500},
  {k:"l25", n:"Profi", d:"Sammler-Level 25", ok:s => s.lvl >= 25, r:10000},
  {k:"l50", n:"Meister", d:"Sammler-Level 50", ok:s => s.lvl >= 50, r:15000},
  {k:"st7", n:"Eine Woche dabei", d:"7 Tage am Stück das Tagesgeschenk geholt", ok:s => s.gift.best >= 7, r:3000},
  {k:"st30", n:"Treuer Sammler", d:"30 Tage am Stück", ok:s => s.gift.best >= 30, r:12500}
];
