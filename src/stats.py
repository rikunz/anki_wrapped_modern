from __future__ import annotations

import datetime as dt
import html
import math
import re
from collections import Counter, defaultdict

MONTHS = {
    "en": ["January", "February", "March", "April", "May", "June", "July", "August",
           "September", "October", "November", "December"],
    "id": ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus",
           "September", "Oktober", "November", "Desember"],
}
MON_SHORT = {
    "en": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    "id": ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
}
DOW = {"en": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
       "id": ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]}


def rollover_hour(col) -> int:
    try:
        return int(col.get_config("rollover", 4))
    except Exception:
        return 4


def anki_today(roll: int, now: dt.datetime | None = None) -> dt.date:
    now = now or dt.datetime.now()
    return (now - dt.timedelta(hours=roll)).date()


def day_ms(d: dt.date, roll: int) -> int:
    return int(dt.datetime(d.year, d.month, d.day, roll).timestamp() * 1000)


def period_dates(mode: str, year: int, month: int | None):
    if mode == "year":
        return dt.date(year, 1, 1), dt.date(year + 1, 1, 1)
    nxt = dt.date(year + (month == 12), month % 12 + 1, 1)
    return dt.date(year, month, 1), nxt


def previous(mode: str, year: int, month: int | None):
    if mode == "year":
        return year - 1, None
    return (year - 1, 12) if month == 1 else (year, month - 1)


def period_label(mode, year, month, lang):
    return str(year) if mode == "year" else f"{MONTHS[lang][month - 1]} {year}"


def default_periods(roll: int = 4, today: dt.date | None = None):
    t = today or anki_today(roll)
    year = t.year - 1 if (t.month == 1 and t.day < 15) else t.year
    py, pm = (t.year - 1, 12) if t.month == 1 else (t.year, t.month - 1)
    return year, (py, pm)


def available_periods(col):
    roll = rollover_hour(col)
    rows = col.db.all(
        f"SELECT DISTINCT strftime('%Y-%m', id/1000 - {roll * 3600}, 'unixepoch', 'localtime') "
        "FROM revlog WHERE ease > 0 ORDER BY 1 DESC")
    months = [r[0] for r in rows if r[0]]
    years = sorted({int(m[:4]) for m in months}, reverse=True)
    return years, [(int(m[:4]), int(m[5:7])) for m in months]


def fmt_hm(ms: int) -> str:
    mins = int(round(ms / 60000))
    return f"{mins // 60}h {mins % 60:02d}m" if mins >= 60 else f"{mins}m"


def pct(a, b, nd=1):
    return round(a * 100.0 / b, nd) if b else 0


_CLOZE = re.compile(r"\{\{c\d+::(.*?)(?:::.*?)?\}\}", re.S)
_TAGS = re.compile(r"<[^>]+>")
_MEDIA = re.compile(r"\[sound:[^\]]+\]")


def clean_text(s: str, limit: int) -> str:
    s = _CLOZE.sub("[…]", s or "")
    s = _MEDIA.sub("", s)
    had_img = "<img" in s.lower()
    s = html.unescape(_TAGS.sub(" ", s))
    s = re.sub(r"\s+", " ", s).strip()
    if not s:
        return "[image]" if had_img else "…"
    return s if len(s) <= limit else s[: limit - 1].rstrip() + "…"


def deck_group(name: str, depth: int) -> str:
    return "::".join(name.split("::")[: max(1, depth)])


def selected_card_ids(col, deck_ids):
    if not deck_ids:
        return None
    all_ids = set()
    for did in deck_ids:
        try:
            all_ids.update(col.decks.deck_and_child_ids(did))
        except Exception:
            all_ids.add(did)
    s = "(" + ",".join(str(int(i)) for i in all_ids) + ")"
    return set(col.db.list(f"SELECT id FROM cards WHERE did IN {s} OR odid IN {s}"))


def fetch_rows(col, s_ms, e_ms, roll, cids):
    rows = col.db.all(
        f"""SELECT id, cid, ease, ivl, lastIvl, time, type,
                   date(id/1000 - {roll * 3600}, 'unixepoch', 'localtime'),
                   CAST(strftime('%H', id/1000, 'unixepoch', 'localtime') AS INTEGER)
            FROM revlog WHERE id >= ? AND id < ? AND ease > 0 ORDER BY id""", s_ms, e_ms)
    if cids is not None:
        rows = [r for r in rows if r[1] in cids]
    return rows


def current_streak(col, roll, today):
    days = col.db.list(
        f"SELECT DISTINCT date(id/1000 - {roll * 3600}, 'unixepoch', 'localtime') d "
        "FROM revlog WHERE ease > 0 ORDER BY d DESC LIMIT 4000")
    have = {dt.date.fromisoformat(d) for d in days if d}
    d = today if today in have else today - dt.timedelta(days=1)
    n = 0
    while d in have:
        n += 1
        d -= dt.timedelta(days=1)
    return n


def persona_key(active_pct, true_ret, peak_hour, after8_pct, weekend_pct):
    if active_pct >= 95:
        return "monk"
    if true_ret is not None and true_ret >= 93:
        return "sniper"
    if (peak_hour >= 20 or peak_hour <= 2) and after8_pct >= 35:
        return "owl"
    if 5 <= peak_hour <= 9:
        return "lark"
    if weekend_pct >= 45:
        return "weekend"
    return "steady"


def compute(col, req: dict) -> dict:
    lang = req.get("lang", "en") if req.get("lang") in MONTHS else "en"
    mode = req.get("mode", "year")
    year = int(req["year"])
    month = int(req["month"]) if mode == "month" else None
    depth = int(req.get("deckDepth", 2))
    roll = rollover_hour(col)
    today = anki_today(roll)
    now_ms = int(dt.datetime.now().timestamp() * 1000)

    start_d, end_d = period_dates(mode, year, month)
    if today < start_d:
        raise ValueError("This period has not started yet.")
    last_d = min(end_d - dt.timedelta(days=1), today)
    partial = last_d < end_d - dt.timedelta(days=1)
    s_ms, e_ms = day_ms(start_d, roll), day_ms(end_d, roll)
    ndays = (last_d - start_d).days + 1

    cids = selected_card_ids(col, req.get("deckIds"))
    rows = fetch_rows(col, s_ms, e_ms, roll, cids)
    n = len(rows)

    out = {
        "mode": mode,
        "period": {"label": period_label(mode, year, month, lang), "start": start_d.isoformat(),
                   "end": last_d.isoformat(), "days": ndays, "partial": partial, "rollover": roll,
                   "firstWeekday": start_d.weekday()},
        "reviews": n,
    }
    if n == 0:
        out.update({"activeDays": 0, "streak": {"longest": 0, "current": current_streak(col, roll, today)},
                    "time": {"h": 0, "m": 0}, "decks": [], "learned": {"newCards": 0, "matured": 0}})
        return out

    per_day, time_day = Counter(), Counter()
    hours = [0] * 24
    ease = Counter()
    total_ms = 0
    rev_total = rev_pass = young_t = young_p = mature_t = mature_p = 0
    again_by_cid = Counter()
    matured = set()
    weekend = after8 = 0
    for rid, cid, e, ivl, last_ivl, tms, typ, day, hr in rows:
        per_day[day] += 1
        time_day[day] += tms or 0
        total_ms += tms or 0
        hours[hr or 0] += 1
        ease[e] += 1
        if hr is not None and (hr >= 20 or hr < 3):
            after8 += 1
        if e == 1:
            again_by_cid[cid] += 1
        if typ == 1:
            ok = e > 1
            rev_total += 1; rev_pass += ok
            if last_ivl >= 21:
                mature_t += 1; mature_p += ok
            else:
                young_t += 1; young_p += ok
        if ivl >= 21 and last_ivl < 21:
            matured.add(cid)

    weekend = sum(c for d, c in per_day.items() if dt.date.fromisoformat(d).weekday() >= 5)
    days_sorted = sorted(dt.date.fromisoformat(d) for d in per_day)
    longest, best_run, run_start = 1, (days_sorted[0], days_sorted[0]), days_sorted[0]
    cur = 1
    for a, b in zip(days_sorted, days_sorted[1:]):
        if (b - a).days == 1:
            cur += 1
        else:
            cur, run_start = 1, b
        if cur > longest:
            longest, best_run = cur, (run_start, b)

    def dshort(d):
        return f"{d.day} {MON_SHORT[lang][d.month - 1]}"

    true_ret = pct(rev_pass, rev_total) if rev_total >= 50 else None
    out["activeDays"] = len(per_day)
    out["streak"] = {"longest": longest, "from": dshort(best_run[0]), "to": dshort(best_run[1]),
                     "current": current_streak(col, roll, today)}
    out["perDay"] = round(n / ndays)
    mins = int(round(total_ms / 60000))
    out["time"] = {"h": mins // 60, "m": mins % 60, "secPerCard": round(total_ms / 1000 / n, 1),
                   "movies": round(mins / 100)}
    out["buttons"] = {k: pct(ease[i], n) for i, k in ((1, "again"), (2, "hard"), (3, "good"), (4, "easy"))}
    out["retention"] = {"true": true_ret,
                        "young": pct(young_p, young_t) if young_t >= 20 else None,
                        "mature": pct(mature_p, mature_t) if mature_t >= 20 else None}

    if mode == "year":
        vals = [0] * 12
        for d, c in per_day.items():
            vals[int(d[5:7]) - 1] += c
        labels = [m[0] for m in MONTHS[lang]]
        full = MONTHS[lang][:]
        lens = []
        for i in range(12):
            a, b = period_dates("month", year, i + 1)
            lens.append(max(0, (min(b - dt.timedelta(days=1), last_d) - a).days + 1))
    else:
        mlen = (end_d - start_d).days
        edges = [(1, 7), (8, 14), (15, 21), (22, 28)] + ([(29, mlen)] if mlen > 28 else [])
        vals = [0] * len(edges)
        for d, c in per_day.items():
            dd = int(d[8:10])
            for i, (a, b) in enumerate(edges):
                if a <= dd <= b:
                    vals[i] += c
        labels = [f"{a}–{b}" for a, b in edges]
        full = [f"{a}–{b} {MON_SHORT[lang][month - 1]}" for a, b in edges]
        lens = [max(0, min(b, last_d.day) - a + 1) for a, b in edges]
    bi = max(range(len(vals)), key=lambda i: vals[i])
    out["buckets"] = {"labels": labels, "full": full, "values": vals}
    out["best"] = {"name": full[bi], "value": vals[bi], "days": max(1, lens[bi])}

    bday = max(per_day, key=lambda d: per_day[d])
    bd = dt.date.fromisoformat(bday)
    out["bestDay"] = {"en": f"{DOW['en'][bd.weekday()]}, {bd.day} {MON_SHORT['en'][bd.month - 1]}",
                      "id": f"{DOW['id'][bd.weekday()]}, {bd.day} {MON_SHORT['id'][bd.month - 1]}",
                      "reviews": per_day[bday], "time": fmt_hm(time_day[bday])}
    out["hours"] = hours
    out["peakHour"] = max(range(24), key=lambda h: hours[h])
    out["weekendShare"] = round(weekend * 100 / n)

    card_deck = dict(col.db.all("SELECT id, CASE WHEN odid != 0 THEN odid ELSE did END FROM cards"))
    names, per_deck, deleted = {}, Counter(), 0
    for r in rows:
        did = card_deck.get(r[1])
        if did is None:
            deleted += 1
            continue
        if did not in names:
            try:
                names[did] = deck_group(col.decks.name(did), depth)
            except Exception:
                names[did] = "(deleted deck)"
        per_deck[names[did]] += 1
    top = per_deck.most_common(5)
    out["decks"] = [{"name": k, "reviews": v, "pct": round(v * 100 / n)} for k, v in top]
    out["otherDecksPct"] = max(0, 100 - sum(x["pct"] for x in out["decks"]))
    out["deletedCardReviews"] = deleted

    firsts = col.db.all("SELECT cid FROM revlog WHERE ease > 0 GROUP BY cid HAVING MIN(id) >= ? AND MIN(id) < ?",
                        s_ms, e_ms)
    new_cards = sum(1 for (c,) in firsts if cids is None or c in cids)
    if cids is None:
        notes_added = col.db.scalar("SELECT COUNT(*) FROM notes WHERE id >= ? AND id < ?", s_ms, e_ms) or 0
        collection = col.card_count()
    else:
        nids = {nid for cid_, nid in col.db.all("SELECT id, nid FROM cards WHERE nid >= ? AND nid < ?", s_ms, e_ms)
                if cid_ in cids}
        notes_added, collection = len(nids), len(cids)
    out["learned"] = {"newCards": new_cards, "matured": len(matured), "notesAdded": notes_added,
                      "collection": collection}

    out["nemesis"] = None
    for cid, cnt in again_by_cid.most_common(10):
        if cnt < 5:
            break
        try:
            card = col.get_card(cid)
            note = card.note()
        except Exception:
            continue
        fields = list(note.fields)
        sfld = col.db.scalar("SELECT sfld FROM notes WHERE id = ?", card.nid) or (fields[0] if fields else "")
        back = fields[1] if len(fields) > 1 else ""
        did = card.odid or card.did
        try:
            dname = col.decks.name(did)
        except Exception:
            dname = ""
        leech = "leech" in [t.lower() for t in note.tags]
        out["nemesis"] = {
            "front": clean_text(str(sfld), 40), "back": clean_text(back, 60), "again": cnt, "deck": dname,
            "leech": ("Tagged leech" if lang == "en" else "Ditandai leech") if leech else
                     (f"{card.lapses} lapses total" if lang == "en" else f"{card.lapses} kali lupa total"),
        }
        break

    out["persona"] = {"key": persona_key(pct(len(per_day), ndays, 0), true_ret, out["peakHour"],
                                         after8 * 100 / n, out["weekendShare"])}

    if mode == "year":
        grid_start = start_d - dt.timedelta(days=start_d.weekday())
        cells = math.ceil(((end_d - grid_start).days) / 7) * 7
        counts = sorted(per_day.values())
        q1 = counts[len(counts) // 3]
        q2 = counts[(2 * len(counts)) // 3]
        heat = []
        for i in range(cells):
            d = grid_start + dt.timedelta(days=i)
            if d < start_d or d >= end_d:
                heat.append(-1)
            elif d > last_d:
                heat.append(-2)
            else:
                c = per_day.get(d.isoformat(), 0)
                heat.append(4 if d == bd else 0 if c == 0 else 1 if c <= q1 else 2 if c <= q2 else 3)
    else:
        counts = sorted(per_day.values())
        q1, q2 = counts[len(counts) // 3], counts[(2 * len(counts)) // 3]
        heat = []
        for i in range((end_d - start_d).days):
            d = start_d + dt.timedelta(days=i)
            c = per_day.get(d.isoformat(), 0)
            heat.append(4 if d == bd else 0 if c == 0 else 1 if c <= q1 else 2 if c <= q2 else 3)
    out["heat"] = heat

    py, pm = previous(mode, year, month)
    ps, pe = period_dates(mode, py, pm)
    ps_ms = day_ms(ps, roll)
    span = min(e_ms, now_ms) - s_ms
    pe_ms = min(day_ms(pe, roll), ps_ms + span)
    prev = col.db.all("SELECT cid, time, type, ease FROM revlog WHERE id >= ? AND id < ? AND ease > 0", ps_ms, pe_ms)
    if cids is not None:
        prev = [r for r in prev if r[0] in cids]
    if prev:
        p_ms = sum(r[1] or 0 for r in prev)
        p_rev = [r for r in prev if r[2] == 1]
        p_ret = pct(sum(1 for r in p_rev if r[3] > 1), len(p_rev)) if len(p_rev) >= 50 else None
        out["compare"] = {"label": period_label(mode, py, pm, lang).split(" ")[0] if mode == "month" else str(py),
                          "reviews": round((n - len(prev)) * 100 / len(prev)),
                          "time": round((total_ms - p_ms) * 100 / p_ms) if p_ms else None,
                          "retention": round(true_ret - p_ret, 1) if (true_ret is not None and p_ret is not None) else None}
    else:
        out["compare"] = None
    return out


def local_league_stats(col, days: int = 14) -> dict:
    roll = rollover_hour(col)
    today = anki_today(roll)
    s = day_ms(today - dt.timedelta(days=days - 1), roll)
    rows = col.db.all(
        f"SELECT ease, time, date(id/1000 - {roll * 3600}, 'unixepoch', 'localtime') FROM revlog "
        "WHERE id >= ? AND ease > 0", s)
    reviews = len(rows)
    minutes = sum(r[1] or 0 for r in rows) / 60000
    flunked = sum(1 for r in rows if r[0] == 1)
    retention = (reviews - flunked) * 100 / reviews if reviews else 0
    t_day = defaultdict(int)
    for r in rows:
        t_day[r[2]] += r[1] or 0
    learned = sum(1 for v in t_day.values() if v >= 5 * 60000)
    bonus = next((b for lim, b in ((85, 1), (70, .85), (55, .70), (40, .55), (25, .40), (10, .25))
                  if retention >= lim), 0)
    xp = int(learned / days * (6 * minutes + 2 * reviews * bonus))
    return {"xp": xp, "bonus": f"{bonus:.2f}", "days": f"{learned} / {days}", "seasonDay": days,
            "seasonLen": days, "minutes": round(minutes), "reviews": reviews, "retention": round(retention, 1)}
