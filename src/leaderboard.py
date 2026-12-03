from __future__ import annotations

import json
import os
import re
import time

SHIGE_API = "https://shigeyuki.pythonanywhere.com/api/v2/"
ORIGINAL_API = "https://ankileaderboard.pythonanywhere.com/api/v2/"
KNOWN_IDS = {"175794613": SHIGE_API, "1464611181": SHIGE_API, "41708974": ORIGINAL_API}
RECOMMENDED_ID = "175794613"
LEAGUES = ("Alpha", "Beta", "Gamma", "Delta")


def _api_from_source(addon_dir: str) -> str | None:
    for rel in ("custom_shige/path_manager.py", "api_connect.py"):
        try:
            with open(os.path.join(addon_dir, rel), encoding="utf-8", errors="replace") as f:
                text = f.read()
        except OSError:
            continue
        for line in text.splitlines():
            if line.lstrip().startswith("#"):
                continue
            m = re.search(r"""(?:POST_REQUEST|url)\s*=\s*f?["'](https://[^"'{]+/api/v2/)""", line)
            if m:
                return m.group(1)
    return None


def detect(addon_manager):
    try:
        folders = addon_manager.allAddons()
    except Exception:
        return None
    for folder in folders:
        try:
            name = (addon_manager.addonName(folder) or "").lower()
        except Exception:
            name = ""
        if folder not in KNOWN_IDS and "leaderboard" not in name and "leaderboard" not in folder.lower():
            continue
        try:
            if not addon_manager.isEnabled(folder):
                continue
        except Exception:
            pass
        try:
            cfg = addon_manager.getConfig(folder) or {}
        except Exception:
            cfg = {}
        api = None
        try:
            api = _api_from_source(addon_manager.addonsFolder(folder))
        except Exception:
            pass
        if not api:
            api = KNOWN_IDS.get(folder) or (SHIGE_API if "shige" in name or "shige" in folder.lower() else ORIGINAL_API)
        return {"folder": folder, "username": str(cfg.get("username") or "").strip(), "api": api}
    return None


def bonus_for(retention: float) -> float:
    for limit, bonus in ((85, 1), (70, 0.85), (55, 0.70), (40, 0.55), (25, 0.40), (10, 0.25)):
        if retention >= limit:
            return bonus
    return 0


def standing_from_shige(mw):
    fn = getattr(mw, "shigeAPI_leaderboard_data", None)
    if not callable(fn):
        return None
    try:
        data, user, ts = fn("response_json"), fn("user_name"), fn("time_stamp")
    except Exception:
        return None
    if not user or not isinstance(data, (list, tuple)) or len(data) < 2 or not isinstance(data[1], (list, tuple)):
        return None
    counts, mine = {}, None
    for item in data[1]:
        try:
            name, xp, league = item[0], item[1], item[5]
        except Exception:
            continue
        if not xp:
            continue
        counts[league] = counts.get(league, 0) + 1
        if name == user and mine is None:
            mine = (league, counts[league], item)
    if not mine or mine[0] not in LEAGUES:
        return None
    league, rank, item = mine
    try:
        retention = float(item[4] or 0)
        days = float(item[7] or 0)
    except Exception:
        retention, days = 0.0, 0.0
    return {"name": league, "rank": rank, "total": counts.get(league, rank), "xp": int(item[1]),
            "retention": round(retention, 1), "bonus": f"{bonus_for(retention):.2f}",
            "days": f"{round(days)}%", "minutes": item[2], "reviews": item[3],
            "syncedAt": ts, "exact": True}


SCOPES = {0: "global", 1: "friends", 2: "country", 3: "group", 4: "league"}
SCOPE_NAMES = {"global": "Global", "friends": "Friends", "country": "Country", "group": "Group", "league": "League"}


def standing_from_board(addon_manager, folder: str, username: str):
    if not folder or not username:
        return None
    try:
        cfg = addon_manager.getConfig(folder) or {}
    except Exception:
        return None
    rows = cfg.get("homescreen_data") or []
    scope = SCOPES.get(cfg.get("tab"), "global")
    total, mine = 0, None
    for row in rows:
        try:
            rank, name = int(row[0]), str(row[1]).split(" |")[0]
        except Exception:
            continue
        total = max(total, rank)
        if mine is None and name == username:
            mine = row
    if not mine:
        return None
    out = {"scope": scope, "name": SCOPE_NAMES[scope], "rank": int(mine[0]), "total": total,
           "sortby": cfg.get("sortby"), "exact": True, "source": "board"}
    try:
        if scope == "league" and len(mine) >= 7:
            retention = float(mine[5] or 0)
            out.update(xp=int(mine[2] or 0), minutes=mine[3], reviews=mine[4], retention=round(retention, 1),
                       days=f"{round(float(mine[6] or 0))}%", bonus=f"{bonus_for(retention):.2f}")
        elif len(mine) >= 8:
            def month(row):
                try:
                    return float(row[5] or 0)
                except Exception:
                    return 0.0
            mine_month = month(mine)
            out["rank"] = 1 + sum(1 for row in rows if month(row) > mine_month)
            out["total"] = len(rows)
            out["basis"] = "31d"
            out["board"] = {"month": int(mine_month), "cards": int(mine[2] or 0)}
        else:
            return None
    except Exception:
        return None
    return out


def save_standing(user_dir: str, username: str, standing: dict) -> None:
    try:
        os.makedirs(user_dir, exist_ok=True)
        with open(os.path.join(user_dir, "league_standing.json"), "w", encoding="utf-8") as f:
            json.dump({"username": username, "saved": time.time(), "standing": standing}, f)
    except Exception:
        pass


def load_standing(user_dir: str, username: str, max_age_days: int = 14):
    try:
        with open(os.path.join(user_dir, "league_standing.json"), encoding="utf-8") as f:
            cache = json.load(f)
        if cache.get("username") == username and time.time() - cache.get("saved", 0) < max_age_days * 86400:
            standing = dict(cache["standing"])
            standing["cached"] = True
            standing["savedAt"] = cache["saved"]
            return standing
    except Exception:
        pass
    return None


def fetch_league(username: str, user_dir: str, api: str = SHIGE_API, timeout: float = 10.0):
    if not username:
        return None
    path = os.path.join(user_dir, "league_cache.json")
    try:
        with open(path, encoding="utf-8") as f:
            cache = json.load(f)
        if cache.get("username") == username and cache.get("api") == api and time.time() - cache.get("ts", 0) < 86400:
            return cache.get("league")
    except Exception:
        pass
    try:
        import requests
        r = requests.post(api + "getUserinfo/", data={"username": username}, timeout=timeout)
        data = r.json()
        league = data[2] if isinstance(data, list) and len(data) > 2 else None
        if isinstance(league, str):
            league = league.strip().capitalize()
        if league not in LEAGUES:
            league = None
    except Exception:
        return None
    try:
        os.makedirs(user_dir, exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"username": username, "api": api, "league": league, "ts": time.time()}, f)
    except Exception:
        pass
    return league
