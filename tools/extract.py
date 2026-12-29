import sys, os, io
from pypdf import PdfReader

D = r"C:\Android\work\crawl\new"
for f in ["ts_set2.pdf", "ts_set3.pdf", "ts_set4.pdf", "ol_200.pdf"]:
    p = os.path.join(D, f)
    try:
        r = PdfReader(p)
        parts = []
        for pg in r.pages:
            try:
                parts.append(pg.extract_text() or "")
            except Exception as e:
                parts.append("")
        txt = "\n".join(parts)
        out = os.path.join(D, f.replace(".pdf", ".txt"))
        with io.open(out, "w", encoding="utf-8") as fh:
            fh.write(txt)
        print(f, "pages", len(r.pages), "chars", len(txt), "->", out)
    except Exception as e:
        print(f, "FAIL", e)
