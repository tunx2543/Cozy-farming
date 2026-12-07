#!/usr/bin/env python3
"""Force the generated Capacitor Android MainActivity into landscape mode."""
from pathlib import Path
import re
import sys

manifest = Path("android/app/src/main/AndroidManifest.xml")
if not manifest.is_file():
    print(f"Android manifest not found: {manifest}", file=sys.stderr)
    sys.exit(1)

source = manifest.read_text(encoding="utf-8")
pattern = re.compile(r'<activity\\b(?=[^>]*android:name="\\.MainActivity")[^>]*>', re.DOTALL)
match = pattern.search(source)
if not match:
    print("Could not locate the Capacitor .MainActivity declaration.", file=sys.stderr)
    sys.exit(1)

tag = match.group(0)
if re.search(r'android:screenOrientation="[^"]+"', tag):
    updated_tag = re.sub(r'android:screenOrientation="[^"]+"', 'android:screenOrientation="landscape"', tag)
else:
    updated_tag = tag[:-1] + ' android:screenOrientation="landscape">'

manifest.write_text(source[:match.start()] + updated_tag + source[match.end():], encoding="utf-8")
print("Android MainActivity locked to landscape.")
