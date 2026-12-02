from __future__ import annotations

import json
import os
import time

API = "https://ankileaderboard.pythonanywhere.com/api/v2/getUserinfo/"
KNOWN_IDS = ("41708974",)
LEAGUES = ("Alpha", "Beta", "Gamma", "Delta")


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
        return {"folder": folder, "username": str(cfg.get("username") or "").strip()}
    return None


def _cache_path(user_dir):
    return os.path.join(user_dir, "league_cache.json")


def fetch_league(username: str, user_dir: str, timeout: float = 8.0):
    if not username:
        return None
    path = _cache_path(user_dir)
    try:
        with open(path, encoding="utf-8") as f:
            cache = json.load(f)
        if cache.get("username") == username and time.time() - cache.get("ts", 0) < 86400:
            return cache.get("league")
    except Exception:
        pass
    try:
        import requests
        r = requests.post(API, data={"username": username}, timeout=timeout)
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
            json.dump({"username": username, "league": league, "ts": time.time()}, f)
    except Exception:
        pass
    return league
