from aqt import gui_hooks, mw
from aqt.qt import QAction, QKeySequence, QMenu

from . import banner
from .dialog import close_current, default_labels, open_wrapped

mw.addonManager.setWebExports(__name__, r"(web|user_files/music)/.*\.(html|js|css|woff2|png|svg|mp3|ogg|wav|m4a)")


def _setup_menu() -> None:
    cfg = mw.addonManager.getConfig(__name__) or {}
    menu = QMenu("Anki Wrapped", mw)
    yearly = QAction(mw)
    monthly = QAction(mw)
    settings = QAction("Profile && settings…", mw)
    shortcut = cfg.get("shortcut") or ""
    if shortcut:
        yearly.setShortcut(QKeySequence(shortcut))
    yearly.triggered.connect(lambda: open_wrapped("year"))
    monthly.triggered.connect(lambda: open_wrapped("month"))
    settings.triggered.connect(lambda: open_wrapped(None))
    menu.addAction(yearly)
    menu.addAction(monthly)
    menu.addSeparator()
    menu.addAction(settings)

    def refresh_labels() -> None:
        y, m = default_labels()
        yearly.setText(f"Yearly Wrapped · {y}")
        monthly.setText(f"Monthly Wrapped · {m}")

    refresh_labels()
    menu.aboutToShow.connect(refresh_labels)
    mw.form.menuTools.addSeparator()
    mw.form.menuTools.addMenu(menu)
    mw._anki_wrapped_menu = menu


_setup_menu()
banner.install()
gui_hooks.profile_will_close.append(close_current)
