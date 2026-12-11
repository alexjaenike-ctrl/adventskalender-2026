/* Kartenkönig – Spieldaten. Alle Preise, Werte und Ladennamen sind erfunden (Spielgeld). */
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
const TEAMS = TEAMS_RAW.map(r => ({k:r[0], n:r[1], c1:r[3], c2:r[4],
  pl:r[5].split(";").map(s => { const a = s.split("|"); return {n:a[0], p:a[1], t:+a[2]}; })}));
const TEAM = {}; TEAMS.forEach(t => { TEAM[t.k] = t; });
const PLAYERS = []; TEAMS.forEach(t => t.pl.forEach(p => PLAYERS.push({t:t.k, n:p.n, p:p.p, ti:p.t})));

/* ---------- Karten ---------- */
const TIER_BASE = [0, 0.03, 0.09, 0.26, 0.95, 3.4];          // Wert einer Basiskarte je Spielerstufe (★1–★5)
const RAR = {
  b:{n:"Basis", m:1, col:"#9aa6bb", o:0},
  f:{n:"Foil", m:3, col:"#9fe6ff", o:1},
  x:{n:"Weihnachts-Foil", m:6, col:"#ff5a6a", o:2},
  p:{n:"Parallel /99", m:15, of:99, col:"#4da3ff", o:3},
  r:{n:"Trikot-Relic", m:30, col:"#ffffff", o:4},
  ad:{n:"Advent-Edition", m:25, col:"#3fd47a", o:4},
  g:{n:"Gold /25", m:40, of:25, col:"#f2c14e", o:5},
  a:{n:"Autogramm", m:60, col:"#ffd75e", o:6},
  pa:{n:"Patch-Autogramm /10", m:200, of:10, col:"#ff7ac8", o:7},
  o:{n:"Superfractor 1/1", m:800, of:1, col:"rb", o:8}
};
const HIT = k => RAR[k].o >= 3;
const TIER_W = [0, 46, 28, 15, 8, 3];
// Packs: Karten je Pack, Gewichte für normale Plätze (w) und den letzten Platz (hit), Stern-Faktor (bessere Spieler)
const PACKDEF = {
  rookie:{cnt:5, w:{b:92, f:7, p:1}, hit:{f:82, p:14, g:2.5, r:1.5}, star:0},
  xmas:{cnt:5, w:{b:84, f:10, x:6}, hit:{x:78, p:13, g:4, r:2.5, a:2.5}, star:.25},
  pro:{cnt:6, w:{b:86, f:11, p:3}, hit:{f:46, p:30, g:10, r:8, a:6}, star:.45},
  elite:{cnt:6, w:{b:74, f:20, p:5, g:1}, hit:{p:44, g:26, r:14, a:13, pa:2.4, o:.6}, star:.7},
  legend:{cnt:7, w:{b:60, f:26, p:10, g:4}, hit:{g:40, a:34, r:14, pa:10, o:2}, star:1.1}
};

/* ---------- Ware ---------- */
// ek = Einkaufspreis je Stück, m = Marktpreis (Richtwert für den Verkauf), carton = Stück je Karton, lvl = ab Ladenlevel
const PRODUCTS = [
  {k:"sleeve", n:"Kartenhüllen", s:"Hüllen", kind:"acc", ico:"🛡️", ek:1.1, m:2.4, carton:20, lvl:1, c1:"#2c6fd8", c2:"#9fd3ff"},
  {k:"rookie", n:"Rookie-Pack", s:"Rookie", kind:"pack", ico:"🏈", ek:1.7, m:3.2, carton:24, lvl:1, pk:"rookie", c1:"#2f8a35", c2:"#b9f0a8"},
  {k:"xmas", n:"Weihnachts-Pack", s:"X-Mas", kind:"pack", ico:"🎄", ek:3.3, m:5.9, carton:18, lvl:2, pk:"xmas", c1:"#c8202b", c2:"#ffd0d0"},
  {k:"top", n:"Toploader-Set", s:"Toploader", kind:"acc", ico:"🪟", ek:2.1, m:4.5, carton:20, lvl:3, c1:"#5c6f8a", c2:"#e8f2ff"},
  {k:"pro", n:"Pro-Pack", s:"Pro", kind:"pack", ico:"⭐", ek:5.6, m:9.9, carton:16, lvl:4, pk:"pro", c1:"#24427f", c2:"#8fdcff"},
  {k:"binder", n:"Sammelordner", s:"Ordner", kind:"acc", ico:"📒", ek:6.5, m:14.9, carton:8, lvl:5, c1:"#7a4a1f", c2:"#ffcf8a"},
  {k:"gift", n:"Geschenkset", s:"Geschenk", kind:"acc", ico:"🎁", ek:15, m:29, carton:8, lvl:6, c1:"#a8781f", c2:"#fff2b0"},
  {k:"elite", n:"Elite-Pack", s:"Elite", kind:"pack", ico:"💎", ek:13.5, m:23, carton:12, lvl:7, pk:"elite", c1:"#5b2aa0", c2:"#e6c8ff"},
  {k:"hobby", n:"Hobby-Box", s:"Hobby", kind:"box", ico:"📦", ek:92, m:149, carton:4, lvl:9, box:{pk:"pro", n:12, bonus:["a"]}, c1:"#3a2e08", c2:"#ffd75e"},
  {k:"legend", n:"Legenden-Pack", s:"Legende", kind:"pack", ico:"🔥", ek:40, m:65, carton:8, lvl:12, pk:"legend", c1:"#7a0d08", c2:"#ff9a6a"},
  {k:"sbbox", n:"Super-Bowl-Box", s:"SB-Box", kind:"box", ico:"🏆", ek:360, m:590, carton:2, lvl:16, box:{pk:"legend", n:6, bonus:["pa", "a"]}, c1:"#111", c2:"#ffe39a"}
];
const PROD = {}; PRODUCTS.forEach(p => { PROD[p.k] = p; });

/* ---------- Kunden ---------- */
const CUST = {
  kid:{n:"Schulkind", ico:["🧒", "👦", "👧"], want:["rookie", "xmas", "sleeve"], bud:[4, 12], tol:[1, 1.22], qty:[1, 2], st:1},
  fan:{n:"Football-Fan", ico:["🧑", "👩", "👨", "🧔", "👱‍♀️", "👱"], want:["rookie", "xmas", "pro", "sleeve", "top"], bud:[8, 45], tol:[.95, 1.25], qty:[1, 3], st:1},
  gamer:{n:"Turnierspieler", ico:["🧑‍💻", "🦸", "🧑‍🎤"], want:["sleeve", "top", "pro", "elite", "binder"], bud:[10, 70], tol:[1, 1.2], qty:[1, 3], st:2},
  gifter:{n:"Geschenkekäufer", ico:["🧑‍🎄", "👵", "👴", "🤶"], want:["gift", "binder", "xmas", "rookie", "pro"], bud:[20, 95], tol:[1.08, 1.5], qty:[1, 2], st:1},
  coll:{n:"Sammler", ico:["🧐", "🤓", "👩‍🦰", "👨‍🦳", "🕵️"], want:["pro", "elite", "legend", "top", "binder"], bud:[30, 260], tol:[1, 1.35], qty:[1, 3], st:2, vit:true},
  inv:{n:"Investor", ico:["🤵", "🕴️", "👩‍💼"], want:["hobby", "sbbox", "legend", "elite"], bud:[160, 1600], tol:[.9, 1.12], qty:[1, 2], st:3, vit:true},
  vip:{n:"Promi", ico:["🤴", "👸"], want:["sbbox", "hobby", "legend"], bud:[2000, 20000], tol:[1.1, 1.6], qty:[1, 3], st:5, vit:true}
};
const THIEF_ICO = "🥷";

/* ---------- Laden-Stufen ---------- */
const STAGES = [
  null,
  {n:"Garagen-Stand", d:"Opa Ottos Klapptisch in der Garage", lvl:1, cost:0, shelves:3, vit:2, tables:0, staff:1, spawn:1, wage:1, bg:"garage"},
  {n:"Kiosk an der Ecke", d:"Ein kleiner Kiosk mit Schaufenster", lvl:3, cost:500, shelves:4, vit:4, tables:0, staff:2, spawn:1.5, wage:1.2, bg:"kiosk"},
  {n:"Kartenladen", d:"Dein erster richtiger Laden mit Spieltisch", lvl:6, cost:6000, shelves:6, vit:8, tables:2, staff:3, spawn:2.2, wage:1.8, bg:"shop"},
  {n:"Fachgeschäft", d:"Zwei Kassen, Sammler-Ecke, viel Laufkundschaft", lvl:10, cost:35000, shelves:8, vit:12, tables:4, staff:4, spawn:3.1, wage:2.8, bg:"store"},
  {n:"Sammler-Paradies", d:"Zwei Etagen voller Karten", lvl:15, cost:220000, shelves:10, vit:16, tables:6, staff:5, spawn:4.2, wage:4.5, bg:"paradise"},
  {n:"Mall-Flagship", d:"Der Laden im großen Einkaufszentrum", lvl:20, cost:1200000, shelves:12, vit:20, tables:8, staff:6, spawn:5.6, wage:7, bg:"mall"},
  {n:"Kartenpalast", d:"Ganz oben: der berühmteste Kartenladen des Landes", lvl:26, cost:6000000, shelves:14, vit:24, tables:10, staff:6, spawn:7.2, wage:10, bg:"palace"}
];

/* ---------- Personal (Lohn in € je Minute, mal Stufen-Faktor) ---------- */
const STAFF = [
  {k:"cash", n:"Kim", job:"Kassiererin", ico:"👩‍💼", d:"kassiert automatisch (alle 3 Sek.)", lvl:2, wage:.5, hire:60},
  {k:"clean", n:"Rita", job:"Reinigung", ico:"🧹", d:"räumt Müll weg", lvl:3, wage:.35, hire:80},
  {k:"fill", n:"Ole", job:"Regal-Auffüller", ico:"🧑‍🔧", d:"packt Lieferungen aus und füllt Regale nach", lvl:4, wage:.6, hire:150},
  {k:"sec", n:"Bruno", job:"Ladendetektiv", ico:"💂", d:"schnappt Diebe automatisch", lvl:5, wage:.7, hire:250},
  {k:"buy", n:"Elif", job:"Einkäuferin", ico:"👩‍💻", d:"bestellt nach, wenn das Lager knapp wird", lvl:8, wage:1, hire:600},
  {k:"pro", n:"Pia", job:"Karten-Expertin", ico:"🧑‍🏫", d:"füllt die Vitrine mit deinen Doppelten zum guten Preis", lvl:11, wage:1.4, hire:1500}
];

/* ---------- Ausbau (Stufen 0..max) ---------- */
const UPG = [
  {k:"cap", n:"Größere Regale", ico:"🗄️", d:"Mehr Ware pro Regal", max:6, cost:l => 120 * Math.pow(2.2, l), lvl:1, eff:l => `${shelfCap(l)} Stück je Regal`},
  {k:"store", n:"Lager-Ausbau", ico:"🏚️", d:"Mehr Platz im Lager", max:8, cost:l => 150 * Math.pow(2, l), lvl:1, eff:l => `${lagerCap(l)} Stück im Lager`},
  {k:"scan", n:"Scanner-Kasse", ico:"🧾", d:"Ein Tipp kassiert mehrere Kunden, Kim ist schneller", max:3, cost:l => 300 * Math.pow(3, l), lvl:2, eff:l => `${1 + l} Kunden je Tipp`},
  {k:"sign", n:"Leuchtreklame", ico:"💡", d:"Mehr Laufkundschaft", max:6, cost:l => 250 * Math.pow(2.3, l), lvl:2, eff:l => `+${l * 15} % Kunden`},
  {k:"express", n:"Express-Lieferung", ico:"🚚", d:"Lieferungen kommen schneller", max:4, cost:l => 200 * Math.pow(2.5, l), lvl:3, eff:l => `${delivSec(l)} Sek. Lieferzeit`},
  {k:"comfort", n:"Sitzecke & Musik", ico:"🛋️", d:"Kunden warten länger und geben mehr aus", max:4, cost:l => 400 * Math.pow(2.6, l), lvl:4, eff:l => `+${l * 20} % Geduld, +${l * 4} % Budget`},
  {k:"trust", n:"Vertrauenskasse", ico:"🫙", d:"Auch ohne Personal wird nachts bezahlt", max:3, cost:l => 500 * Math.pow(3, l), lvl:3, eff:l => `${25 + l * 20} % bezahlen ohne Kassiererin`},
  {k:"night", n:"Nachtschicht", ico:"🌙", d:"Der Laden läuft länger ohne dich", max:4, cost:l => 800 * Math.pow(2.5, l), lvl:5, eff:l => `bis ${4 + l * 2} Std. offline`},
  {k:"grade", n:"Grading-Abo", ico:"🔬", d:"Bewertungen gehen schneller", max:3, cost:l => 1000 * Math.pow(3, l), lvl:6, eff:l => `${gradeSec(l)} Sek. je Bewertung`},
  {k:"table", n:"Spieltische", ico:"🎲", d:"Turnierabende: Startgeld und Ansturm", max:10, cost:l => 1500 * Math.pow(1.9, l), lvl:6, eff:l => `${l} Tische`, stageMax:"tables"}
];
const shelfCap = l => [8, 12, 16, 24, 32, 44, 60][l] || 60;
const lagerCap = l => 80 + l * 80 + (l >= 5 ? (l - 4) * 200 : 0);
const delivSec = l => [40, 28, 18, 10, 5][l];
const gradeSec = l => [180, 120, 75, 40][l];

/* ---------- Deko (dauerhaft) ---------- */
const DECO = [
  {k:"lights", n:"Lichterkette", ico:"✨", d:"+5 % Budget", cost:300, lvl:2, eff:{bud:.05}},
  {k:"tree", n:"Weihnachtsbaum", ico:"🎄", d:"+10 % Kunden", cost:900, lvl:3, eff:{spawn:.1}},
  {k:"snowman", n:"Schneemann Frosti", ico:"⛄", d:"+15 % Geduld", cost:1500, lvl:4, eff:{pat:.15}},
  {k:"fire", n:"Kamin", ico:"🔥", d:"+5 % Budget, Bewertung erholt sich schneller", cost:4000, lvl:6, eff:{bud:.05, rate:.5}},
  {k:"bin", n:"Design-Mülleimer", ico:"🗑️", d:"−50 % Müll", cost:2500, lvl:5, eff:{trash:.5}},
  {k:"deer", n:"Rentier-Schlitten", ico:"🦌", d:"+15 % Kunden", cost:25000, lvl:12, eff:{spawn:.15}},
  {k:"tv", n:"Riesen-Fernseher mit Football", ico:"📺", d:"+10 % Budget, mehr Fans", cost:60000, lvl:15, eff:{bud:.1}},
  {k:"star", n:"Goldener Weihnachtsstern", ico:"🌟", d:"+20 % Budget (nur aus dem Kalender)", cost:0, lvl:99, eff:{bud:.2}},
  {k:"crib", n:"Lebkuchen-Haus", ico:"🏠", d:"+10 % Kunden (nur aus dem Kalender)", cost:0, lvl:99, eff:{spawn:.1}}
];

/* ---------- Rivalen (erfunden) ---------- */
const RIVALS = [
  {n:"Grabbelkiste Gerda", w:900, g:.015, ico:"🧺"},
  {n:"Holo-Heinz", w:4000, g:.02, ico:"✨"},
  {n:"Touchdown Tobi", w:15000, g:.025, ico:"🏈"},
  {n:"Pack-Paradies Paula", w:50000, g:.025, ico:"🎁"},
  {n:"Die Kartenkammer", w:160000, g:.03, ico:"🏰"},
  {n:"Nordpol Collectibles", w:450000, g:.03, ico:"❄️"},
  {n:"Glitzer & Glanz", w:1100000, g:.03, ico:"💎"},
  {n:"Mega Mint Market", w:2600000, g:.03, ico:"🏬"},
  {n:"Kartenkönig Karl", w:6000000, g:.035, ico:"👑"}
];

/* ---------- Football- und Weihnachts-Quiz (Kalender) ---------- */
const QUIZ = [
  ["Wie viele Punkte gibt ein Touchdown (ohne Extrapunkt)?", ["3", "6", "7"], 1],
  ["Wie viele Spieler hat ein Team gleichzeitig auf dem Feld?", ["9", "11", "12"], 1],
  ["Wie viele Punkte bringt ein Field Goal?", ["2", "3", "4"], 1],
  ["Wie heißt das Finale der NFL?", ["Pro Bowl", "Super Bowl", "Grey Cup"], 1],
  ["Wie viele Versuche (Downs) hat die Offense für 10 Yards?", ["3", "4", "5"], 1],
  ["Wie viele Punkte gibt ein Safety?", ["1", "2", "3"], 1],
  ["Wie viele Teams spielen in der NFL?", ["30", "32", "34"], 1],
  ["Wie viele Viertel hat ein NFL-Spiel?", ["2", "3", "4"], 2],
  ["Wie lange dauert ein Viertel in der NFL?", ["10 Minuten", "12 Minuten", "15 Minuten"], 2],
  ["Welche Trophäe bekommt der Super-Bowl-Sieger?", ["Stanley Cup", "Vince Lombardi Trophy", "Heisman Trophy"], 1],
  ["Wer wirft in der Regel die Pässe?", ["Quarterback", "Center", "Safety"], 0],
  ["Wie viele Punkte bringt eine Two-Point-Conversion?", ["1", "2", "3"], 1],
  ["Wie lang ist das Spielfeld zwischen den Endzonen?", ["80 Yards", "100 Yards", "120 Yards"], 1],
  ["Wie viele Rentiere ziehen klassisch den Schlitten (ohne Rudolph)?", ["6", "8", "12"], 1]
];

/* ---------- Adventskalender: 24 verschiedene Überraschungen ---------- */
const DOORS = [
  null,
  {ico:"👴", n:"Opa Ottos Startpaket", d:"100 € und ein Karton Rookie-Packs"},
  {ico:"✨", n:"Lichterkette", d:"Deko: +5 % Budget deiner Kunden"},
  {ico:"🧝", n:"Wichtel-Aushilfe", d:"24 Std. kassiert ein Wichtel kostenlos"},
  {ico:"🃏", n:"Mystery-Karte", d:"Eine seltene Karte für deine Sammlung"},
  {ico:"🚌", n:"Kundenansturm", d:"30 Min. doppelt so viele Kunden"},
  {ico:"🥾", n:"Nikolausstiefel", d:"Geld, Pro-Packs und eine Advent-Karte"},
  {ico:"🎁", n:"Minispiel: Geschenke fangen", d:"Fang so viele Geschenke wie möglich", game:"catch"},
  {ico:"📦", n:"Gratis-Karton", d:"Ein Karton deiner besten Packs"},
  {ico:"🎄", n:"Weihnachtsbaum", d:"Deko: +10 % Kunden"},
  {ico:"❓", n:"Football-Quiz", d:"3 Fragen – jede richtige Antwort zahlt sich aus", game:"quiz"},
  {ico:"🟢", n:"Advent-Edition", d:"Eine Advent-Karte eines Stars"},
  {ico:"⛄", n:"Schneemann Frosti", d:"Deko: Kunden warten 15 % länger"},
  {ico:"✍️", n:"Autogrammstunde", d:"20 Min. Sammler-Ansturm und ein Autogramm"},
  {ico:"🎡", n:"Minispiel: Glücksrad", d:"Dreh am Rad!", game:"wheel"},
  {ico:"🏷️", n:"Rabattwoche", d:"24 Std. 25 % Rabatt beim Großhändler"},
  {ico:"🔬", n:"Grading-Gutscheine", d:"3 kostenlose Bewertungen"},
  {ico:"🔥", n:"Kamin", d:"Deko: +5 % Budget, Bewertung erholt sich schneller"},
  {ico:"🦌", n:"Rentier-Express", d:"24 Std. kommen Lieferungen sofort"},
  {ico:"🌟", n:"Seltene Advent-Edition", d:"Eine nummerierte Advent-Karte /24"},
  {ico:"🍪", n:"Plätzchenteller", d:"24 Std. doppelte Geduld und +10 % Budget"},
  {ico:"⛄", n:"Minispiel: Schneeballschlacht", d:"Triff die Schneemänner der Konkurrenz", game:"snow"},
  {ico:"🎟️", n:"Tombola-Los", d:"Ein Los – vielleicht der Hauptgewinn?"},
  {ico:"📝", n:"Wunschzettel", d:"Such dir eins von drei Geschenken aus", game:"wish"},
  {ico:"👑", n:"Heiligabend", d:"Goldener Stern, Super-Bowl-Box und eine 1/1-Karte"}
];
