#!/bin/bash
# Makes the two PDFs for the KFL Final submission:
#   "KFL Final - Max Aulinger - Slides.pdf"  (from kfl-final.html)
#   "KFL Final - Max Aulinger - Speech.pdf"  (from kfl-final-speech.md)
# Run it again after you put the screenshots into img/kfl/.
#   bash kfl-make-pdf.sh

cd "$(dirname "$0")" || exit 1
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP="$(mktemp -d)"

# --- slides: every slide = one page, all steps shown ---
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --run-all-compositor-stages-before-draw \
  --virtual-time-budget=20000 \
  --print-to-pdf="$PWD/KFL Final - Max Aulinger - Slides.pdf" \
  "file://$PWD/kfl-final.html" 2>/dev/null

# --- speech: markdown -> simple printable HTML -> PDF (the ▸ click marks are left out) ---
node - "$PWD/kfl-final-speech.md" "$TMP/speech.html" <<'JS'
const fs = require("fs");
const [src, out] = process.argv.slice(2);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
const blocks = fs.readFileSync(src, "utf8")
  .split("\n").filter(l => !/^▸ = /.test(l)).map(l => l.replace(/▸\s*/g, "")).join("\n")
  .split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
const body = blocks.map(b => {
  if (b.startsWith("## ")) return "<h2>" + inline(b.slice(3)) + "</h2>";
  if (b.startsWith("# ")) return "<h1>" + inline(b.slice(2)) + "</h1>";
  if (b === "---") return "<hr>";
  return "<p>" + b.split("\n").map(inline).join("<br>") + "</p>";
}).join("\n");
fs.writeFileSync(out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>KFL Final - Max Aulinger - Speech</title>
<style>
  @page{size:A4;margin:22mm 22mm 20mm}
  body{font-family:Georgia,"Times New Roman",serif;font-size:12.5pt;line-height:1.55;color:#111}
  h1{font-family:"Helvetica Neue",Arial,sans-serif;font-size:19pt;margin:0 0 6pt}
  h2{font-family:"Helvetica Neue",Arial,sans-serif;font-size:10.5pt;letter-spacing:.04em;text-transform:uppercase;color:#7d1d16;margin:16pt 0 3pt;break-after:avoid}
  p{margin:0 0 7pt} hr{border:0;border-top:1px solid #bbb;margin:12pt 0 4pt}
</style></head><body>${body}</body></html>`);
JS

"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$PWD/KFL Final - Max Aulinger - Speech.pdf" \
  "file://$TMP/speech.html" 2>/dev/null

rm -rf "$TMP"
ls -la "KFL Final - Max Aulinger - "*.pdf
