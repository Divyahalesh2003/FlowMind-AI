import re
import sys

# Set stdout to UTF-8 to avoid encoding errors on Windows
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        pass

filepath = "c:/Users/Admin/project01/frontend/src/pages/CanvasPage.tsx"
with open(filepath, "r", encoding="utf-8") as f:
    lines = f.readlines()

search_terms = ["onGenerate", "execute", "generate", "LayoutSelector", "layoutType", "explain", "iterate", "generateAIFlowchart"]

print("Search results:")
for i, line in enumerate(lines):
    for term in search_terms:
        if term in line:
            # clean non-ascii for safe printing if reconfigure didn't work
            safe_line = line.strip()[:120].encode('ascii', 'replace').decode('ascii')
            print(f"Line {i+1}: {safe_line}")
            break
