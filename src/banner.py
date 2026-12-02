from __future__ import annotations

import datetime as dt

from aqt import gui_hooks, mw


def _key(t: dt.date) -> str:
    return f"{t.year}-{t.month:02d}"


def _render(deck_browser, content) -> None:
    cfg = mw.addonManager.getConfig(__name__) or {}
    t = dt.date.today()
    if not cfg.get("monthly_banner", True) or t.day > 3 or cfg.get("banner_dismissed") == _key(t):
        return
    from .dialog import default_labels, ui_lang
    year, month = default_labels()
    yearly = t.month == 1
    label = year if yearly else month
    text = (f"Rekap <b>{label}</b> kamu sudah siap." if ui_lang() == "id" else f"Your <b>{label}</b> recap is ready.")
    btn = "Buka" if ui_lang() == "id" else "Open"
    mode = "year" if yearly else "month"
    content.tree = f"""
<div style="max-width:560px;margin:10px auto 14px;padding:10px 12px 10px 16px;border-radius:14px;
            background:#34D399;color:#15131F;border:2px solid #15131F;box-shadow:4px 4px 0 #15131F;
            display:flex;gap:12px;align-items:center;font-size:14px;text-align:left">
  <span style="flex:1">{text}</span>
  <button onclick="pycmd('anki_wrapped:open:{mode}');return false;"
          style="background:#15131F;color:#F3F1FB;border:0;border-radius:9px;padding:6px 14px;font-weight:700;cursor:pointer">{btn}</button>
  <a href="#" title="Dismiss" onclick="pycmd('anki_wrapped:dismiss');return false;"
     style="color:#15131F;text-decoration:none;font-size:18px;line-height:1">×</a>
</div>""" + content.tree


def mark_seen() -> None:
    cfg = mw.addonManager.getConfig(__name__) or {}
    key = _key(dt.date.today())
    if cfg.get("banner_dismissed") == key:
        return
    cfg["banner_dismissed"] = key
    mw.addonManager.writeConfig(__name__, cfg)
    if getattr(mw, "state", "") == "deckBrowser":
        mw.deckBrowser.refresh()


def _on_msg(handled, message, context):
    if not isinstance(message, str) or not message.startswith("anki_wrapped:"):
        return handled
    if message == "anki_wrapped:dismiss":
        mark_seen()
    elif message.startswith("anki_wrapped:open:"):
        from .dialog import open_wrapped
        open_wrapped(message.rsplit(":", 1)[-1])
    return (True, None)


def install() -> None:
    gui_hooks.deck_browser_will_render_content.append(_render)
    gui_hooks.webview_did_receive_js_message.append(_on_msg)
