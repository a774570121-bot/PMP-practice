// 把英文题库整批翻译成中文（MyMemory 免费接口 + 本地缓存 + 术语校正）
// 用法：node tools/translate_zh.js <输出json路径> <源json...>
// 产物：{"EN001":{"q":"中文题干","o":["中文选项"...],"e":"中文解析"}}
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

const OUT = process.argv[2];
const SRCS = process.argv.slice(3);
const CACHE_FILE = path.join(__dirname, 'zh_cache.json');
const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
const CONCURRENCY = 3;
const SEP = ' ||| ';
const MAX_LEN = 460;

// 术语校正：机器翻译常见译法 → PMP 标准译法
const GLOSSARY = [
  [/利益相关者|利益相关方|利害关系人|相关利益者/g, '干系人'],
  [/待办事项列表|积压事项|待办列表项目/g, '待办列表'],
  [/产品所有者/g, '产品负责人'],
  [/敏捷教练/g, '敏捷教练'],
  [/冲刺评审|冲刺审查/g, '冲刺评审'],
  [/每日站立会议|每日站立会/g, '每日站会'],
  [/回顾会议|回顾会/g, '回顾会'],
  [/工作分解结构/g, '工作分解结构'],
  [/关键路径法/g, '关键路径法'],
  [/应急储备金/g, '应急储备'],
  [/管理储备金/g, '管理储备'],
  [/变更控制委员会/g, '变更控制委员会'],
  [/赞助人|赞助方/g, '发起人'],
  [/可交付物/g, '可交付成果'],
  [/范围蔓延/g, '范围蔓延'],
  [/挣值管理/g, '挣值管理'],
  [/计划价值/g, '计划价值'],
  [/实际成本/g, '实际成本'],
  [/进度绩效指数/g, '进度绩效指数'],
  [/成本绩效指数/g, '成本绩效指数'],
  [/质量保证/g, '质量保证'],
  [/验收标准/g, '验收标准'],
  [/风险登记册/g, '风险登记册'],
  [/干系人登记册/g, '干系人登记册'],
  [/项目章程/g, '项目章程'],
  [/里程碑/g, '里程碑'],
];

function post(s) {
  let t = s;
  for (const [re, to] of GLOSSARY) t = t.replace(re, to);
  return t.replace(/\s+/g, ' ').trim();
}

function hash(s) {
  return crypto.createHash('md5').update(s).digest('hex').slice(0, 16);
}

function http(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 20000 }, res => {
      let d = '';
      res.on('data', c => (d += c));
      res.on('end', () => resolve(d));
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function translate(text) {
  const key = hash(text);
  if (cache[key]) return cache[key];
  if (!text || !text.trim()) return '';
  for (let attempt = 0; attempt < 4; attempt++) {
    let raw = '';
    try {
      raw = await http('https://api.mymemory.translated.net/get?q=' +
        encodeURIComponent(text) + '&langpair=en%7Czh-CN');
    } catch (e) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    if (/"quotaFinished":\s*true/.test(raw) || /MYMEMORY WARNING|TOO MANY REQUESTS/i.test(raw)) {
      throw new Error('QUOTA_EXCEEDED');
    }
    const m = /"translatedText":"([\s\S]*?)"/.exec(raw);
    if (m) {
      let val;
      try { val = JSON.parse('"' + m[1] + '"'); } catch (e) { val = m[1]; }
      if (val && val.length) {
        cache[key] = val;
        return val;
      }
    }
    await sleep(800 * (attempt + 1));
  }
  return '';
}

async function pool(tasks, limit) {
  const results = new Array(tasks.length);
  let i = 0;
  async function worker() {
    while (i < tasks.length) {
      const idx = i++;
      results[idx] = await tasks[idx]();
      if (results[idx] === undefined) results[idx] = '';
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

function saveCache() {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache), 'utf8');
}

(async () => {
  const questions = [];
  for (const f of SRCS) {
    const arr = JSON.parse(fs.readFileSync(f, 'utf8'));
    arr.forEach(q => { if (q.lang === 'en') questions.push(q); });
  }
  console.log(`待译 ${questions.length} 道英文题，缓存已有 ${Object.keys(cache).length} 条`);

  const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

  for (let n = 0; n < questions.length; n++) {
    const q = questions[n];
    if (out[q.id] && out[q.id].q) continue;

    const optText = q.o.join(SEP);
    const optOne = optText.length <= MAX_LEN;
    const tasks = [() => translate(q.q)];
    if (optOne) tasks.push(() => translate(optText));
    else q.o.forEach((o, i) => tasks.push(() => translate(o)));
    tasks.push(() => translate(q.e));

    let res;
    try {
      res = await pool(tasks, CONCURRENCY);
    } catch (e) {
      console.error('中断：' + e.message);
      saveCache();
      fs.writeFileSync(OUT, JSON.stringify(out), 'utf8');
      console.error(`已保存 ${Object.keys(out).length} 题，可稍后重跑续译`);
      process.exit(2);
    }

    const zq = post(res[0]);
    let zo;
    if (optOne) zo = post(res[1]).split(/\s*\|\|\|\s*/).map(s => s.trim());
    else zo = q.o.map((_, i) => post(res[1 + i]));
    if (zo.length !== q.o.length) zo = q.o.map(() => ''); // 分隔符被吞，丢弃保底
    const ze = post(res[res.length - 1]);

    out[q.id] = { q: zq, o: zo, e: ze };
    if ((n + 1) % 20 === 0) {
      saveCache();
      fs.writeFileSync(OUT, JSON.stringify(out), 'utf8');
      console.log(`进度 ${n + 1}/${questions.length}`);
    }
  }

  saveCache();
  fs.writeFileSync(OUT, JSON.stringify(out), 'utf8');
  const filled = Object.values(out).filter(v => v.q && v.e).length;
  console.log(`完成：${filled} 题已译 → ${OUT}`);
})();
