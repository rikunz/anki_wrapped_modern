import datetime as dt
import importlib.util
import json
import os
import random
import sqlite3
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("aw_stats", os.path.join(ROOT, "src", "stats.py"))
stats = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stats)


class DB:
    def __init__(self, conn): self.c = conn
    def all(self, sql, *a): return self.c.execute(sql, a).fetchall()
    def list(self, sql, *a): return [r[0] for r in self.c.execute(sql, a)]
    def scalar(self, sql, *a):
        r = self.c.execute(sql, a).fetchone()
        return r[0] if r else None


class Note:
    def __init__(self, fields, tags): self.fields, self.tags = fields, tags


class Card:
    def __init__(self, col, row):
        self.id, self.nid, self.did, self.odid, self.lapses = row
        self.col = col
    def note(self):
        flds, tags = self.col.db.all("SELECT flds, tags FROM notes WHERE id = ?", self.nid)[0]
        return Note(flds.split("\x1f"), tags.split())


class Decks:
    def __init__(self, names): self.names = names
    def name(self, did): return self.names[did]
    def deck_and_child_ids(self, did):
        n = self.names[did]
        return [i for i, x in self.names.items() if x == n or x.startswith(n + "::")]


class Col:
    def __init__(self, conn, names):
        self.db, self.decks = DB(conn), Decks(names)
    def get_config(self, key, default=None): return 4 if key == "rollover" else default
    def card_count(self): return self.db.scalar("SELECT COUNT(*) FROM cards")
    def get_card(self, cid):
        rows = self.db.all("SELECT id, nid, did, odid, lapses FROM cards WHERE id = ?", cid)
        if not rows:
            raise KeyError(cid)
        return Card(self, rows[0])


def build():
    random.seed(7)
    conn = sqlite3.connect(":memory:")
    conn.executescript("""
      CREATE TABLE revlog (id INTEGER PRIMARY KEY, cid INTEGER, usn INTEGER, ease INTEGER, ivl INTEGER,
                           lastIvl INTEGER, factor INTEGER, time INTEGER, type INTEGER);
      CREATE TABLE cards (id INTEGER PRIMARY KEY, nid INTEGER, did INTEGER, odid INTEGER, lapses INTEGER);
      CREATE TABLE notes (id INTEGER PRIMARY KEY, sfld TEXT, flds TEXT, tags TEXT);""")
    names = {1: "Default", 10: "Japanese", 11: "Japanese::Core 2k/6k", 20: "Kedokteran", 21: "Kedokteran::Farmakologi",
             30: "English", 31: "English::IELTS Vocab", 40: "Kanji::RTK", 50: "UTBK::Biologi"}
    weights = [(11, 38), (21, 23), (31, 15), (40, 12), (50, 6), (1, 6)]
    start = dt.datetime(2025, 6, 1)
    cards, nid, cid_seq = [], 10**12, 10**12
    def new_card(when, did):
        nonlocal nid, cid_seq
        nid_ = int(when.timestamp() * 1000) + random.randint(0, 999)
        while conn.execute("SELECT 1 FROM notes WHERE id=?", (nid_,)).fetchone():
            nid_ += 1
        front = random.choice(["<b>粗末</b>", "Digoksin", "{{c1::mitochondria}} is the powerhouse", "ubiquitous", "<img src='x.png'>"])
        conn.execute("INSERT INTO notes VALUES (?,?,?,?)", (nid_, front, front + "\x1fsome <i>back</i> text", ""))
        cid = nid_ + 1
        conn.execute("INSERT INTO cards VALUES (?,?,?,?,?)", (cid, nid_, did, 0, 0))
        cards.append({"id": cid, "ivl": 0})
        return cards[-1]
    rid = 0
    day = start
    nemesis = new_card(start, 11)
    conn.execute("UPDATE notes SET flds=?, sfld=?, tags=? WHERE id=?", ("粗末\x1fそまつ · crude, shabby", "粗末", " leech ", nemesis["id"] - 1))
    while day.date() <= dt.date(2026, 12, 2):
        if random.random() < 0.86:
            n = random.randint(40, 260)
            for _ in range(random.randint(5, 25)):
                did = random.choices([w[0] for w in weights], [w[1] for w in weights])[0]
                new_card(day, did)
            for _ in range(n):
                c = random.choice(cards)
                hour = random.choices(range(24), [1,1,0,0,0,0,2,5,8,7,6,5,6,7,6,6,8,10,14,18,24,28,20,8])[0]
                ts = day.replace(hour=hour, minute=random.randint(0, 59), second=random.randint(0, 59))
                ms = int(ts.timestamp() * 1000) + rid % 1000
                rid += 1
                while conn.execute("SELECT 1 FROM revlog WHERE id=?", (ms,)).fetchone():
                    ms += 1
                e = random.choices([1, 2, 3, 4], [10, 6, 78, 6])[0]
                if c is nemesis and random.random() < 0.6:
                    e = 1
                typ = 0 if c["ivl"] == 0 else 1
                last = c["ivl"]
                c["ivl"] = 1 if e == 1 else min(3650, max(1, int(max(1, last) * (2.5 if e >= 3 else 1.2))))
                conn.execute("INSERT INTO revlog VALUES (?,?,?,?,?,?,?,?,?)",
                             (ms, c["id"], 0, e, c["ivl"], last, 2500, random.randint(4000, 30000), typ))
        day += dt.timedelta(days=1)
    conn.execute("DELETE FROM cards WHERE id IN (SELECT id FROM cards ORDER BY id LIMIT 30 OFFSET 400)")
    conn.commit()
    return Col(conn, names)


def check(d, label):
    assert d["reviews"] > 0, label
    for k in ("activeDays", "streak", "time", "buttons", "retention", "buckets", "best", "bestDay", "hours",
              "peakHour", "decks", "learned", "persona", "heat", "period"):
        assert k in d, (label, k)
    assert abs(sum(d["buttons"].values()) - 100) < 0.6, (label, d["buttons"])
    assert sum(d["buckets"]["values"]) == d["reviews"], label
    assert len(d["hours"]) == 24 and sum(d["hours"]) == d["reviews"], label
    json.dumps(d)
    print(f"[ok] {label}: {d['reviews']} reviews, {d['activeDays']} days, streak {d['streak']['longest']}, "
          f"top deck {d['decks'][0]['name']} {d['decks'][0]['pct']}%, persona {d['persona']['key']}, "
          f"nemesis {(d['nemesis'] or {}).get('front')}, compare {d['compare']}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    col = build()
    y = stats.compute(col, {"mode": "year", "year": 2026, "lang": "en"})
    check(y, "year 2026")
    m = stats.compute(col, {"mode": "month", "year": 2026, "month": 11, "lang": "id"})
    check(m, "month 2026-11 (id)")
    f = stats.compute(col, {"mode": "year", "year": 2026, "lang": "en", "deckIds": [10]})
    check(f, "year 2026, Japanese only")
    assert all(x["name"].startswith("Japanese") for x in f["decks"]), f["decks"]
    e = stats.compute(col, {"mode": "year", "year": 2019, "lang": "en"})
    assert e["reviews"] == 0
    print("[ok] empty year 2019")
    print("[ok] available:", stats.available_periods(col)[0], "defaults:", stats.default_periods(4, dt.date(2026, 12, 2)))
    print("[ok] league:", stats.local_league_stats(col))
    try:
        stats.compute(col, {"mode": "month", "year": dt.date.today().year + 1, "month": 1})
        raise SystemExit("future period should fail")
    except ValueError:
        print("[ok] future period rejected")
    if len(sys.argv) > 1:
        y["league"] = {"detected": True, "name": "Gamma", "streak": y["streak"]["current"], **stats.local_league_stats(col)}
        json.dump({"year": y, "month": m, "empty": e}, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False)
