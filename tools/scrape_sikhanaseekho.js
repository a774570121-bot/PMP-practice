// 抓取 sikhanaseekho.com 的 200 道公开 PMP 模拟题，输出为 App 题库格式
// 用法：node tools/scrape_sikhanaseekho.js <本地html路径或URL> <输出json路径>
const fs = require('fs');
const path = require('path');

const DOM = { people: 'P', process: 'R', biz: 'B' };
const AP = { agile: '敏捷', predictive: '预测型', hybrid: '混合' };

function strip(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?strong>/gi, '')
    .replace(/<\/?em>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&mdash;/g, '—')
    .replace(/\s+/g, ' ')
    .trim();
}

function parse(html) {
  const cards = html.split('<div class="ss-q-card"').slice(1);
  const out = [];
  cards.forEach((raw) => {
    const head = raw.slice(0, 400);
    const dAttr = /data-domain="([^"]+)"/.exec(head);
    const tAttr = /data-type="([^"]+)"/.exec(head);
    const qm = /<div class="ss-q-text">([\s\S]*?)<\/div>/.exec(raw);
    if (!qm) return;

    const opts = [];
    const optRe = /<div class="ss-option"[^>]*><span class="ss-opt-letter">([A-D])<\/span>([\s\S]*?)<\/div>/g;
    let m;
    while ((m = optRe.exec(raw)) !== null) opts.push(strip(m[2]));

    const em = /<div class="ss-explanation"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/.exec(raw);
    let expHtml = em ? em[1] : '';
    if (!expHtml) {
      const idx = raw.indexOf('ss-explanation');
      if (idx > -1) expHtml = raw.slice(idx, idx + 4000).split('</div>')[0];
    }
    const expText = strip(expHtml).replace(/^Explanation\s*/i, '');

    // 正确答案：解析开头的 “X is correct.”
    const cm = /^([A-D])\s+is\s+correct/i.exec(expText) || /([A-D])\s+is\s+correct/i.exec(expText);
    if (!cm || opts.length !== 4) return;

    const dom = DOM[(dAttr && dAttr[1]) || ''] || 'B';
    const ap = AP[(tAttr && tAttr[1]) || ''] || '混合';

    out.push({
      d: dom,
      ap: ap,
      t: { P: '人员（英文原题）', R: '过程（英文原题）', B: '业务环境（英文原题）' }[dom],
      lang: 'en',
      q: strip(qm[1]),
      o: opts,
      a: 'ABCD'.indexOf(cm[1]),
      e: expText,
      src: 'sikhanaseekho.com',
    });
  });
  return out;
}

function main() {
  const src = process.argv[2];
  const dst = process.argv[3];
  let html;
  if (/^https?:/i.test(src)) {
    throw new Error('请先用 curl 下载 HTML 到本地再解析');
  }
  html = fs.readFileSync(src, 'utf8');
  const items = parse(html);
  items.forEach((q, i) => { q.id = 'EN' + String(i + 1).padStart(3, '0'); });
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, JSON.stringify(items, null, 0), 'utf8');
  const byDom = items.reduce((a, q) => (a[q.d] = (a[q.d] || 0) + 1, a), {});
  console.log(`解析 ${items.length} 题 → ${dst}`);
  console.log('领域分布', byDom);
}

main();
