import argparse
import json
import os
import shutil
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
SHARED = ("slides.js", "story.css", "music.js")
KEEP_USER_FILES = {"user_files/README.txt", "user_files/music/README.txt"}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--version", help="human_version to write into the packaged manifest")
    ap.add_argument("--out", default=os.path.join(ROOT, "dist", "anki_wrapped.ankiaddon"))
    args = ap.parse_args()

    for name in SHARED:
        shutil.copyfile(os.path.join(ROOT, "mockup", name), os.path.join(SRC, "web", name))

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    count = 0
    with zipfile.ZipFile(args.out, "w", zipfile.ZIP_DEFLATED) as z:
        for base, dirs, files in os.walk(SRC):
            dirs[:] = sorted(d for d in dirs if d != "__pycache__")
            for f in sorted(files):
                full = os.path.join(base, f)
                rel = os.path.relpath(full, SRC).replace(os.sep, "/")
                if rel == "meta.json" or rel.endswith(".pyc"):
                    continue
                if rel.startswith("user_files/") and rel not in KEEP_USER_FILES:
                    continue
                if rel == "manifest.json" and args.version:
                    with open(full, encoding="utf-8") as fh:
                        manifest = json.load(fh)
                    manifest["human_version"] = args.version
                    z.writestr(rel, json.dumps(manifest, indent=4) + "\n")
                else:
                    z.write(full, rel)
                count += 1
    print(f"{args.out}  ({count} files, {os.path.getsize(args.out) // 1024} KB)")


if __name__ == "__main__":
    main()
