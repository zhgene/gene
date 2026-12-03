/**
 * data/competitions.json  ->  data/competitions.js
 *
 * 数据维护流程：
 *   1. 编辑 data/competitions.json（唯一数据源）
 *   2. 运行 node scripts/build-data.mjs
 *   3. 提交 / 重新部署
 *
 * 脚本会顺带做完整性检查（字段缺失、ID 重复、URL 格式），并把统计信息写入 meta，
 * 前端据此显示首屏数字与筛选计数。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const jsonPath = join(root, 'data', 'competitions.json');
const jsPath = join(root, 'data', 'competitions.js');

const raw = JSON.parse(readFileSync(jsonPath, 'utf8'));
const items = Array.isArray(raw) ? raw : raw.items || [];
const meta = Array.isArray(raw) ? {} : raw.meta || {};

if (!items.length) {
  console.error('× data/competitions.json 中没有 items，已中止。');
  process.exit(1);
}

/* ---------- 校验 ---------- */
const problems = [];
const seen = new Set();
const REQUIRED = ['id', 'no', 'name', 'cls', 'level', 'subject'];

items.forEach((it, i) => {
  REQUIRED.forEach((k) => {
    if (it[k] == null || it[k] === '') problems.push(`第 ${i + 1} 条缺少字段 ${k}：${it.name || '(无名称)'}`);
  });
  if (seen.has(it.id)) problems.push(`ID 重复：${it.id}（${it.name}）`);
  seen.add(it.id);
  if (it.officialUrl && !/^https?:\/\/[^\s]+$/.test(it.officialUrl)) {
    problems.push(`官方网址格式可疑：${it.name} -> ${it.officialUrl}`);
  }
  if (it.cls && !['A', 'B', 'C'].includes(it.cls)) {
    problems.push(`竞赛类别只能是 A/B/C：${it.name} -> ${it.cls}`);
  }
});

/* ---------- 统计 ---------- */
const countBy = (fn) => {
  const out = {};
  items.forEach((it) => {
    const k = fn(it);
    if (k == null) return;
    out[k] = (out[k] || 0) + 1;
  });
  return out;
};

const clsCounts = countBy((it) => it.cls);
const levelCounts = {};
['国家级', '省级', '国际级'].forEach((lv) => {
  levelCounts[lv] = items.filter((it) => String(it.level || '').includes(lv)).length;
});

const nextMeta = {
  title: meta.title || '中南林业科技大学学科竞赛目录',
  source: meta.source || '《中南林业科技大学学科竞赛目录》（附表2）',
  sourceNote: meta.sourceNote || '',
  generatedAt: meta.generatedAt || new Date().toISOString().slice(0, 10),
  total: items.length,
  clsCounts,
  levelCounts,
  withUrl: items.filter((it) => it.officialUrl).length,
  withHint: items.filter((it) => it.regHint).length,
  subjects: Object.entries(countBy((it) => it.subject))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
    .map(([name, count]) => ({ name, count })),
};

const banner = `/* 本文件由 scripts/build-data.mjs 自动生成，请勿手工编辑。
   修改数据请编辑 data/competitions.json 后运行：node scripts/build-data.mjs */\n`;
const body =
  'window.DATA_META = ' + JSON.stringify(nextMeta, null, 1) + ';\n' +
  'window.COMPETITIONS = ' + JSON.stringify(items, null, 1) + ';\n';

writeFileSync(jsPath, banner + body, 'utf8');

/* ---------- 报告 ---------- */
console.log(`✓ 已生成 data/competitions.js`);
console.log(`  赛事 ${items.length} 项 · A类 ${clsCounts.A || 0} · 国家级 ${levelCounts['国家级']} · 官网 ${nextMeta.withUrl} · 参考时间 ${nextMeta.withHint}`);
if (problems.length) {
  console.warn(`\n! 发现 ${problems.length} 处需要留意的地方：`);
  problems.slice(0, 30).forEach((p) => console.warn('  - ' + p));
  if (problems.length > 30) console.warn(`  … 其余 ${problems.length - 30} 条省略`);
} else {
  console.log('  校验通过：字段完整、ID 唯一、网址格式正常。');
}
