import re, json, os, io

D = r"C:\Android\work\crawl\new"

JUNK = [
    "This document may be freely printed", "out, contents and the copyright",
    "Visit www.oliverlehmann.com", "Feedback is welcome", "\u00a9 2007-2018",
    "http://www.tutorialspoint.com", "Copyright \u00a9 tutorialspoint.com",
    "PMP SAMPLE QUESTIONS", "BASED ON PMBOK 5TH EDITION",
    "In examination you will get each question",
    "it is recommended to verify these answers",
    "Certification Exams.", "them. This exam is just to give you an idea",
    "Here are 200 more objective type sample questions",
    "project-management-professional-handbook.pdf",
    "version at: www.oliverlehmann.com.",
]

def is_junk(s):
    t = s.strip()
    if not t:
        return True
    for j in JUNK:
        if j in t:
            return True
    if re.fullmatch(r"[\d\s\u00a9.]*", t):
        return True
    if t in ("Notes", "Questions", "Preface", "Contents Page"):
        return True
    return False


def clean_ol(s):
    # 去掉题干末尾的脚注序号，如 "charter? 2" / "…is called160"
    s = re.sub(r"[?\u2026.]?\s*\d{1,3}\s*$", lambda m: m.group(0).rstrip("0123456789 ").rstrip(), s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def parse_ts(path, tag):
    lines = io.open(path, encoding="utf-8").read().split("\n")
    qs = []
    cur = None
    field = None
    for raw in lines:
        line = raw.rstrip()
        if is_junk(line):
            continue
        t = line.strip()
        m = re.match(r"^(\d{1,3})\s{1,3}(\S.*)$", t)
        ma = re.match(r"(?i)^Answer\s*:\s*([A-D])", t)
        mh = re.match(r"(?i)^Hint\s*:\s*(.*)$", t)
        mo = re.match(r"^([1-4])\.\s+(\S.*)$", t)
        if ma:
            if cur:
                cur["a"] = "ABCD".index(ma.group(1).upper())
                field = None
            continue
        if mh:
            if cur:
                cur["e"] = (cur.get("e", "") + " " + mh.group(1)).strip()
                field = "e"
            continue
        if mo and cur is not None and len(cur["o"]) < 4:
            cur["o"].append(mo.group(2))
            field = "o"
            continue
        if m and (cur is None or len(cur["o"]) >= 2) and not mo:
            # 新题：编号 + 题干
            if cur:
                qs.append(cur)
            cur = {"id": f"{tag}{int(m.group(1)):03d}", "q": m.group(2), "o": [], "a": -1, "e": ""}
            field = "q"
            continue
        if cur is None:
            continue
        if field == "q":
            cur["q"] += " " + t
        elif field == "o":
            cur["o"][-1] += " " + t
        elif field == "e":
            cur["e"] += " " + t
    if cur:
        qs.append(cur)
    return qs


def parse_ol(path):
    lines = io.open(path, encoding="utf-8").read().split("\n")
    # 切分：题目区 / 答案区
    ans_start = None
    for i, l in enumerate(lines):
        if re.match(r"^\s*\d{1,3}\s*$", l) and i + 2 < len(lines) and re.match(r"(?i)^Answer\s*:\s*[1-4]", lines[i + 2].strip()):
            ans_start = i
            break
    if ans_start is None:
        for i, l in enumerate(lines):
            if re.match(r"(?i)^Answer\s*:\s*[1-4]\s*$", l.strip()):
                ans_start = max(0, i - 2)
                break
    qtxt = lines[:ans_start] if ans_start else lines

    qs = []
    cur = None
    field = None
    for raw in qtxt:
        line = raw.rstrip()
        if is_junk(line):
            continue
        t = line.strip()
        mo = re.match(r"^[o\u2022]\s+(\S.*)$", t)
        mq = re.match(r"^(\d{1,3})\.\s+(\S.*)$", t)
        if mo and cur is not None and len(cur["o"]) < 4:
            cur["o"].append(mo.group(1))
            field = "o"
            continue
        if mq:
            n = int(mq.group(1))
            if cur is None or n == int(cur["id"][2:]) + 1 or len(cur["o"]) >= 4:
                if cur:
                    qs.append(cur)
                cur = {"id": f"OL{n:03d}", "q": mq.group(2), "o": [], "a": -1, "e": ""}
                field = "q"
                continue
        if cur is None:
            continue
        if field == "q":
            cur["q"] += " " + t
        elif field == "o":
            cur["o"][-1] += " " + t

    # 答案解析（格式：题号 + 领域 同一行，下一行 Answer: N）
    ans = {}
    for i in range(ans_start or 0, len(lines)):
        t = lines[i].strip()
        m = re.match(r"(?i)^Answer\s*:\s*([1-4])\s*$", t)
        if m and i >= 1:
            mm = re.match(r"^(\d{1,3})\s+(.*)$", lines[i - 1].strip())
            if mm:
                ans[int(mm.group(1))] = {"a": int(m.group(1)) - 1, "dom": mm.group(2).strip()}
    for q in qs:
        n = int(q["id"][2:])
        if n in ans:
            q["a"] = ans[n]["a"]
            q["dom"] = ans[n]["dom"]
    # 补解析中的参考页码
    for i in range(ans_start or 0, len(lines)):
        t = lines[i].strip()
        if re.match(r"(?i)^References?[:]", t) and i >= 3:
            mm = re.match(r"^(\d{1,3})\s+(.*)$", lines[i - 1].strip())
            if mm:
                n = int(mm.group(1))
                for q in qs:
                    if q["id"] == f"OL{n:03d}" and not q["e"]:
                        ref = t
                        j = i + 1
                        while j < len(lines) and not re.match(r"^\s*\d{1,3}\s+\S", lines[j]) and len(ref) < 200:
                            if not is_junk(lines[j]):
                                ref += " " + lines[j].strip()
                            j += 1
                        q["e"] = ref
    for q in qs:
        q["q"] = clean_ol(q["q"])
        q["o"] = [re.sub(r"\s+", " ", x).strip() for x in q["o"]]
        if q["e"]:
            q["e"] = re.sub(r"\s+", " ", q["e"]).replace("Answer:", "").strip()
    return qs


out = {}
for tag, f in [("T2", "ts_set2.txt"), ("T3", "ts_set3.txt"), ("T4", "ts_set4.txt")]:
    qs = parse_ts(os.path.join(D, f), tag)
    out[tag] = qs
    ok = [q for q in qs if len(q["o"]) == 4 and q["a"] >= 0 and len(q["q"]) > 20]
    print(tag, "parsed", len(qs), "valid", len(ok))

ol = parse_ol(os.path.join(D, "ol_200.txt"))
out["OL"] = ol
ok = [q for q in ol if len(q["o"]) == 4 and q["a"] >= 0 and len(q["q"]) > 20]
print("OL parsed", len(ol), "valid", len(ok))

json.dump(out, io.open(os.path.join(D, "parsed.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for k in out:
    bad = [q["id"] for q in out[k] if len(q["o"]) != 4 or q["a"] < 0]
    print(k, "bad ids:", bad[:15], "count", len(bad))
