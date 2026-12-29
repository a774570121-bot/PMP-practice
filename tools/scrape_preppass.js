// 抓取 preppass.org 的 PMP 免费题库（407 题，带答案与解析）
// 用法：node tools/scrape_preppass.js <输出json路径> <页面html...>
const fs = require('fs');
const path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');

const DOM = { People: 'P', Process: 'R', 'Business Environment': 'B' };

function clean(s) {
  return (s || '').replace(/\s+/g, ' ').replace(/^[a-dA-D][\.\)]\s*/, '').trim();
}

function parsePage(html, out, seen) {
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  const cards = doc.querySelectorAll('div.rounded-2xl');
  cards.forEach(card => {
    const label = card.querySelector('div.uppercase');
    const qp = card.querySelector('p.font-medium');
    const ul = card.querySelector('ul');
    if (!label || !qp || !ul) return;

    const domain = clean(label.textContent);
    const q = clean(qp.textContent).replace(/&#x27;/g, "'");
    const lis = Array.from(ul.querySelectorAll('li'));
    if (lis.length !== 4) return;

    const opts = [], correct = [];
    lis.forEach((li, i) => {
      const spans = li.querySelectorAll('span');
      const text = clean(spans[spans.length - (li.querySelector('span.ml-auto') ? 2 : 1)]?.textContent);
      opts.push(text);
      const isRight = li.querySelector('span.ml-auto') !== null || /bg-green-50/.test(li.className);
      if (isRight) correct.push(i);
    });

    let exp = '';
    const ps = Array.from(card.querySelectorAll('p'));
    for (const p of ps) {
      if (p === qp) continue;
      const t = clean(p.textContent);
      if (t.length > 20) exp += (exp ? ' ' : '') + t;
    }

    if (!q || opts.some(o => !o) || correct.length !== 1) return;
    const key = q.slice(0, 80).toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    out.push({
      d: DOM[domain] || 'B',
      t: domain || 'PMP',
      ap: '混合',
      lang: 'en',
      q: q,
      o: opts,
      a: correct[0],
      e: exp || 'No explanation provided.',
      src: 'preppass.org',
    });
  });
}

const dst = process.argv[2];
const files = process.argv.slice(3);
const out = [], seen = new Set();
files.forEach(f => parsePage(fs.readFileSync(f, 'utf8'), out, seen));
out.forEach((q, i) => { q.id = 'PP' + String(i + 1).padStart(3, '0'); });

fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.writeFileSync(dst, JSON.stringify(out, null, 0), 'utf8');

const byDom = {};
out.forEach(q => { byDom[q.d] = (byDom[q.d] || 0) + 1; });
const noExp = out.filter(q => !q.e || q.e.length < 20).length;
console.log(`解析 ${out.length} 题 → ${dst}`);
console.log('领域', byDom, '| 缺解析', noExp);
if (out[0]) console.log('首题', JSON.stringify(out[0]).slice(0, 320));
