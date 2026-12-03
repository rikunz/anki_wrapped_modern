from __future__ import annotations

import base64
import json
import os

from aqt import mw
from aqt.operations import QueryOp
from aqt.qt import QApplication, QDialog, QFileDialog, QImage, QRect, Qt, QVBoxLayout
from aqt.utils import restoreGeom, saveGeom, tooltip
from aqt.webview import AnkiWebView

from . import banner, leaderboard, stats

ADDON_DIR = os.path.dirname(os.path.abspath(__file__))
USER_DIR = os.path.join(ADDON_DIR, "user_files")
MUSIC_DIR = os.path.join(USER_DIR, "music")
AVATAR = os.path.join(USER_DIR, "avatar.png")
PKG = mw.addonManager.addonFromModule(__name__)
WEB = f"/_addons/{PKG}/web"
AUDIO_EXT = (".mp3", ".ogg", ".wav", ".m4a")

BODY = """
<div id="aw-root">
  <div class="stage-box" id="stage-box"><div class="stage" id="stage" tabindex="0" aria-label="Anki Wrapped"></div></div>
  <div id="aw-export" hidden></div>
</div>
"""


def get_cfg() -> dict:
    return mw.addonManager.getConfig(__name__) or {}


def save_cfg(cfg: dict) -> None:
    mw.addonManager.writeConfig(__name__, cfg)


def ui_lang() -> str:
    choice = get_cfg().get("language", "auto")
    if choice in ("en", "id"):
        return choice
    try:
        import anki.lang
        return "id" if str(anki.lang.current_lang).lower().startswith("id") else "en"
    except Exception:
        return "en"


def default_labels() -> tuple[str, str]:
    roll = stats.rollover_hour(mw.col) if mw.col else 4
    y, (py, pm) = stats.default_periods(roll)
    return str(y), f"{stats.MONTHS[ui_lang()][pm - 1]} {py}"


def _version() -> str:
    try:
        with open(os.path.join(ADDON_DIR, "manifest.json"), encoding="utf-8") as f:
            v = json.load(f).get("human_version")
        if v:
            return str(v)
    except Exception:
        pass
    try:
        return str(mw.addonManager.addonMeta(PKG).get("human_version") or "")
    except Exception:
        return ""


def _avatar_data_url() -> str | None:
    if get_cfg().get("avatar") != "photo" or not os.path.exists(AVATAR):
        return None
    with open(AVATAR, "rb") as f:
        return "data:image/png;base64," + base64.b64encode(f.read()).decode()


_current: "WrappedDialog | None" = None


def open_wrapped(mode: str | None) -> None:
    global _current
    if mw.col is None:
        return
    close_current()
    _current = WrappedDialog(mode)
    _current.show()
    _current.raise_()
    _current.activateWindow()


def close_current() -> None:
    if _current is not None:
        try:
            _current.close()
        except Exception:
            pass


class WrappedDialog(QDialog):
    def __init__(self, mode: str | None) -> None:
        super().__init__(mw, Qt.WindowType.Window)
        self.mode = mode
        self.setWindowTitle("Anki Wrapped")
        screen = self.screen() or QApplication.primaryScreen()
        avail = screen.availableGeometry().height() if screen else 900
        h = max(560, min(900, avail - 60))
        self.resize(max(380, int(h * 0.5)), h)
        restoreGeom(self, "anki_wrapped")

        self.web = AnkiWebView(parent=self, title="anki_wrapped")
        try:
            from aqt.qt import QWebEngineSettings
            self.web.settings().setAttribute(QWebEngineSettings.WebAttribute.PlaybackRequiresUserGesture, False)
        except Exception:
            pass
        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.addWidget(self.web)
        self.web.set_bridge_command(self._on_cmd, self)

        css = [f"{WEB}/fonts/fonts.css", f"{WEB}/story.css", f"{WEB}/player.css"]
        js = [f"{WEB}/slides.js", f"{WEB}/themes.js", f"{WEB}/music.js", f"{WEB}/player.js"]
        try:
            self.web.stdHtml(BODY, css=css, js=js, context=self, default_css=False)
        except TypeError:
            self.web.stdHtml(BODY, css=css, js=js, context=self)
        self._eval(f"AW.init({json.dumps(self._init_payload())})")

    def _init_payload(self) -> dict:
        col, cfg, lang = mw.col, get_cfg(), ui_lang()
        roll = stats.rollover_hour(col)
        years, months = stats.available_periods(col)
        y, (py, pm) = stats.default_periods(roll)
        counts = dict(col.db.all("SELECT did, COUNT(*) FROM cards GROUP BY did"))
        decks = []
        for d in sorted(col.decks.all_names_and_ids(), key=lambda x: x.name.lower()):
            decks.append({"id": d.id, "name": d.name, "short": d.name.split("::")[-1],
                          "depth": d.name.count("::"), "cards": counts.get(d.id, 0)})
        lb = leaderboard.detect(mw.addonManager)
        music = []
        if os.path.isdir(MUSIC_DIR):
            for f in sorted(os.listdir(MUSIC_DIR)):
                if f.lower().endswith(AUDIO_EXT):
                    music.append({"id": f"file:/_addons/{PKG}/user_files/music/{f}", "label": os.path.splitext(f)[0]})
        avatar = _avatar_data_url()
        return {
            "lang": lang,
            "version": _version(),
            "mode": self.mode,
            "years": years or [y],
            "months": [{"y": a, "m": b, "label": f"{stats.MONTHS[lang][b - 1]} {a}"} for a, b in months[:36]],
            "defaultYear": y,
            "defaultMonth": {"y": py, "m": pm, "label": f"{stats.MONTHS[lang][pm - 1]} {py}"},
            "decks": decks,
            "profile": {"name": cfg.get("display_name") or mw.pm.name, "mode": "photo" if avatar else "initials",
                        "color": int(cfg.get("avatar_color", 0) or 0), "img": avatar},
            "options": {"league": bool(cfg.get("league_opt_in")), "hideDecks": bool(cfg.get("hide_deck_names")),
                        "music": cfg.get("music", "lofi"), "volume": float(cfg.get("music_volume", 0.55)),
                        "sfx": bool(cfg.get("sound_effects", True)), "theme": cfg.get("theme", "classic")},
            "leaderboard": {"detected": bool(lb), "username": (lb or {}).get("username", ""),
                            "rankReady": bool(lb and leaderboard.standing_from_shige(mw))},
            "customMusic": music,
        }

    def _eval(self, js: str) -> None:
        try:
            self.web.eval(js)
        except Exception:
            pass

    def _on_cmd(self, cmd: str):
        try:
            if cmd.startswith("unwrap:"):
                self._unwrap(json.loads(cmd[len("unwrap:"):]))
            elif cmd.startswith("profile:"):
                self._save_profile(json.loads(cmd[len("profile:"):]))
            elif cmd.startswith("options:"):
                self._save_options(json.loads(cmd[len("options:"):]))
            elif cmd == "pickPhoto":
                self._pick_photo()
            elif cmd.startswith("export:"):
                self._export(json.loads(cmd[len("export:"):]))
            elif cmd.startswith("log:"):
                self._log(cmd[len("log:"):])
            elif cmd == "close":
                self.close()
        except Exception as e:
            self._eval(f"AW.error({json.dumps(str(e))})")

    def _log(self, msg: str) -> None:
        import datetime as dt
        path = os.path.join(USER_DIR, "debug.log")
        try:
            os.makedirs(USER_DIR, exist_ok=True)
            if os.path.exists(path) and os.path.getsize(path) > 200_000:
                os.remove(path)
            with open(path, "a", encoding="utf-8") as f:
                f.write(f"{dt.datetime.now().isoformat(timespec='seconds')} {msg[:2000]}\n")
        except Exception:
            pass

    def _save_options(self, o: dict) -> None:
        cfg = get_cfg()
        cfg["league_opt_in"] = bool(o.get("league"))
        cfg["hide_deck_names"] = bool(o.get("hideDecks"))
        cfg["music"] = str(o.get("music") or "lofi")
        if "sfx" in o:
            cfg["sound_effects"] = bool(o["sfx"])
        if o.get("theme") in ("classic", "pop", "aura"):
            cfg["theme"] = o["theme"]
        save_cfg(cfg)

    def _save_profile(self, p: dict) -> None:
        cfg = get_cfg()
        cfg["display_name"] = str(p.get("name") or "")[:24]
        cfg["avatar"] = "photo" if p.get("mode") == "photo" and os.path.exists(AVATAR) else "initials"
        cfg["avatar_color"] = int(p.get("color", 0) or 0)
        save_cfg(cfg)

    def _unwrap(self, req: dict) -> None:
        self._save_options(req)
        req["deckDepth"] = int(get_cfg().get("deck_group_depth", 2))
        lb = leaderboard.detect(mw.addonManager) if req.get("league") else None
        standing, status = None, "off"
        if lb:
            user = lb.get("username", "")
            standing = leaderboard.standing_from_shige(mw)
            if standing:
                status = "exact"
                leaderboard.save_standing(USER_DIR, user, standing)
            else:
                standing = leaderboard.standing_from_board(mw.addonManager, lb.get("folder"), user)
                if standing:
                    status = "board"
                else:
                    standing = leaderboard.load_standing(USER_DIR, user)
                    status = "cached" if standing else "pending"

        def op(col):
            data = stats.compute(col, req)
            result = status
            if lb and data.get("reviews"):
                if standing:
                    data["league"] = {"detected": True, "streak": data["streak"]["current"], **standing}
                else:
                    name = None
                    if lb.get("username"):
                        name = leaderboard.fetch_league(lb["username"], USER_DIR, lb.get("api") or leaderboard.SHIGE_API)
                    if name:
                        data["league"] = {"detected": True, "name": name, "streak": data["streak"]["current"],
                                          **stats.local_league_stats(col)}
                        result = "estimate"
                    else:
                        result = "unavailable"
            data["leagueStatus"] = result
            self._log(json.dumps({"event": "league", "status": result, "addon": (lb or {}).get("folder"),
                                  "user": bool((lb or {}).get("username")), "api": (lb or {}).get("api")}))
            return data

        QueryOp(parent=self, op=op, success=self._on_data).failure(self._on_fail).run_in_background()

    def _on_data(self, data: dict) -> None:
        self._eval(f"AW.start({json.dumps(data)})")
        try:
            banner.mark_seen()
        except Exception:
            pass

    def _on_fail(self, err: Exception) -> None:
        self._eval(f"AW.error({json.dumps(str(err))})")

    def _pick_photo(self) -> None:
        path, _ = QFileDialog.getOpenFileName(self, "Profile picture", "",
                                              "Images (*.png *.jpg *.jpeg *.webp *.bmp *.gif)")
        if not path:
            return
        img = QImage(path)
        if img.isNull():
            tooltip("That file is not an image Anki can read.", parent=self)
            return
        s = min(img.width(), img.height())
        img = img.copy((img.width() - s) // 2, (img.height() - s) // 2, s, s).scaled(
            256, 256, Qt.AspectRatioMode.IgnoreAspectRatio, Qt.TransformationMode.SmoothTransformation)
        os.makedirs(USER_DIR, exist_ok=True)
        img.save(AVATAR, "PNG")
        cfg = get_cfg()
        cfg["avatar"] = "photo"
        save_cfg(cfg)
        self._eval(f"AW.setPhoto({json.dumps(_avatar_data_url())})")

    def _export(self, req: dict) -> None:
        z = self.web.zoomFactor() or 1.0
        r = QRect(int(req["x"] * z), int(req["y"] * z), int(round(req["w"] * z)), int(round(req["h"] * z)))
        pm = self.web.grab(r)
        img = pm.toImage() if not pm.isNull() else None
        blank = img is None or img.width() < 10 or img.pixelColor(img.width() // 2, img.height() // 2).alpha() == 0
        if blank:
            top = self.web.mapToGlobal(r.topLeft())
            screen = self.web.screen() or QApplication.primaryScreen()
            pm = screen.grabWindow(0, top.x(), top.y(), r.width(), r.height())
        if req.get("action") == "copy":
            QApplication.clipboard().setPixmap(pm)
            self._eval("AW.exportDone('copied')")
            return
        desktop = os.path.join(os.path.expanduser("~"), "Desktop")
        start = os.path.join(desktop if os.path.isdir(desktop) else os.path.expanduser("~"),
                             req.get("name") or "anki-wrapped.png")
        path, _ = QFileDialog.getSaveFileName(self, "Save share card", start, "PNG image (*.png)")
        if not path:
            self._eval("AW.exportDone('cancel')")
            return
        if not path.lower().endswith(".png"):
            path += ".png"
        ok = pm.save(path, "PNG")
        self._eval(f"AW.exportDone({json.dumps('saved' if ok else 'failed')})")

    def closeEvent(self, evt) -> None:
        global _current
        saveGeom(self, "anki_wrapped")
        try:
            self.web.cleanup()
        except Exception:
            pass
        if _current is self:
            _current = None
        super().closeEvent(evt)
