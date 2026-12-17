/* Dynasty 26 – Spieldaten. Teams und Spieler nach Kader-Stand 2026; Werte, Editionen und Namen der KI sind erfunden. */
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
const SLOTS = [   // Aufstellung: 11 Plätze
  {k:"QB", n:"Quarterback", p:"QB", x:50, y:70}, {k:"RB", n:"Running Back", p:"RB", x:50, y:86},
  {k:"WR1", n:"Receiver 1", p:"WR", x:10, y:62}, {k:"WR2", n:"Receiver 2", p:"WR", x:90, y:62},
  {k:"TE", n:"Tight End", p:"TE", x:74, y:60}, {k:"OL", n:"Offensive Line", p:"OL", x:34, y:58},
  {k:"DL", n:"Defensive Line", p:"DL", x:50, y:40}, {k:"LB", n:"Linebacker", p:"LB", x:30, y:28},
  {k:"CB", n:"Cornerback", p:"CB", x:10, y:34}, {k:"S", n:"Safety", p:"S", x:70, y:16}, {k:"K", n:"Kicker", p:"K", x:90, y:86}
];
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

/* Editionen einer Spielerkarte */
// Editionen wie bei echten Sammelkarten: nummeriert (/99), Autogramm, Trikot-Patch, Auto-Patch und das Einzelstück 1/1.
// run = Auflage (Seriennummer x/run), o = Rang (höher = seltener)
const ED = {
  b:{n:"Basis", plus:0, col:"#9aa6bb", o:0},
  g:{n:"Glanz", plus:3, col:"#9fe6ff", o:1},
  n:{n:"Numbered", plus:6, col:"#7fe3c0", o:2, run:99},
  x:{n:"Weihnachten", plus:6, col:"#ff5a6a", o:2, run:24},
  a:{n:"Auto", plus:9, col:"#4da3ff", o:3, run:49, auto:1},
  e:{n:"Patch", plus:11, col:"#f2c14e", o:4, run:25, patch:1},
  r:{n:"Auto-Patch", plus:14, col:"#ff7a3d", o:5, run:10, auto:1, patch:1},
  i:{n:"1/1", plus:18, col:"rb", o:6, run:1, auto:1, patch:1}
};
const LVL_PLUS = [0, 0, 1, 2, 3, 4];          // OVR-Bonus je Kartenstufe
const LVL_COPIES = [0, 0, 1, 2, 3, 4];        // Doppelte für die nächste Stufe
const LVL_COST = [0, 0, 3000, 8000, 18000, 40000]; // Taler für die nächste Stufe
const CHEM = 2;                                // Team-Chemie: +2 für Spieler deines Lieblingsteams

/* Packs: je teurer, desto höher das Rating.
   lo = Mindest-Rating jeder Karte, g = garantierte Mindest-Ratings für die letzten Karten,
   dec = wie schnell hohe Ratings seltener werden (kleiner = seltener), ew = Editionen */
const PACKS = {
  rookie:{n:"Rookie-Pack", d:"3 Spieler, fast nur Basis", ico:"🧢", cost:2500, cnt:3, lo:50, hi:72, g:[], dec:.9, ew:{b:93, g:7}, fav:.1, tier:1, c1:"#3a4a5e", c2:"#b6c2d9"},
  std:{n:"Kickoff-Pack", d:"5 Spieler aus allen Teams", ico:"🏈", cost:5000, cnt:5, lo:50, g:[64], dec:.92, ew:{b:86, g:11, n:2.4, a:.3, e:.08, r:.02, i:.004}, fav:.15, tier:1, c1:"#1d3a8a", c2:"#4da3ff"},
  pro:{n:"Pro-Pack", d:"5 Spieler, 1× mindestens Glanz", ico:"💪", cost:12000, cnt:5, lo:56, g:[70], ge:["g"], dec:.92, ew:{b:76, g:18, n:4.5, a:.6, e:.15, r:.04, i:.01}, fav:.15, tier:2, c1:"#0f5a5a", c2:"#3fd4c0"},
  off:{n:"Offense-Pack", d:"5 Angreifer, 1× mindestens Glanz", ico:"🎯", cost:22000, cnt:5, lo:62, g:[74], ge:["g"], dec:.93, ew:{b:68, g:23, n:6.5, a:1, e:.3, r:.07, i:.02}, fav:.15, pos:"off", tier:2, c1:"#7a2a00", c2:"#ff8a3d"},
  def:{n:"Defense-Pack", d:"5 Verteidiger, 1× mindestens Glanz", ico:"🛡️", cost:22000, cnt:5, lo:62, g:[74], ge:["g"], dec:.93, ew:{b:68, g:23, n:6.5, a:1, e:.3, r:.07, i:.02}, fav:.15, pos:"def", tier:2, c1:"#1d2a7a", c2:"#6b8cff"},
  team:{n:"Team-Pack", d:"5 Spieler deines Lieblingsteams, 1× Numbered", ico:"❤️", cost:30000, cnt:5, lo:56, g:[], ge:["n"], dec:.95, ew:{b:70, g:22, n:6, a:.9, e:.25, r:.06, i:.02}, fav:1, tier:2, c1:"#8a1020", c2:"#ffb81c", favc:1},
  gold:{n:"Gold-Pack", d:"5 Spieler, 1× Numbered garantiert", ico:"🏆", cost:40000, cnt:5, lo:64, g:[76], ge:["n"], dec:.93, ew:{b:62, g:26, n:9, a:1.3, e:.35, r:.09, i:.025}, fav:.15, tier:3, c1:"#6b4a00", c2:"#ffd75e"},
  prime:{n:"Prime-Pack", d:"5 Spieler, 2× Numbered garantiert", ico:"💎", cost:60000, cnt:5, lo:66, g:[78, 80], ge:["n", "n"], dec:.94, ew:{b:52, g:30, n:13, a:2, e:.6, r:.18, i:.05}, fav:.15, tier:3, c1:"#3a0e6b", c2:"#c38bff"},
  elite:{n:"Auto-Pack", d:"4 Sonder-Editionen, 1× Autogramm garantiert", ico:"✍️", cost:90000, cnt:4, lo:76, g:[86], ge:["a"], dec:.94, ew:{g:52, n:32, a:11, e:3.5, r:1.2, i:.3}, fav:.15, tier:4, c1:"#141414", c2:"#ffd25e"},
  legend:{n:"Patch-Pack", d:"3 Stars, Auto und Trikot-Patch garantiert", ico:"🧵", cost:250000, cnt:3, lo:78, g:[88, 90], ge:["a", "e"], dec:.95, ew:{g:40, n:34, a:16, e:7, r:2.4, i:.6}, fav:.15, tier:4, c1:"#5a0a1e", c2:"#ff5a7a"},
  icon:{n:"Auto-Patch-Pack", d:"1 Auto-Patch (/10) oder sogar ein 1/1", ico:"🔱", cost:500000, cnt:1, lo:94, g:[], ge:["r"], dec:.97, ew:{r:85, i:15}, fav:.15, tier:5, c1:"#2a0d4d", c2:"#ff9ad5"},
  mythos:{n:"1/1-Pack", d:"3 Einzelstücke 1/1, eins davon 1 Million wert", ico:"🐉", cost:1000000, cnt:3, lo:86, g:[102], ge:["i", "i", "i"], dec:.97, ew:{i:1}, fav:.15, tier:6, c1:"#3d0000", c2:"#ffcc33"},
  xmas:{n:"Weihnachts-Pack", d:"5 Spieler, 1× Weihnachts-Edition /24", ico:"🎄", cost:0, cnt:5, lo:60, g:[74], ge:["x"], dec:.93, ew:{b:58, g:26, x:10, n:4, a:1.4, e:.4, r:.1, i:.03}, fav:.25, tier:3, c1:"#0e5130", c2:"#c8202b"}
};
// Wert-Grenzen: ab 10.000, 50.000, 100.000 und 1 Million werden Packs und Karten immer spektakulärer
const VT = [10000, 50000, 100000, 1000000];
const vtier = v => VT.filter(x => v >= x).length;   // 0 … 4
const VT_NAME = ["unter 10.000", "ab 10.000", "ab 50.000", "ab 100.000", "ab 1 Million"];
const POS_SETS = {off:["QB", "RB", "WR", "TE", "OL", "K"], def:["DL", "LB", "CB", "S"]};
// Wert eines Spielers: je höher das Rating, desto teurer. Stützpunkte, dazwischen gleichmäßig (logarithmisch)
const VAL_PTS = [[45, 20], [55, 60], [60, 120], [65, 280], [70, 600], [75, 1500], [80, 4000], [85, 10000], [90, 30000], [93, 50000], [96, 100000], [99, 300000], [102, 1000000], [106, 3000000]];
function cardValue(o) {
  if (o <= VAL_PTS[0][0]) return VAL_PTS[0][1];
  let v;
  for (let i = 1; i < VAL_PTS.length; i++) { const [a0, a1] = VAL_PTS[i - 1], [b0, b1] = VAL_PTS[i]; if (o <= b0) { v = a1 * Math.pow(b1 / a1, (o - a0) / (b0 - a0)); break; } }
  if (v == null) v = 3000000 * Math.pow(1.3, o - 106);
  return v < 10000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
}
const SELL_RATE = .08;  // Schnellverkauf: 8 % des Werts
const BUY_RATE = 2;     // Scout-Angebote: doppelter Wert
const FREE_PACK_H = 4;   // alle 4 Std. ein Gratis-Pack (max. 2 gespeichert)

/* Spielzüge und Abwehr-Formationen */
const PLAYS = [
  {k:"ri", n:"Lauf innen", ico:"🐂", d:"Durch die Mitte"},
  {k:"ro", n:"Lauf außen", ico:"💨", d:"Um die Ecke"},
  {k:"ps", n:"Kurzer Pass", ico:"🎯", d:"Sicher, wenig Raum"},
  {k:"pd", n:"Tiefer Pass", ico:"🚀", d:"Riskant, großer Raumgewinn"},
  {k:"pa", n:"Play-Action", ico:"🎭", d:"Lauf antäuschen, dann werfen"}
];
const DEFS = [
  {k:"box", n:"Lauf-Stopp", ico:"🧱", d:"Viele Spieler an der Linie"},
  {k:"blz", n:"Blitz", ico:"⚡", d:"Druck auf den Quarterback"},
  {k:"zon", n:"Zonen-Deckung", ico:"🕸️", d:"Tiefe Räume sichern"},
  {k:"man", n:"Manndeckung", ico:"🔒", d:"Jeder Receiver eng gedeckt"}
];
// Vorteil der Offense (−1 … +1) je Spielzug gegen Abwehr
const MATRIX = [
  [-.8, .3, .4, .2],
  [-.5, -.2, .3, .5],
  [.4, .5, -.2, -.6],
  [.6, -.6, -.7, .3],
  [.8, -.7, 0, -.2]
];
// Typische Spielzug-Verteilung je Situation (Down + Distanz) – Startwissen der KI
const PRIOR = {
  "1k":[.3, .2, .22, .1, .18], "1m":[.24, .18, .24, .14, .2], "1l":[.24, .18, .24, .14, .2],
  "2k":[.3, .2, .2, .1, .2], "2m":[.22, .18, .26, .16, .18], "2l":[.12, .1, .34, .3, .14],
  "3k":[.35, .15, .3, .08, .12], "3m":[.1, .08, .45, .25, .12], "3l":[.05, .05, .35, .45, .1]
};

/* KI-Rivalin */
const NOVA = {n:"NOVA", ico:"🤖", d:"Eine lernende KI, die ein Team aus deiner Division führt. Sie öffnet selbst Packs, baut ihr Team aus und studiert deine Spielzüge."};

/* Quiz für den Kalender */
const QUIZ = [
  ["Wie viele Punkte gibt ein Touchdown (ohne Extrapunkt)?", ["3", "6", "7"], 1],
  ["Wie viele Spieler hat ein Team gleichzeitig auf dem Feld?", ["9", "11", "12"], 1],
  ["Wie viele Punkte bringt ein Field Goal?", ["2", "3", "4"], 1],
  ["Wie heißt das Finale der NFL?", ["Pro Bowl", "Super Bowl", "Grey Cup"], 1],
  ["Wie viele Versuche (Downs) hat die Offense für 10 Yards?", ["3", "4", "5"], 1],
  ["Wie viele Punkte gibt ein Safety?", ["1", "2", "3"], 1],
  ["Wie viele Teams spielen in der NFL?", ["30", "32", "34"], 1],
  ["Wie lange dauert ein Viertel in der NFL?", ["10 Minuten", "12 Minuten", "15 Minuten"], 2],
  ["Welche Trophäe bekommt der Super-Bowl-Sieger?", ["Stanley Cup", "Vince Lombardi Trophy", "Heisman Trophy"], 1],
  ["Wie viele Punkte bringt eine Two-Point-Conversion?", ["1", "2", "3"], 1],
  ["Wie lang ist das Spielfeld zwischen den Endzonen?", ["80 Yards", "100 Yards", "120 Yards"], 1],
  ["In welcher Stadt spielen die Chiefs?", ["Kansas City", "St. Louis", "Denver"], 0],
  ["Wie heißt das Stadion der Chiefs?", ["Lambeau Field", "Arrowhead Stadium", "Soldier Field"], 1],
  ["In welcher Division spielen die Chiefs?", ["AFC West", "AFC North", "NFC West"], 0],
  ["Was ist eine Interception?", ["Ein abgefangener Pass", "Ein Foul", "Ein Lauf-Spielzug"], 0],
  ["Wie viele Rentiere ziehen klassisch den Schlitten (ohne Rudolph)?", ["6", "8", "12"], 1]
];

/* Adventskalender: 24 verschiedene Überraschungen */
const DOORS = [
  null,
  {ico:"🎁", n:"Start-Geschenk", d:"15.000 Taler und ein Pro-Pack"},
  {ico:"🎅", n:"Weihnachts-Trikots", d:"Dein Team spielt in Weihnachts-Trikots", cos:"jersey"},
  {ico:"🥅", n:"Field-Goal-Challenge", d:"5 Kicks, jeder Treffer zahlt sich aus", game:"fg"},
  {ico:"🏆", n:"Gold-Pack", d:"5 Spieler, 1× Numbered garantiert"},
  {ico:"🏋️", n:"Trainingslager", d:"Eine zufällige Karte deiner Aufstellung steigt eine Stufe"},
  {ico:"🥾", n:"Nikolaus", d:"Ein Team-Pack deines Lieblingsteams"},
  {ico:"❓", n:"Football-Quiz", d:"3 Fragen, jede richtige Antwort zahlt", game:"quiz"},
  {ico:"❄️", n:"Schnee-Stadion", d:"Ab jetzt schneit es bei deinen Spielen", cos:"snow"},
  {ico:"🔎", n:"Scout-Wahl", d:"5 verdeckte Karten – du wählst eine", game:"scout"},
  {ico:"💰", n:"Doppelte Taler", d:"24 Std. doppelte Taler für Siege"},
  {ico:"🎯", n:"Zielwurf", d:"Wirf den freien Receivern den Ball zu", game:"throw"},
  {ico:"🎄", n:"Weihnachts-Pack", d:"Mit Weihnachts-Editionen"},
  {ico:"📣", n:"Fan-Choreo", d:"Die Fans feiern jeden Touchdown mit Choreo", cos:"choreo"},
  {ico:"🎡", n:"Glücksrad", d:"Dreh am Rad!", game:"wheel"},
  {ico:"🌟", n:"Weihnachts-Star", d:"Ein Star deines Teams in Weihnachts-Edition"},
  {ico:"🕵️", n:"KI-Spionage", d:"NOVA vergisst die Hälfte deiner Gewohnheiten"},
  {ico:"🥅", n:"Field-Goal-Challenge II", d:"Jetzt von weiter weg", game:"fg"},
  {ico:"🛷", n:"Taler-Schlitten", d:"60.000 Taler"},
  {ico:"🎯", n:"Zielwurf II", d:"Schneller und schwieriger", game:"throw"},
  {ico:"🎆", n:"Feuerwerk", d:"Feuerwerk bei jedem Sieg", cos:"fire"},
  {ico:"📝", n:"Wunschzettel", d:"Such dir eins von drei Geschenken aus", game:"wish"},
  {ico:"🦌", n:"Rentier-Lieferung", d:"Drei Weihnachts-Packs"},
  {ico:"❓", n:"Football-Quiz II", d:"Noch mal 3 Fragen", game:"quiz"},
  {ico:"👑", n:"Heiligabend", d:"Ein 1/1 deines größten Stars und 100.000 Taler"}
];
const WHEEL = [
  {n:"6.000 Taler", m:6000, c:"#c8202b"}, {n:"Gold-Pack", pack:"gold", c:"#d4a63a"}, {n:"15.000 Taler", m:15000, c:"#1d7a3a"},
  {n:"Pro-Pack", pack:"pro", c:"#24427f"}, {n:"30.000 Taler", m:30000, c:"#c8202b"}, {n:"Prime-Pack", pack:"prime", c:"#5b2aa0"},
  {n:"Auto-Karte", card:"a", c:"#7a4a26"}, {n:"Team-Pack", pack:"team", c:"#1d7a3a"}
];
