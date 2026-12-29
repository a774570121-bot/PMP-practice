import json, io, os, re
from collections import defaultdict

BANK = r"C:\Users\dd\Doubao\chats\2026-12-26\new-chat\PMP刷题\app\src\main\assets\www\data"
D = r"C:\Android\work\crawl\new"

def norm(s):
    s = (s or "").lower()
    s = re.sub(r"[\u2018\u2019\u201c\u201d]", "'", s)
    s = re.sub(r"[^a-z0-9\u4e00-\u9fa5]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def toks(s):
    return set(norm(s).split())

def jac(a, b):
    return len(a & b) / len(a | b) if a and b else 0.0

# ---------- 旧库基线 ----------
base = []
for f in ["bank_p.json", "bank_r1.json", "bank_r2.json", "bank_b.json", "bank_en.json", "bank_sg.json", "bank_pp.json"]:
    for q in json.load(io.open(os.path.join(BANK, f), encoding="utf-8")):
        base.append({"id": q["id"], "n": norm(q["q"]), "t": toks(q["q"])})
base_exact = {b["n"]: b["id"] for b in base}
bucket = defaultdict(list)
for b in base:
    bucket[" ".join(b["n"].split(" ")[:5])].append(b)

def dup(q):
    n = norm(q["q"])
    if n in base_exact:
        return base_exact[n]
    t = toks(q["q"])
    for b in bucket.get(" ".join(n.split(" ")[:5]), []):
        if jac(t, b["t"]) >= 0.88:
            return b["id"]
    return None

# ---------- 领域/主题分类 ----------
B_KW = ["compliance", "regulation", "regulatory", "governance", "business case", "business value",
        "benefit", "strategy", "strategic", "organizational change", "ethics", "code of conduct",
        "external environment", "market", "organizational culture", "pmo", "portfolio"]
P_KW = ["conflict", "stakeholder", "team", "motivat", "coach", "leadership", "leader", "negotiat",
        "communication", "communicat", "training", "mentor", "recognition", "empower", "virtual team",
        "ground rules", "performance review", "resource", "personnel", "staff", "confront"]
TOPIC = [
    ("风险", ["risk"]), ("质量", ["quality", "defect", "inspection", "audit"]),
    ("采购与合同", ["procurement", "contract", "vendor", "supplier", "bid", "seller", "make-or-buy"]),
    ("进度", ["schedule", "critical path", "milestone", "float", "activity duration", "gantt"]),
    ("成本与挣值", ["cost", "budget", "earned value", "cpi", "spi", "variance", "funding", "estimate"]),
    ("范围与需求", ["scope", "wbs", "requirement", "deliverable", "work breakdown"]),
    ("干系人与沟通", ["stakeholder", "communication", "report", "meeting", "presentation"]),
    ("团队与冲突", ["conflict", "team", "motivat", "coach", "leadership", "training", "resource"]),
    ("变更管理", ["change request", "change control", "change log", "integrated change"]),
    ("整合与章程", ["charter", "project management plan", "integration", "lessons learned", "closure"]),
    ("敏捷实践", ["agile", "scrum", "sprint", "kanban", "iteration", "backlog", "retrospective"]),
]

def classify(q):
    s = (q["q"] + " " + " ".join(q["o"])).lower()
    if any(k in s for k in B_KW):
        d = "B"
    elif any(k in s for k in P_KW):
        d = "P"
    else:
        d = "R"
    t = "项目管理"
    for name, kws in TOPIC:
        if any(k in s for k in kws):
            t = name
            break
    if any(k in s for k in ["agile", "scrum", "sprint", "kanban", "iteration"]):
        ap = "敏捷"
    elif "hybrid" in s:
        ap = "混合"
    else:
        ap = "预测"
    return d, t, ap

# ---------- 清洗 ----------
def clean_q(q):
    q["q"] = re.sub(r"\s+", " ", q["q"]).strip()
    q["o"] = [re.sub(r"\s+", " ", o).strip() for o in q["o"]]
    e = re.sub(r"\s+", " ", q.get("e") or "").strip()
    e = re.sub(r"^References?\s*:\s*", "", e, flags=re.I)
    e = re.sub(r"^Reference\s*:\s*", "", e, flags=re.I)
    q["e"] = e
    return q

def suspicious(q):
    q_ = q["q"]
    if len(q_) < 25 or len(q_) > 700:
        return "长度"
    if any(len(o) < 3 or len(o) > 400 for o in q["o"]):
        return "选项长度"
    if re.search(r"\bo\s+[A-Z]", q_):
        return "混入选项符"
    if len(re.findall(r"\b\d{1,3}\b", q_)) >= 6:
        return "数字表格"
    if re.search(r"(\.\.\.|…)\s*$", q_):
        return "截断"
    if not re.match(r"^[A-Z(\"']", q_):
        return "首字母"
    if len(set(norm(q_).split(" "))) < 6:
        return "词数不足"
    return None

raw = json.load(io.open(os.path.join(D, "parsed.json"), encoding="utf-8"))
raw2 = json.load(io.open(os.path.join(D, "parsed2.json"), encoding="utf-8"))

groups = {"TS": raw["T2"] + raw["T3"] + raw["T4"], "OL": raw["OL"], "BR": raw2["BR"]}
stats = {}
out = {}
added = []
for g, items in groups.items():
    keep = []
    st = defaultdict(int)
    for q in items:
        q = clean_q(dict(q))
        st["原始"] += 1
        if len(q["o"]) != 4 or q["a"] < 0:
            st["结构不全"] += 1
            continue
        sp = suspicious(q)
        if sp:
            st["可疑:" + sp] += 1
            continue
        h = dup(q)
        if h:
            st["重复"] += 1
            continue
        clash = next((a for a in added if jac(toks(a["q"]), toks(q["q"])) >= 0.88), None)
        if clash:
            st["组内重复"] += 1
            continue
        d, t, ap = classify(q)
        q2 = {"id": q["id"], "d": d, "t": t, "ap": ap, "lang": "en",
              "q": q["q"], "o": q["o"], "a": q["a"], "e": q["e"] or "（原题未提供解析，请对照 PMBOK 相关章节理解。）"}
        keep.append(q2)
        added.append(q2)
    out[g] = keep
    stats[g] = dict(st)
    print(g, "入库", len(keep), dict(st))

json.dump(out["TS"], io.open(os.path.join(BANK, "bank_ts.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(out["OL"], io.open(os.path.join(BANK, "bank_ol.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(out["BR"], io.open(os.path.join(BANK, "bank_br.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)

tot = sum(len(v) for v in out.values())
print("新增合计", tot, "→ 题库总量", 887 + tot)
dc = defaultdict(int)
for g in out:
    for q in out[g]:
        dc[q["d"]] += 1
print("领域分布", dict(dc))
tc = defaultdict(int)
for g in out:
    for q in out[g]:
        tc[q["t"]] += 1
print("主题分布", dict(tc))
