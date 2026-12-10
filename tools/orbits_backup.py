#!/usr/bin/env python3
"""Turn a MyLaps Orbits backup into the live timing feed Orbits would have sent, for replaying in PitDog.

An Orbits backup (.rbf) is a 7-zip archive of the timer's database: every transponder passing, the competitors (number,
team, car, class, transponder) and a daily log with each run's start/stop and every flag change. This reads it and
writes a session as an RMonitor stream (the "scoreboard feed" Orbits serves on TCP port 50000), one line per message,
each prefixed with the milliseconds since the session started so a replay can pace it:

    1234<TAB>$J,"55","00:01:39.530","00:21:41.112"

Usage:
    python3 -I tools/orbits_backup.py sessions  <backup.rbf | extracted dir>
    python3 -I tools/orbits_backup.py rmonitor  <backup.rbf | extracted dir> <session #> [--track NAME] > out.rmon

Timing data belongs to the organiser and holds other teams' details: keep backups and exports in timing-data/ (git-ignored),
never in the repo. Formats were worked out from an Orbits 4.6 backup (60-byte passing records, competitors in the SQLite
key/value file Objects.data, times as local wall-clock microseconds); other versions may differ.
"""
import collections, datetime, os, re, sqlite3, struct, subprocess, sys, tempfile

FLAGS = {0x00: 'Warmup', 0x01: 'Green', 0x02: 'Yellow', 0x04: 'Red'}   # (code, 0x02) is the chequered flag


def extract(src):
    """An .rbf is a 7-zip archive: unpack it (bsdtar ships with macOS) into a temp dir. A dir is used as it is."""
    if os.path.isdir(src): return src
    d = tempfile.mkdtemp(prefix='orbits-'); subprocess.run(['bsdtar', '-xf', src, '-C', d], check=True); return d


def competitors(root):
    """transponder -> {num, team, car, cls}. Each competitor is an 8-hex id, an index, the transponder, then
    length-prefixed strings: car, number, class, 'D'+id, team."""
    db = sqlite3.connect('file:' + os.path.join(root, 'Data/RestoreBackup/Objects.data') + '?mode=ro', uri=True)
    out = {}
    for _, v in db.execute('select key, value from file'):
        for m in re.finditer(rb'\x08\x00\x00\x00([0-9a-f]{8})', v):
            cid = m.group(1).decode(); p = m.end()
            if p + 12 > len(v): continue
            tx, = struct.unpack_from('<I', v, p + 8); names = []; q = p + 12
            while len(names) < 7 and q < len(v) - 4:
                L, = struct.unpack_from('<I', v, q)
                if 0 < L < 60 and all(32 <= c < 127 for c in v[q + 4:q + 4 + L]): names.append(v[q + 4:q + 4 + L].decode()); q += 4 + L
                else: q += 1
            if 'D' + cid not in names or not (1000 < tx < 20000000): continue
            i = names.index('D' + cid); pre = names[:i]
            team = names[i + 1] if i + 1 < len(names) else ''
            if re.fullmatch(r'D?[0-9a-f]{8}', team): team = ''               # no team name: that's the next record's id
            rec = {'team': team, 'cls': pre[-1] if pre else '',
                   'num': next((x for x in pre if x.isdigit()), ''), 'car': pre[0] if pre and not pre[0].isdigit() else ''}
            out.setdefault(tx, {}).update({k: x for k, x in rec.items() if x})
    return out


def passings(root):
    """[(local datetime, transponder)] for valid passings. Record: event start (local wall clock, microseconds) at +37,
    microseconds since then at +21, decoder at +9, flags at +13 (257 = a normal passing), transponder at +17."""
    b = open(os.path.join(root, 'Data/RestoreBackup/Passings.data'), 'rb').read()
    dec0 = b.find(b'\x36\x07\x02\x00')            # the first decoder id marks the record alignment
    if dec0 < 0: raise SystemExit('no passings found')
    s = dec0 - 9; dec, = struct.unpack_from('<I', b, s + 9); out = []
    while s + 60 <= len(b):
        d, flg, tx = struct.unpack_from('<III', b, s + 9); t, = struct.unpack_from('<Q', b, s + 21); ev, = struct.unpack_from('<Q', b, s + 37)
        if d == dec and flg == 257: out.append((datetime.datetime(1970, 1, 1) + datetime.timedelta(microseconds=ev + t), tx))
        s += 60
    return sorted(out)


def sessions(root):
    """Runs from the daily logs: name, start, stop and flags [(time, flag)]."""
    out = []; cur = None; logs = os.path.join(root, 'Log')
    for fn in sorted(os.listdir(logs)):
        day = datetime.date.fromisoformat(fn[:10])
        for line in open(os.path.join(logs, fn), errors='replace'):
            f = line.rstrip('\n').split('\t')
            if len(f) < 3: continue
            try: h, m, sec = f[0].split(':'); at = datetime.datetime.combine(day, datetime.time(int(h), int(m))) + datetime.timedelta(seconds=float(sec))
            except ValueError: continue
            if f[1] == 'runstatechange' and ' is started' in f[2]:
                cur = {'name': re.search(r"Run '([^']*)'", f[2]).group(1), 'event': (re.search(r"Event '([^']*)'", f[2]) or [None, ''])[1], 'start': at, 'stop': None, 'flags': []}
                out.append(cur)
            elif f[1] == 'addflag' and cur and not cur['stop']:
                a, c = (int(x, 16) for x in re.findall(r'0x([0-9a-fA-F]+)', f[2])[:2])
                cur['flags'].append((at, 'Finish' if c == 0x02 else FLAGS.get(a, 'Green')))
            elif f[1] == 'runstatechange' and ' is stopped' in f[2] and cur: cur['stop'] = at
    return out


def hms(td):
    s = max(0.0, td.total_seconds()); h = int(s // 3600); m = int(s % 3600 // 60)
    return f'{h:02d}:{m:02d}:{s % 60:06.3f}'


def rmonitor(root, n, track=''):
    """The RMonitor stream for session n: $I, $E, $B, $C, $A/$COMP for the field, then each passing ($J, $G, $H) and a
    $F heartbeat every second with the flag and the race clock. Laps count from the green flag; the first crossing after
    green starts lap 1. Timestamps are milliseconds since the run started."""
    ss = sessions(root); S = ss[n]; comp = competitors(root)
    t0, t1 = S['start'], S['stop'] or S['start'] + datetime.timedelta(hours=12)
    green = next((t for t, f in S['flags'] if f == 'Green'), t0)
    ps = [(t, tx) for t, tx in passings(root) if t0 <= t <= t1]
    seen = sorted({tx for _, tx in ps}, key=lambda tx: int(comp.get(tx, {}).get('num') or 1e9))
    classes = sorted({comp.get(tx, {}).get('cls', '') for tx in seen} - {''})
    cno = {c: i + 1 for i, c in enumerate(classes)}
    nums = collections.Counter(comp.get(tx, {}).get('num') for tx in seen)
    reg = lambda tx: (comp.get(tx, {}).get('num') if nums[comp.get(tx, {}).get('num')] == 1 else '') or str(tx)   # one id per transponder
    q = lambda s: '"' + str(s).replace('"', "'") + '"'
    ms = lambda t: int((t - t0).total_seconds() * 1000)
    out = [(0, f'$I,{q(t0.strftime("%H:%M:%S.000"))},{q(t0.strftime("%d %b %y"))}')]
    if track: out.append((0, f'$E,"TRACKNAME",{q(track)}'))
    out.append((0, f'$B,{n + 1},{q(S["name"])}'))
    out += [(0, f'$C,{i},{q(c)}') for c, i in cno.items()]
    for tx in seen:
        c = comp.get(tx, {})
        out.append((0, f'$A,{q(reg(tx))},{q(reg(tx))},{tx},{q(c.get("team", ""))},{q(c.get("car", ""))},"",{cno.get(c.get("cls"), 0)}'))
        out.append((0, f'$COMP,{q(reg(tx))},{q(reg(tx))},{cno.get(c.get("cls"), 0)},{q(c.get("team", ""))},{q(c.get("car", ""))},"",""'))
    laps = collections.Counter(); last = {}; best = {}; tot = {}
    for t, tx in ps:
        if t < green: continue
        if tx in last and (t - last[tx]).total_seconds() < 20: continue        # a double read
        r = reg(tx); lap = (t - last[tx]).total_seconds() if tx in last else None
        last[tx] = t; tot[tx] = t - green
        if lap is None: continue                                               # crossing to start lap 1
        laps[tx] += 1; lt = '00:' + hms(datetime.timedelta(seconds=lap))[3:]
        out.append((ms(t), f'$J,{q(r)},{q(lt)},{q(hms(t - green))}'))
        if tx not in best or lap < best[tx][0]: best[tx] = (lap, laps[tx])
        order = sorted(laps, key=lambda x: (-laps[x], tot[x]))
        out.append((ms(t), f'$G,{order.index(tx) + 1},{q(r)},{laps[tx]},{q(hms(tot[tx]))}'))
        bo = sorted(best, key=lambda x: best[x][0])
        out.append((ms(t), f'$H,{bo.index(tx) + 1},{q(r)},{best[tx][1]},{q("00:" + hms(datetime.timedelta(seconds=best[tx][0]))[3:])}'))
    flags = S['flags']; end = max([t for t, _ in ps] + [t1 if S['stop'] else t0])
    t = t0
    while t <= end:
        fl = ([f for ft, f in flags if ft <= t] or ['Warmup'])[-1]
        tod = t.strftime('%H:%M:%S'); rt = hms(t - green) if t >= green else '00:00:00.000'
        out.append((ms(t), f'$F,9999,"00:00:00",{q(tod)},{q(rt)},{q(fl.ljust(6))}'))
        t += datetime.timedelta(seconds=1)
    out.sort(key=lambda x: x[0])
    return out


if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in ('sessions', 'rmonitor'): raise SystemExit(__doc__)
    root = extract(sys.argv[2])
    if sys.argv[1] == 'sessions':
        ps = passings(root)
        for i, S in enumerate(sessions(root)):
            t1 = S['stop'] or S['start']; n = sum(1 for t, _ in ps if S['start'] <= t <= t1)
            print(f'{i:2d}  {S["start"]:%a %d %b %Y %H:%M}–{t1:%H:%M}  {S["name"][:24]:24s} {S["event"][:32]:32s} passings {n:5d}  flags {len(S["flags"])}')
    else:
        a = sys.argv[3:]; track = a[a.index('--track') + 1] if '--track' in a else ''
        for t, line in rmonitor(root, int(a[0]), track): print(f'{t}\t{line}')
