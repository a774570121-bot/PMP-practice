import re, json, io, os, unicodedata

D = r"C:\Android\work\crawl\new"


def nfk(s):
    # 把 Kangxi Radicals / ⽂ 之类映射回正常汉字，并统一全角
    return unicodedata.normalize("NFKC", s)


# ---------- brollyacademy: Q1. 标题 / 题干 / A-D / Answer: X / Explanation ----------
def parse_brolly(path):
    lines = io.open(path, encoding="utf-8").read().split("\n")
    qs = []
    cur = None
    st = None
    for raw in lines:
        t = raw.strip()
        if not t:
            continue
        mq = re.match(r"^Q(\d{1,3})\.\s*(.*)$", t)
        mo = re.match(r"^([A-D])\.\s+(\S.*)$", t)
        ma = re.match(r"(?i)^Answer\s*:?\s*([A-D])?\s*$", t)
        me = re.match(r"(?i)^Explanation\s*:?\s*(.*)$", t)
        if mq:
            if cur:
                qs.append(cur)
            cur = {"n": int(mq.group(1)), "title": mq.group(2), "q": "", "o": [], "a": -1, "e": ""}
            st = "q"
            continue
        if cur is None:
            continue
        if ma:
            if ma.group(1):
                cur["a"] = "ABCD".index(ma.group(1))
            st = "await_ans"
            continue
        if st == "await_ans" and re.match(r"^[A-D]$", t):
            cur["a"] = "ABCD".index(t)
            st = None
            continue
        if me:
            cur["e"] = me.group(1)
            st = "e"
            continue
        if mo and len(cur["o"]) < 4 and st in ("q", "o"):
            cur["o"].append(mo.group(2))
            st = "o"
            continue
        if st == "q":
            cur["q"] += " " + t
        elif st == "o" and cur["o"]:
            cur["o"][-1] += " " + t
        elif st == "e":
            cur["e"] += " " + t
    if cur:
        qs.append(cur)
    out = []
    for q in qs:
        q["q"] = re.sub(r"\s+", " ", q["q"]).strip()
        q["e"] = re.sub(r"\s+", " ", q["e"]).strip()
        q["o"] = [re.sub(r"\s+", " ", x).strip() for x in q["o"]]
        if len(q["o"]) == 4 and q["a"] >= 0 and len(q["q"]) > 25:
            out.append({"id": f"BR{q['n']:03d}", "q": q["q"], "o": q["o"], "a": q["a"], "e": q["e"]})
    return out, len(qs)


# ---------- examundo: 中英双语，答案区在文末 ----------
CJK = re.compile(r"[\u4e00-\u9fff]")


def has_cjk(s):
    return bool(CJK.search(s))


def parse_ex(path):
    txt = nfk(io.open(path, encoding="utf-8").read())
    lines = [l.strip() for l in txt.split("\n")]
    # 答案区起点
    a0 = None
    for i, l in enumerate(lines):
        if l.startswith("答案与解析"):
            a0 = i
            break
    if not a0:
        return [], 0
    qpart, apart = lines[:a0], lines[a0:]

    # 题目区
    qs = []
    cur = None
    st = None
    for l in qpart:
        if not l:
            continue
        m = re.match(r"^(\d{1,3})\.$", l)
        if m:
            if cur:
                qs.append(cur)
            cur = {"n": int(m.group(1)), "zh": [], "en": [], "o": [], "a": -1, "e": ""}
            st = "stem"
            continue
        if cur is None:
            continue
        mo = re.match(r"^([A-D])\.\s*(.*)$", l)
        if mo and st == "stem" and len(cur["o"]) < 4:
            cur["o"].append([mo.group(2)])
            st = "opt"
            continue
        # 选项可能一行两个 "A. … B. …"
        if st == "opt" and re.match(r"^[A-D]\.", l):
            parts = re.split(r"\s+(?=[B-D]\.)", l)
            for p in parts:
                mp = re.match(r"^([A-D])\.\s*(.*)$", p)
                if mp and len(cur["o"]) < 4:
                    cur["o"].append([mp.group(2)])
            continue
        if st == "stem":
            (cur["zh"] if has_cjk(l) else cur["en"]).append(l)
        elif st == "opt" and cur["o"]:
            cur["o"][-1].append(l)
    if cur:
        qs.append(cur)

    # 答案区： "N." 换行 → 字母 → "· 中文解释"
    ans = {}
    i = 0
    while i < len(apart):
        m = re.match(r"^(\d{1,3})\.$", apart[i])
        if m and i + 2 < len(apart):
            n = int(m.group(1))
            letter = apart[i + 1].strip()
            if re.fullmatch(r"[A-D]", letter):
                exp = apart[i + 2].lstrip("· ").strip()
                ans[n] = {"a": "ABCD".index(letter), "e": exp}
                i += 3
                continue
        i += 1

    out = []
    for q in qs:
        q["a"] = ans.get(q["n"], {}).get("a", -1)
        q["e"] = ans.get(q["n"], {}).get("e", "")
        zh = re.sub(r"\s+", "", "".join(q["zh"]))
        en = re.sub(r"\s+", " ", " ".join(q["en"])).strip()
        opts = [re.sub(r"\s+", " ", " ".join(o)).strip() for o in q["o"]]
        if len(opts) != 4 or q["a"] < 0:
            continue
        if not zh or len(en) < 15:
            continue
        # 表格类题：题干/选项里含大量数字列，丢弃
        if len(re.findall(r"\b\d{2,}\b", en)) >= 3:
            continue
        if any(len(o) < 3 for o in opts):
            continue
        out.append({"id": f"EX{q['n']:03d}", "q": en, "o": opts, "a": q["a"], "e": q["e"], "zh": zh,
                    "zh_o": None})
    return out, len(qs)


if __name__ == "__main__":
    br, brn = parse_brolly(os.path.join(D, "brolly.txt"))
    print("brolly 抓到", brn, "有效", len(br))
    ex, exn = parse_ex(os.path.join(D, "ex_zh.txt"))
    print("examundo 抓到", exn, "有效", len(ex))
    json.dump({"BR": br, "EX": ex}, io.open(os.path.join(D, "parsed2.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    for q in br[:1]:
        print("BR样例:", q["id"], q["q"][:80], q["o"][q["a"]][:30])
    for q in ex[:2]:
        print("EX样例:", q["id"], q["q"][:70], "|zh:", q["zh"][:30], "|ans:", q["o"][q["a"]][:30])
