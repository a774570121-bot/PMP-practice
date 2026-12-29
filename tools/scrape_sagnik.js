// 抓取 sagnikbhattacharya.com 的 180 道免费 PMP 题（2026 ECO 权重，逐选项解析）
// 用法：node tools/scrape_sagnik.js <本地html路径> <输出json路径>
const fs = require('fs');
const path = require('path');

const DOM = { People: 'P', Process: 'R', 'Business Environment': 'B' };
const AP = { Agile: '敏捷', Predictive: '预测型', Hybrid: '混合' };

function strip(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseWhy(section) {
  const out = [];
  const re = /<li><strong>([A-E])\.?<\/strong>([\s\S]*?)<\/li>/g;
  let m;
  while ((m = re.exec(section)) !== null) out.push({ k: m[1], t: strip(m[2]) });
  return out;
}

function parse(html) {
  const arts = html.match(/<article class="pmp-question"[\s\S]*?<\/article>/g) || [];
  const out = [];
  for (const raw of arts) {
    const aid = /id="pmp(\d+)"/.exec(raw);
    const cor = /data-correct="([A-E,]+)"/.exec(raw);
    const dom = /data-domain="([^"]+)"/.exec(raw);
    const h3 = /<h3>([\s\S]*?)<\/h3>/.exec(raw);
    if (!aid || !cor || !h3) continue;

    const meta = /<div class="pmp-question__meta">([\s\S]*?)<\/div>/.exec(raw);
    const spans = meta ? (meta[1].match(/<span>([^<]*)<\/span>/g) || []).map(s => strip(s)) : [];
    const task = spans[3] || '';
    const ap = AP[spans[5]] || '混合';
    const type = spans[6] || '';

    const opts = [];
    const optRe = /<label class="pmp-option" data-letter="([A-E])">[\s\S]*?<span class="pmp-option__letter">[A-E]<\/span><span>([\s\S]*?)<\/span><\/label>/g;
    let m;
    while ((m = optRe.exec(raw)) !== null) opts.push(strip(m[2]));

    const letters = cor[1].split(',').map(s => s.trim()).filter(Boolean);
    if (opts.length < 4 || !letters.length) continue;

    // 解析：正确项理由 + 其余选项为何较弱
    const idxRight = raw.indexOf('Why these are right');
    const idxWeak = raw.indexOf('Why the other options are weaker');
    const rightPart = idxRight > -1 ? raw.slice(idxRight, idxWeak > -1 ? idxWeak : undefined) : '';
    const weakPart = idxWeak > -1 ? raw.slice(idxWeak) : '';
    const rightWhy = parseWhy(rightPart);
    const weakWhy = parseWhy(weakPart);

    const q = strip(h3[1]).replace(/^\d+\.\s*/, '');
    const parts = [];
    if (rightWhy.length) parts.push('Correct: ' + rightWhy.map(x => x.k + '. ' + x.t).join(' '));
    if (weakWhy.length) parts.push('Weaker: ' + weakWhy.map(x => x.k + '. ' + x.t).join(' '));
    const e = parts.join(' | ') || 'No explanation provided.';

    const d = DOM[(dom && dom[1]) || ''] || 'B';
    const aIdx = letters.map(L => 'ABCDE'.indexOf(L));
    out.push({
      id: 'SG' + String(parseInt(aid[1], 10)).padStart(3, '0'),
      d: d,
      t: task || 'PMP',
      ap: ap,
      lang: 'en',
      q: q,
      o: opts,
      a: aIdx.length > 1 ? aIdx : aIdx[0],
      e: e,
      src: 'sagnikbhattacharya.com',
      type: type,
    });
  }
  return out;
}

const src = process.argv[2], dst = process.argv[3];
const items = parse(fs.readFileSync(src, 'utf8'));
fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.writeFileSync(dst, JSON.stringify(items, null, 0), 'utf8');

const byDom = {}, byType = {};
let multi = 0;
items.forEach(q => {
  byDom[q.d] = (byDom[q.d] || 0) + 1;
  byType[q.type || '?'] = (byType[q.type || '?'] || 0) + 1;
  if (Array.isArray(q.a)) multi++;
});
console.log(`解析 ${items.length} 题 → ${dst}`);
console.log('领域', byDom, '| 多选', multi);
console.log('题型', byType);
console.log('首题', JSON.stringify(items[0]).slice(0, 300));
