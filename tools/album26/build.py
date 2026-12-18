import json, re, math, collections
def norm(n):
    n = re.sub(r'\b(Jr|Sr|II|III|IV|V)\.?(?=$|\s*/)', '', n.strip()).replace('.', '').replace("'", "").strip().lower()
    return re.sub(r'\s+', ' ', n)
TEAMS = ["Buffalo Bills","Miami Dolphins","New England Patriots","New York Jets","Baltimore Ravens","Cincinnati Bengals","Cleveland Browns","Pittsburgh Steelers","Houston Texans","Indianapolis Colts","Jacksonville Jaguars","Tennessee Titans","Denver Broncos","Kansas City Chiefs","Las Vegas Raiders","Los Angeles Chargers","Dallas Cowboys","New York Giants","Philadelphia Eagles","Washington Commanders","Chicago Bears","Detroit Lions","Green Bay Packers","Minnesota Vikings","Atlanta Falcons","Carolina Panthers","New Orleans Saints","Tampa Bay Buccaneers","Arizona Cardinals","Los Angeles Rams","San Francisco 49ers","Seattle Seahawks"]
OLD = {'Washington Redskins':'Washington Commanders','Washington Football Team':'Washington Commanders','Los Angeles Raiders':'Las Vegas Raiders','Oakland Raiders':'Las Vegas Raiders','St. Louis Rams':'Los Angeles Rams','San Diego Chargers':'Los Angeles Chargers','Houston Oilers':'Tennessee Titans','Tennessee Oilers':'Tennessee Titans','Baltimore Colts':'Indianapolis Colts','St. Louis Cardinals':'Arizona Cardinals','Phoenix Cardinals':'Arizona Cardinals','Boston Patriots':'New England Patriots'}
def tidx(t):
    t = t.split('/')[0].strip(); t = OLD.get(t, t)
    return TEAMS.index(t) if t in TEAMS else -1
FMT = {'Hobby':'hob','Jumbo':'jum','Mega':'meg','Blaster':'blb','Hanger':'han','Fat Pack':'fat','Breaker':'brk','Silver Pack':'slv'}
ALLOW = {'f':['hob','jum','meg','blb','han','fat','slv'], 'c':['hob','jum','brk','meg','blb','han'], 'h':['meg']}
FILL = {'f':{'*':['Base'], 'slv':['1991 Topps Chrome (Silver Pack)','1991 Topps Rookies Chrome (Silver Pack)']}, 'c':{'*':['Base']}, 'h':{'*':['Base']}}
# feste Raten fuer Abschnitte ohne veroeffentlichte Quote (Cardsmiths: Chrome-Variante 3 in 4 Boxen, Rookies 1 in 4)
FIXED = {('h','Base Chrome'):{'meg':13.33}, ('h','Base Chrome Rookies'):{'meg':40}}
REN = [(r'\bTopps Chrome\b','Chrom'),(r'2025 All Topps Team','2025 All-Star Team'),(r'All Topps Team','All-Star Team'),(r'\bTopps Profiles\b','Profiles'),(r'\bTopps Autograph','Autograph'),(r'\b1991 Topps\b','1991 Retro'),(r'\b1957 Rookie','1957 Retro Rookie'),
       (r'Flagship First','Serie First'),(r'\bTecmo\b','Retro-Bowl'),(r'Madden 99 Club','99er Club'),(r'SuperFractor','Superfraktor'),(r'FoilFractor','Folienfraktor'),(r'X-Fractor','X-Fraktor'),(r'LogoFractor','Logofraktor'),(r'Refractor','Refraktor'),(r'\bTopps\b','Serie')]
def ren(n):
    for a, b in REN: n = re.sub(a, b, n)
    return n.strip()
def grp(g, name):
    if 'Variation' in g: return 'var'
    if 'Auto Relic' in g or 'Autograph Relic' in g: return 'ar'
    if 'Autograph' in g: return 'auto'
    if 'Relic' in g: return 'rel'
    if 'Insert' in g: return 'ins'
    if 'Redemption' in g: return None
    return 'base'
HYPE = {'fernando mendoza':100,'patrick mahomes':100,'tom brady':100,'josh allen':95,'drake maye':95,'jayden daniels':90,'jeremiyah love':90,'caleb williams':85,'jaxon smith-njigba':85,'joe burrow':85,'lamar jackson':85,'joe montana':85,'jerry rice':80,'barry sanders':80,'peyton manning':80,'john elway':75,'dan marino':75,'carnell tate':80,'ashton jeanty':80,'brock bowers':80,'malik nabers':80,'puka nacua':80,'jamarr chase':85,'justin jefferson':85,'bo nix':75,'cam ward':70,'travis hunter':75,'bijan robinson':75,'jahmyr gibbs':75,'ceedee lamb':75,'travis kelce':80,'saquon barkley':75,'cj stroud':65,'justin herbert':70,'jalen hurts':70,'christian mccaffrey':70,'ty simpson':70,'makai lemon':70,'jordyn tyson':70,'garrett nussmeier':65,'arvell reese':60,'caleb downs':60,'jaxson dart':70,'shedeur sanders':65,'tetairoa mcmillan':65,'emeka egbuka':60,'omarion hampton':60,'tyler warren':60,'colston loveland':60,'matthew stafford':70,'micah parsons':65,'tj watt':60,'aaron rodgers':65}
P = {'f':json.load(open('gen/flag.json')), 'c':json.load(open('gen/chrome.json')), 'h':json.load(open('gen/hol.json'))}
cnt = collections.Counter()
for k, secs in P.items():
    for s in secs:
        if grp(s['group'], s['name']) in ('base', 'var'): continue
        for c in s['cards']:
            for nm in c[1].split('/'): cnt[norm(nm)] += 1
def ppop(n):
    a = cnt[n]; p = min(1, a / 42) ** 1.3 * 80
    return max(p, HYPE.get(n, 0))
PL, PIDX = [], {}
def pid(name):
    k = norm(name)
    if k not in PIDX:
        parts = [norm(x) for x in name.split('/')]
        PIDX[k] = len(PL); PL.append([name.strip(), round(max(ppop(x) for x in parts))])
    return PIDX[k]
def rates(o, prod):
    out = {}
    for f, r in o.items():
        f2 = FMT.get(f)
        if f2 in ALLOW[prod] and r > 0: out[f2] = round(1 / r, 2) if r < 1 else round(1 / r, 4)
    return out
def den(o):  # hobby-aequivalente Seltenheit eines Abschnitts / Parallels
    for f, m in (('hob',1),('meg',1),('slv',20),('jum',3),('blb',1),('han',.4),('brk',.05),('fat',.6)):
        if f in o: return o[f] * m
    return None
RUNPM = [(1,400),(3,200),(5,130),(8,90),(10,80),(25,40),(30,35),(50,25),(75,18),(99,14),(150,10),(199,8),(250,6),(399,5),(499,4),(1000,3.5),(2026,3)]
def runpm(r):
    for i in range(len(RUNPM) - 1):
        a, b = RUNPM[i], RUNPM[i + 1]
        if a[0] <= r <= b[0]:
            t = (math.log(r) - math.log(a[0])) / (math.log(b[0]) - math.log(a[0])) if b[0] > a[0] else 0
            return math.exp(math.log(a[1]) + t * (math.log(b[1]) - math.log(a[1])))
    return 3
OUT = {}
for prod, secs in P.items():
    byname = {s['name']: s for s in secs}
    out = []
    for s in secs:
        g = grp(s['group'], s['name'])
        if not g: continue
        fill = [f for f, L in FILL[prod].items() if s['name'] in L]
        o = FIXED.get((prod, s['name'])) or rates(s['odds'], prod)
        pars = []
        for p in s['pars']:
            po = rates(p['odds'], prod)
            if po: pars.append([ren(p['n']), p['run'], po])
        if not o and not pars and not fill: continue
        cards = s['cards']
        if not cards and 'Golden Mirror' in s['name']: cards = byname['Base']['cards']
        if not cards: continue
        rc_all = 'Rookie' in s['name'] or 'Class of' in s['name'] or 'First Sig' in s['name']
        cl = []
        for c in cards:
            rc = 1 if (c[3] or (prod in 'fh' and g == 'base' and s['name'] == 'Base' and c[0].isdigit() and int(c[0]) > (300 if prod == 'f' else 999)) or rc_all) else 0
            cl.append([c[0], pid(c[1]), tidx(c[2]) if c[2] else -1, rc])
        n = len(cl); d = den(o) if o else None
        isch = prod == 'c' or 'Chrome' in s['name']
        # Grundwert (Dollar) der Basisversion: [normal, Faktor fuer Stars]
        if g == 'base':
            if prod == 'f': v = [.04, 30, .08, 60]
            elif prod == 'c': v = [.30, 17, .75, 33]
            else: v = [.25, 12, .5, 30] if 'Chrome' in s['name'] else [.04, 30, .06, 40]
        else:
            sc = (d or (den(pars[0][2]) if pars else 1000)) * n
            dd = d or (min(den(p[2]) or 1e9 for p in pars) if pars else 1000)
            if fill: dd = 10
            if g in ('var', 'ins'): c0 = max(.25, .2 * (dd / 10) ** .7 * (n / 25) ** .25) * (1.5 if isch else .5 if prod == 'h' else 1); v = [round(c0, 2), 15 if g == 'var' else 14]
            elif g == 'auto': v = [round(6 * (sc / 20000) ** .3, 2), 20]
            elif g == 'ar': v = [round(12 * (sc / 50000) ** .3, 2), 18]
            else: v = [round(2 * (sc / 20000) ** .3, 2), 8]
            v = v + v
        hit = g in ('auto', 'ar', 'rel')
        sd = d if d else (1 / 8 if g == 'base' else 10)
        P2 = []
        for nm, run, po in pars:
            if run:
                pm = runpm(run) / (runpm(s['run']) if s['run'] and s['run'] > run else 1)
                if hit: pm = pm ** .55
                elif g in ('ins', 'var'): pm = pm ** max(.6, min(.85, .85 - .15 * math.log10(max(1, v[0]))))
            else:
                pd = den(po) or 10
                pm = min(5, max(1.3, 1 + .45 * math.log2(max(1, pd / sd))))
                if hit: pm = min(pm, 2)
            P2.append([nm, run, po, round(pm, 2)])
        out.append({'n': ren(s['name']), 'k': s['name'], 'g': g, 'run': s['run'], 'o': o, 'fill': fill, 'v': v, 'par': P2, 'cards': cl})
    OUT[prod] = out
for prod, out in OUT.items():
    print(prod, len(out), 'sections', sum(len(s['cards']) for s in out), 'cards', sum(len(s['par']) for s in out), 'parallels')
json.dump({'PL': PL, 'TEAMS': TEAMS, 'S': OUT}, open('gen/all.json', 'w'))
print(len(PL), 'players')

def enc(o): return {k: (int(v) if v >= 10 else v) for k, v in o.items()}
js = ['/* Touchdown-Album – echte Checklisten 2026 (erzeugt aus den veröffentlichten Checklisten und Quoten; nicht von Hand bearbeiten) */', '"use strict";']
js.append('const PL = ' + json.dumps(PL, ensure_ascii=False, separators=(',', ':')) + ';')
js.append('const NFL_TEAMS = ' + json.dumps(TEAMS, separators=(',', ':')) + ';')
SD = {}
for prod, out in OUT.items():
    SD[prod] = [{'n': s['n'], 'g': s['g'], 'run': s['run'], 'o': enc(s['o']), 'fill': s['fill'], 'v': s['v'], 'par': [[a, b, enc(c), d] for a, b, c, d in s['par']], 'c': ';'.join(','.join(str(x) for x in c) for c in s['cards'])} for s in out]
js.append('const SETS_RAW = ' + json.dumps(SD, ensure_ascii=False, separators=(',', ':')) + ';')
open('gen/sets26.js', 'w').write('\n'.join(js) + '\n')
import os; print('sets26.js', os.path.getsize('gen/sets26.js'))
