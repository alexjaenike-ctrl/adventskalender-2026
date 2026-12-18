import sys, re, json
TEAMS = ["Arizona Cardinals","Atlanta Falcons","Baltimore Ravens","Buffalo Bills","Carolina Panthers","Chicago Bears","Cincinnati Bengals","Cleveland Browns","Dallas Cowboys","Denver Broncos","Detroit Lions","Green Bay Packers","Houston Texans","Indianapolis Colts","Jacksonville Jaguars","Kansas City Chiefs","Las Vegas Raiders","Los Angeles Chargers","Los Angeles Rams","Miami Dolphins","Minnesota Vikings","New England Patriots","New Orleans Saints","New York Giants","New York Jets","Philadelphia Eagles","Pittsburgh Steelers","San Francisco 49ers","Seattle Seahawks","Tampa Bay Buccaneers","Tennessee Titans","Washington Commanders"]
OLD = ['Washington Redskins','Los Angeles Raiders','Oakland Raiders','St. Louis Rams','San Diego Chargers','Houston Oilers','Tennessee Oilers','Baltimore Colts','St. Louis Cardinals','Phoenix Cardinals','Washington Football Team','Boston Patriots','Los Angeles Rams']
def odds(s, default=None):
    out = {}
    for part in s.split(';'):
        part = part.strip().rstrip('.')
        m = re.match(r'([\d,]+):([\d,]+)\s*(.*)$', part)
        if m:
            a, b, f = int(m.group(1).replace(',', '')), int(m.group(2).replace(',', '')), m.group(3).strip()
            r = a / b
        else:
            m = re.match(r'(\d+) per pack\s*(.*)$', part)
            if not m: continue
            r, f = int(m.group(1)), m.group(2).strip()
        f = f.replace(' packs', '').replace('packs', '').strip() or default
        if f: out[f] = r
    return out
def main(path, start, end, default):
    L0 = open(path).read().split('\n')[start - 1:end]; L = []
    for x in L0:
        x = x.replace('1/1(', '1/1 (')
        if L and L[-1].rstrip().endswith(';'): L[-1] = L[-1].rstrip() + ' ' + x.strip()
        else: L.append(x)
    secs, cur, group, bad = [], None, '', []
    for raw in L:
        l = re.sub(r'\s*\((?:eBay|SP|SSP|Short Print)\)$', '', raw.strip())
        if not l: continue
        if re.match(r'^2026 Topps .* Checklist$', l):
            group = l; continue
        if l.endswith(' Checklist') and len(l) < 80 and 'Team Set' not in l:
            cur = {'name': l[:-10], 'group': group, 'count': 0, 'run': 0, 'odds': {}, 'pars': [], 'cards': []}
            secs.append(cur); continue
        if not cur: continue
        m = re.match(r'^(\d+) cards\.', l)
        if m: cur['count'] = int(m.group(1)); continue
        m = re.match(r'^/([\d,]+)\.$', l)
        if m: cur['run'] = int(m.group(1).replace(',', '')); continue
        m = re.match(r'^(.*?)\s*[Oo]dds\s*-\s*(.*)$', l)
        if m and len(m.group(1)) < 60:
            o = odds(m.group(2), default)
            if not cur['odds']: cur['odds'] = o
            elif m.group(1).startswith(('Variations', 'Combo', 'Rookie')):
                for f in o: cur['odds'][f] = cur['odds'].get(f, 0) + o[f]
            continue
        if l == '/99 or less.': cur['run'] = 99; continue
        if l == '1/1.': cur['run'] = 1; continue
        m = re.match(r'^(.+?) \(((?:[\d,]+:[\d,]+|\d+ per pack)[^)]*)\)$', l)
        if m and ' - ' not in m.group(1):
            n = m.group(1); run = 0
            mm = re.search(r' /([\d,]+)$', n)
            if mm: run = int(mm.group(1).replace(',', '')); n = n[:mm.start()]
            elif n.endswith(' 1/1'): run = 1; n = n[:-4]
            cur['pars'].append({'n': n, 'run': run, 'odds': odds(m.group(2), default)}); continue
        m = re.match(r'^(\S+) (.+) - (.+?)$', l)
        if m:
            name, team = m.group(2), m.group(3); rc = 0
            if team.endswith(' RC'): team = team[:-3]; rc = 1
            if all(any(t.strip() == T for T in TEAMS + OLD) for t in team.split('/')):
                cur['cards'].append([m.group(1), name, team, rc]); continue
        m = re.match(r'^(\d+) (.+)$', l)
        if m and cur['name'] == 'Base' and not cur['cards'] or (m and cur['cards'] and cur['cards'][-1][0].isdigit()):
            cur['cards'].append([m.group(1), m.group(2), '', 0]); continue
        if l.endswith(':') or l.startswith('Buy') or 'eBay' in l or l.startswith('The code'): continue
        bad.append((cur['name'], l[:120]))
    return secs, bad
if __name__ == '__main__':
    secs, bad = main(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4] if len(sys.argv) > 4 else None)
    json.dump(secs, open(sys.argv[5] if len(sys.argv) > 5 else '/dev/stdout', 'w'))
    for s in secs:
        print(f"{s['name'][:40]:40} cnt={s['count']:4} got={len(s['cards']):4} run={s['run']} odds={s['odds']} pars={len(s['pars'])}", file=sys.stderr)
    print("UNPARSED", len(bad), file=sys.stderr)
    for b in bad[:60]: print("  ", b, file=sys.stderr)
