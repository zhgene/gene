/* ============================================================
   学科竞赛导航 · 应用逻辑（原生 JS，无构建步骤）
   数据来自 window.COMPETITIONS（data/competitions.js）
   ============================================================ */
(function () {
  'use strict';

  var ITEMS = window.COMPETITIONS || [];
  var META = window.DATA_META || {};
  var LS_FAV = 'cn.nav.fav.v1';
  var LS_VIEW = 'cn.nav.view.v1';

  var CLS_LABEL = { A: 'A类赛事', B: 'B类赛事', C: 'C类赛事' };
  var LEVELS = ['国家级', '省级', '国际级'];
  var GRADE_NOTE = '名录未单列“等级”列';

  /* ---------------- 工具 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function tokens() {
    return state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  }
  function hl(text, tk) {
    var out = esc(text);
    tk.forEach(function (t) {
      if (!t) return;
      try { out = out.replace(new RegExp('(' + escRe(esc(t)) + ')', 'gi'), '<mark>$1</mark>'); } catch (e) { }
    });
    return out;
  }

  /* 把“1月-6月 / 3月起 / 4月”解析为月份集合 */
  function monthsOf(hint) {
    if (!hint) return null;
    var nums = [], m, re = /(\d{1,2})\s*月/g;
    while ((m = re.exec(hint)) !== null) nums.push(parseInt(m[1], 10));
    if (!nums.length) return null;
    var set = {};
    if (/起\s*$/.test(hint.trim()) && nums.length === 1) {
      for (var i = nums[0]; i <= 12; i++) set[i] = 1;
    } else if (nums.length >= 2) {
      for (var j = nums[0]; j <= nums[1]; j++) set[j] = 1;
    } else {
      set[nums[0]] = 1;
    }
    return set;
  }

  function levelsOf(item) {
    return String(item.level || '').split('/');
  }

  /* ---------------- 状态 ---------------- */
  var state = {
    q: '',
    cls: {},
    level: {},
    subject: {},
    grade: {},
    regMonth: '',
    contestMonth: '',
    sort: 'no',
    view: localStorage.getItem(LS_VIEW) || 'grid'
  };
  var fav = {};
  try { (JSON.parse(localStorage.getItem(LS_FAV) || '[]') || []).forEach(function (id) { fav[id] = 1; }); } catch (e) { }
  var compare = [];

  function saveFav() { try { localStorage.setItem(LS_FAV, JSON.stringify(Object.keys(fav))); } catch (e) { } }

  function activeCount() {
    var n = 0;
    ['cls', 'level', 'subject', 'grade'].forEach(function (k) { n += Object.keys(state[k]).length; });
    if (state.regMonth) n++;
    if (state.contestMonth) n++;
    return n;
  }

  /* ---------------- 过滤 ---------------- */
  function match(item) {
    var tk = tokens();
    if (tk.length) {
      var hay = [item.name, item.alias, item.subject, item.clsLabel, item.level, item.note, 'No.' + item.no, String(item.no)]
        .join(' ').toLowerCase();
      for (var i = 0; i < tk.length; i++) if (hay.indexOf(tk[i]) === -1) return false;
    }
    if (Object.keys(state.cls).length && !state.cls[item.cls]) return false;
    if (Object.keys(state.level).length) {
      var lv = levelsOf(item), ok = false;
      lv.forEach(function (x) { if (state.level[x]) ok = true; });
      if (!ok) return false;
    }
    if (Object.keys(state.subject).length && !state.subject[item.subject]) return false;
    if (Object.keys(state.grade).length) {
      var g = item.grade || '待补充';
      if (!state.grade[g]) return false;
    }
    if (state.regMonth) {
      if (state.regMonth === 'none') { if (item.regHint) return false; }
      else {
        var rm = monthsOf(item.regHint);
        if (!rm || !rm[state.regMonth]) return false;
      }
    }
    if (state.contestMonth) {
      if (state.contestMonth === 'none') { if (item.contestHint) return false; }
      else {
        var cm = monthsOf(item.contestHint);
        if (!cm || !cm[state.contestMonth]) return false;
      }
    }
    return true;
  }

  function filtered() {
    var arr = ITEMS.filter(match);
    var by = state.sort;
    arr.sort(function (a, b) {
      if (by === 'name') return a.name.localeCompare(b.name, 'zh-CN');
      if (by === 'cls') return (a.cls === b.cls ? a.no - b.no : a.cls.localeCompare(b.cls));
      if (by === 'subject') return (a.subject === b.subject ? a.no - b.no : a.subject.localeCompare(b.subject, 'zh-CN'));
      return a.no - b.no;
    });
    return arr;
  }

  /* ---------------- 组件 ---------------- */
  function clsTag(item) {
    var k = 'tag-' + String(item.cls).toLowerCase();
    return '<span class="tag ' + k + '">' + esc(item.clsLabel) + '</span>';
  }
  function levelTag(item) {
    return '<span class="tag tag-lv">' + esc(item.level) + '</span>';
  }
  function timeText(item, key) {
    var v = item[key];
    return v ? esc(v) : '<span class="todo">待补充</span>';
  }

  function card(item, tk) {
    var isFav = !!fav[item.id];
    var inCmp = compare.indexOf(item.id) > -1;
    var hint = item.regHint
      ? esc(item.regHint) + ' <span class="todo">参考</span>'
      : '<span class="todo">待补充</span>';
    return '' +
      '<article class="card" data-id="' + esc(item.id) + '">' +
        '<div class="card-top">' +
          '<span class="card-no">No.' + String(item.no).padStart(3, '0') + '</span>' +
          '<span class="tags" style="margin-left:auto">' + clsTag(item) + levelTag(item) + '</span>' +
        '</div>' +
        '<h3 class="card-name"><a href="#/c/' + esc(item.id) + '">' + hl(item.name, tk) + '</a></h3>' +
        (item.alias ? '<p class="card-alias">原名：' + hl(item.alias, tk) + '</p>' : '') +
        '<div class="tags"><span class="tag tag-sb">' + esc(item.subject) + '</span>' +
          (item.tags && item.tags.length ? '<span class="tag tag-sx">' + esc(item.tags.join(' · ')) + '</span>' : '') +
        '</div>' +
        '<dl class="card-meta">' +
          '<dt>报名时间</dt><dd>' + hint + '</dd>' +
          '<dt>比赛时间</dt><dd>' + timeText(item, 'contestHint') + '</dd>' +
        '</dl>' +
        '<div class="card-foot">' +
          '<a class="btn btn-sm" href="#/c/' + esc(item.id) + '">查看详情</a>' +
          '<button class="icon-action' + (inCmp ? ' is-on' : '') + '" data-act="cmp" data-id="' + esc(item.id) + '" title="加入对比" aria-label="加入对比" aria-pressed="' + inCmp + '">' +
            '<svg viewBox="0 0 20 20" fill="none"><path d="M4 4v10a2 2 0 0 0 2 2h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8 4v6a2 2 0 0 0 2 2h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
          '</button>' +
          '<button class="icon-action' + (isFav ? ' is-on' : '') + '" data-act="fav" data-id="' + esc(item.id) + '" title="收藏" aria-label="收藏" aria-pressed="' + isFav + '">' +
            '<svg viewBox="0 0 20 20" fill="none"><path d="M10 2.8l2.3 4.7 5.2.7-3.8 3.7.9 5.1L10 14.6 5.4 17l.9-5.1L2.5 8.2l5.2-.7L10 2.8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>' +
          '</button>' +
          (item.officialUrl
            ? '<a class="icon-action" href="' + esc(item.officialUrl) + '" target="_blank" rel="noopener noreferrer nofollow" title="打开官网" aria-label="打开官网">' +
                '<svg viewBox="0 0 20 20" fill="none"><path d="M8 4H4.8A1.8 1.8 0 0 0 3 5.8v9.4A1.8 1.8 0 0 0 4.8 17h9.4a1.8 1.8 0 0 0 1.8-1.8V12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M11 3h6v6M17 3l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              '</a>'
            : '') +
        '</div>' +
      '</article>';
  }

  function row(item, tk) {
    return '<tr data-id="' + esc(item.id) + '">' +
      '<td class="mono" style="font-family:var(--mono);color:var(--ink-3)">' + item.no + '</td>' +
      '<td class="tname"><a href="#/c/' + esc(item.id) + '">' + hl(item.name, tk) + '</a></td>' +
      '<td>' + esc(item.clsLabel) + '</td>' +
      '<td>' + esc(item.subject) + '</td>' +
      '<td>' + esc(item.level) + '</td>' +
      '<td>' + (item.regHint ? esc(item.regHint) : '<span class="todo">待补充</span>') + '</td>' +
      '<td>' + (item.officialUrl
        ? '<a class="tlink" href="' + esc(item.officialUrl) + '" target="_blank" rel="noopener noreferrer nofollow">官网 ↗</a>'
        : '<span class="todo">待补充</span>') + '</td>' +
      '</tr>';
  }

  /* ---------------- 筛选面板 ---------------- */
  function chip(group, value, label, count) {
    var on = !!state[group][value];
    return '<button type="button" class="chip" data-group="' + group + '" data-value="' + esc(value) + '" aria-pressed="' + on + '">' +
      esc(label) + (count != null ? '<i class="n">' + count + '</i>' : '') + '</button>';
  }

  function countBy(fn) {
    var c = {};
    ITEMS.forEach(function (i) { var k = fn(i); if (k == null) return; c[k] = (c[k] || 0) + 1; });
    return c;
  }

  function renderFilters() {
    var byLevel = {};
    ITEMS.forEach(function (i) { levelsOf(i).forEach(function (l) { byLevel[l] = (byLevel[l] || 0) + 1; }); });
    var bySubject = countBy(function (i) { return i.subject; });
    var subjects = (META.subjects || []).map(function (s) { return s.name; });

    var html = '';

    html += '<div class="fgroup"><h3>竞赛类别</h3><div class="chips">' +
      ['A', 'B', 'C'].map(function (k) { return chip('cls', k, CLS_LABEL[k], (META.clsCounts || {})[k] || 0); }).join('') +
      '</div></div>';

    html += '<div class="fgroup"><h3>赛事级别</h3><div class="chips">' +
      LEVELS.map(function (l) { return chip('level', l, l, byLevel[l] || 0); }).join('') +
      '</div></div>';

    html += '<div class="fgroup"><h3>学科类别</h3><div class="chips is-clamped" id="subjectChips">' +
      subjects.map(function (s) { return chip('subject', s, s, bySubject[s] || 0); }).join('') +
      '</div><button type="button" class="more-btn" id="btnMoreSubject">展开全部 ' + subjects.length + ' 个学科 ↓</button></div>';

    html += '<div class="fgroup"><h3>等级 <small>' + GRADE_NOTE + '</small></h3><div class="chips">' +
      chip('grade', '待补充', '待补充', ITEMS.length) + '</div></div>';

    var monthOpts = function (sel) {
      var o = '<option value="">全部</option>';
      for (var m = 1; m <= 12; m++) o += '<option value="' + m + '"' + (String(sel) === String(m) ? ' selected' : '') + '>' + m + ' 月</option>';
      o += '<option value="none"' + (sel === 'none' ? ' selected' : '') + '>未标注（待补充）</option>';
      return o;
    };

    html += '<div class="fgroup"><h3>报名时间 <small>往年参考</small></h3>' +
      '<select id="fRegMonth" aria-label="按报名月份筛选">' + monthOpts(state.regMonth) + '</select></div>';

    html += '<div class="fgroup"><h3>比赛时间 <small>名录未收录</small></h3>' +
      '<select id="fContestMonth" aria-label="按比赛月份筛选">' + monthOpts(state.contestMonth) + '</select>' +
      '<p class="filters-foot" style="padding-bottom:0">比赛时间在名录中未收录，全部为“待补充”。</p></div>';

    $('#filterGroups').innerHTML = html;

    $('#btnMoreSubject').addEventListener('click', function () {
      var box = $('#subjectChips');
      var clamped = box.classList.toggle('is-clamped');
      this.textContent = clamped ? '展开全部 ' + subjects.length + ' 个学科 ↓' : '收起 ↑';
    });

    $$('#filterGroups .chip').forEach(function (el) {
      el.addEventListener('click', function () {
        var g = el.dataset.group, v = el.dataset.value;
        if (state[g][v]) delete state[g][v]; else state[g][v] = 1;
        el.setAttribute('aria-pressed', !!state[g][v]);
        apply();
      });
    });

    $('#fRegMonth').addEventListener('change', function () { state.regMonth = this.value; apply(); });
    $('#fContestMonth').addEventListener('change', function () { state.contestMonth = this.value; apply(); });
  }

  function renderActive() {
    var box = $('#activeFilters');
    var list = [];
    Object.keys(state.cls).forEach(function (v) { list.push(['cls', v, CLS_LABEL[v]]); });
    Object.keys(state.level).forEach(function (v) { list.push(['level', v, v]); });
    Object.keys(state.subject).forEach(function (v) { list.push(['subject', v, v]); });
    Object.keys(state.grade).forEach(function (v) { list.push(['grade', v, '等级：' + v]); });
    if (state.regMonth) list.push(['regMonth', state.regMonth, '报名：' + (state.regMonth === 'none' ? '未标注' : state.regMonth + ' 月')]);
    if (state.contestMonth) list.push(['contestMonth', state.contestMonth, '比赛：' + (state.contestMonth === 'none' ? '未标注' : state.contestMonth + ' 月')]);

    if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = list.map(function (x) {
      return '<span class="af">' + esc(x[2]) + '<button type="button" data-clear="' + x[0] + '" data-value="' + esc(x[1]) + '" aria-label="移除筛选 ' + esc(x[2]) + '">✕</button></span>';
    }).join('') + '<button type="button" class="link-btn" data-clear="all" style="margin-left:2px">清空筛选</button>';
  }

  function resetFilters() {
    state.cls = {}; state.level = {}; state.subject = {}; state.grade = {};
    state.regMonth = ''; state.contestMonth = '';
    $$('#filterGroups .chip').forEach(function (el) { el.setAttribute('aria-pressed', 'false'); });
    if ($('#fRegMonth')) $('#fRegMonth').value = '';
    if ($('#fContestMonth')) $('#fContestMonth').value = '';
  }

  /* ---------------- 列表渲染 ---------------- */
  function renderList() {
    var arr = filtered();
    var tk = tokens();
    var n = activeCount();

    $('#countNum').textContent = arr.length;
    $('#countHint').textContent = (n || state.q) ? '（共 ' + ITEMS.length + ' 项，已按条件筛选）' : '';

    var badge = $('[data-badge="filter"]');
    if (badge) { badge.hidden = !n; badge.textContent = n; }

    var listEl = $('#list'), emptyEl = $('#empty');

    if (!arr.length) {
      listEl.innerHTML = '';
      listEl.className = 'list';
      emptyEl.hidden = false;
      emptyEl.innerHTML = '<h3>没有符合条件的赛事</h3>' +
        '<p>' + (state.contestMonth && state.contestMonth !== 'none'
          ? '比赛时间在《竞赛目录》中未收录，全部为“待补充”，因此无法按比赛月份筛选。请改用报名时间或其它条件。'
          : '试试减少筛选条件，或换一个关键词。') + '</p>' +
        '<div class="chips" style="justify-content:center">' +
          '<button class="chip" type="button" data-empty="reset">清空全部条件</button>' +
          '<button class="chip" type="button" data-empty="A">只看 A 类赛事</button>' +
          '<button class="chip" type="button" data-empty="level">只看国家级</button>' +
        '</div>';
      return;
    }
    emptyEl.hidden = true;

    if (state.view === 'table') {
      listEl.className = 'list';
      listEl.innerHTML = '<div class="table-wrap"><table class="ct"><thead><tr>' +
        '<th>序号</th><th>竞赛名称</th><th>类别</th><th>学科</th><th>级别</th><th>报名时间</th><th>官网</th>' +
        '</tr></thead><tbody>' + arr.map(function (i) { return row(i, tk); }).join('') + '</tbody></table></div>';
    } else {
      listEl.className = 'list is-grid';
      listEl.innerHTML = arr.map(function (i) { return card(i, tk); }).join('');
    }
  }

  function apply() {
    renderActive();
    renderList();
    syncBadges();
  }

  /* ---------------- 详情 ---------------- */
  function field(label, value, opts) {
    opts = opts || {};
    var cls = 'field' + (opts.wide ? ' is-wide' : '');
    var body;
    if (value == null || value === '') {
      body = '<span class="todo-pill">待补充</span>' + (opts.todoNote ? '<div class="sub-note">' + opts.todoNote + '</div>' : '');
    } else {
      body = value;
    }
    return '<div class="' + cls + '"><dt>' + esc(label) + '</dt><dd>' + body + '</dd></div>';
  }


  function panel(title, value, todoNote) {
    var body = (value == null || value === '')
      ? '<span class="todo-pill">待补充</span>' + (todoNote ? '<div class="sub-note">' + todoNote + '</div>' : '')
      : esc(value);
    return '<section class="panel"><h2>' + esc(title) + '</h2><div class="panel-body">' + body + '</div></section>';
  }

  function fact(label, valueHtml, note) {
    var v = (valueHtml == null || valueHtml === '') ? '<span class="todo-pill">待补充</span>' : valueHtml;
    return '<div><dt>' + esc(label) + '</dt><dd>' + v +
      (note ? '<span class="mini-note">' + esc(note) + '</span>' : '') + '</dd></div>';
  }

  function renderDetail(id) {
    var item = ITEMS.filter(function (i) { return String(i.id) === String(id); })[0];
    var host = $('#detail');
    if (!item) {
      host.innerHTML = '<div class="empty" style="margin-top:40px"><h3>未找到该赛事</h3>' +
        '<p>链接可能已失效，或该序号不在目录中（原表缺少 126 号）。</p>' +
        '<a class="btn" href="#/">返回全部赛事</a></div>';
      return;
    }

    var idx = ITEMS.findIndex(function (i) { return i.id === item.id; });
    var prev = idx > 0 ? ITEMS[idx - 1] : null;
    var next = idx < ITEMS.length - 1 ? ITEMS[idx + 1] : null;
    var isFav = !!fav[item.id];
    var inCmp = compare.indexOf(item.id) > -1;

    var urlBlock = item.officialUrl
      ? '<a href="' + esc(item.officialUrl) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(item.officialUrl) + '</a>'
      : null;

    var regBody = item.regHint
      ? esc(item.regHint) + '<div class="hint-line">名录未收录具体起止日期，以上为公开赛事安排汇总的 <b>往年参考窗口</b>，非官方发布，须以当年通知为准。</div>'
      : null;

    var gradeBody = '<span class="todo-pill">待补充</span>' +
      '<div class="sub-note">学校认定等级以《学科竞赛目录》“类别”列为准（当前为 ' + esc(item.clsLabel) + '）；名录未单列“等级”，不作推断。</div>';

    var html = '';
    html += '<nav class="crumbs" aria-label="面包屑"><a href="#/">全部赛事</a><span class="sep">/</span>' +
      '<span>' + esc(item.clsLabel) + '</span><span class="sep">/</span><span>' + esc(item.subject) + '</span></nav>';

    html += '<header class="detail-head">' +
      '<div class="detail-tags">' + clsTag(item) + levelTag(item) +
        '<span class="tag tag-sb">' + esc(item.subject) + '</span>' +
        (item.tags || []).map(function (t) { return '<span class="tag tag-sx">' + esc(t) + '</span>'; }).join('') +
      '</div>' +
      '<h1 class="detail-title">' + esc(item.name) + '</h1>' +
      (item.alias ? '<p style="color:var(--ink-3);font-size:13px;margin:-6px 0 16px">原名 / 曾用名：' + esc(item.alias) + '</p>' : '<div style="height:6px"></div>') +
      '<div class="detail-actions">' +
        '<button class="btn' + (isFav ? ' btn-primary' : '') + '" data-act="fav" data-id="' + esc(item.id) + '">' + (isFav ? '已收藏' : '收藏') + '</button>' +
        '<button class="btn' + (inCmp ? ' btn-primary' : '') + '" data-act="cmp" data-id="' + esc(item.id) + '">' + (inCmp ? '已在对比' : '加入对比') + '</button>' +
        '<button class="btn" data-act="copy" data-id="' + esc(item.id) + '">复制链接</button>' +
      '</div>' +
    '</header>';

    html += '<div class="detail-body">';
    html += '<div class="detail-main">';
    html += panel('赛事简介', item.intro, '名录仅列出竞赛名称与认定信息，未提供简介文字。');
    html += panel('参赛对象与要求', item.eligibility, '各赛事对年级、专业、组队人数要求不同，需查阅当年赛事通知。');
    html += panel('报名方式', item.regMethod, '通常通过赛事官网在线报名；校内报名、汇总与推荐环节以学校通知为准。');
    if (item.organizer) html += panel('主办 / 指导单位', item.organizer);
    if (item.note) html += panel('名录备注', item.note);
    html += '</div>';

    html += '<aside class="fact-panel"><h2>关键信息</h2><dl class="facts">';
    html += fact('官方竞赛网址',
      item.officialUrl ? '<a href="' + esc(item.officialUrl) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(item.officialUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')) + ' ↗</a>' : null,
      item.officialUrl ? null : '名录未收录，未作推测');
    html += fact('竞赛类别', esc(item.clsLabel));
    html += fact('赛事级别', esc(item.level));
    html += fact('学科类别', esc(item.subject), '依名称为检索归类');
    html += fact('等级', null, '名录未设“等级”列');
    html += fact('报名时间', item.regHint ? esc(item.regHint) + ' <i class="mini">往年参考</i>' : null,
      item.regHint ? '非官方发布，以当年通知为准' : '名录未收录');
    html += fact('比赛时间', item.contestHint ? esc(item.contestHint) : null, '名录未收录');
    html += '</dl>';
    html += '<div class="fact-actions">' +
      (item.officialUrl
        ? '<a class="btn btn-primary" href="' + esc(item.officialUrl) + '" target="_blank" rel="noopener noreferrer nofollow">前往官网 ↗</a>'
        : '<a class="btn btn-primary" href="https://www.bing.com/search?q=' + encodeURIComponent(item.name + ' 官方网站 报名') + '" target="_blank" rel="noopener noreferrer nofollow">检索官网 ↗</a>') +
      '</div></aside>';
    html += '</div>';

    html += '<div class="detail-note"><b>信息以官方为准。</b>本页“类别 / 级别 / 备注”直接取自学校《学科竞赛目录》附表2；' +
      '“官方网址”与“往年参考窗口”由公开竞赛目录整理；标注“待补充”的字段均未获官方信息，未作任何推测填写。' +
      '报名与比赛时间请以赛事官网及学校通知为准。</div>';

    var rel = ITEMS.filter(function (i) { return i.subject === item.subject && i.id !== item.id; }).slice(0, 3);

    if (rel.length) {
      html += '<section class="related"><h2>同学科赛事</h2><div class="list is-grid">' +
        rel.map(function (i) { return card(i, []); }).join('') + '</div></section>';
    }

    html += '<nav class="pager" aria-label="上一条 / 下一条">' +
      (prev ? '<a class="is-prev" href="#/c/' + esc(prev.id) + '"><small>← 上一项 · No.' + String(prev.no).padStart(3, '0') + '</small><span>' + esc(prev.name) + '</span></a>' : '<span style="flex:1 1 240px"></span>') +
      (next ? '<a class="is-next" href="#/c/' + esc(next.id) + '"><small>下一项 · No.' + String(next.no).padStart(3, '0') + ' →</small><span>' + esc(next.name) + '</span></a>' : '') +
      '</nav>';

    host.innerHTML = html;
  }

  /* ---------------- 对比 ---------------- */
  var CMP_ROWS = [
    ['竞赛类别', function (i) { return i.clsLabel; }],
    ['赛事级别', function (i) { return i.level; }],
    ['学科类别', function (i) { return i.subject; }],
    ['等级', function (i) { return i.grade; }],
    ['报名时间', function (i) { return i.regHint ? i.regHint + '（往年参考）' : null; }],
    ['比赛时间', function (i) { return i.contestHint; }],
    ['报名方式', function (i) { return i.regMethod; }],
    ['参赛对象', function (i) { return i.eligibility; }],
    ['主办单位', function (i) { return i.organizer; }],
    ['官方网址', function (i) { return i.officialUrl; }]
  ];

  function renderCompare() {
    var host = $('#compare');
    if (!compare.length) {
      host.innerHTML = '<div class="empty"><h3>还没有选择对比的赛事</h3>' +
        '<p>在赛事卡片右下角点击“对比”图标，最多可同时选择 4 项赛事横向比较。</p>' +
        '<a class="btn btn-primary" href="#/">去挑选赛事</a></div>';
      return;
    }
    var items = compare.map(function (id) { return ITEMS.filter(function (i) { return i.id === id; })[0]; }).filter(Boolean);

    var head = '<thead><tr><th style="width:118px"></th>' + items.map(function (i) {
      return '<th><div class="cmp-name">' + esc(i.name) + '</div>' +
        '<button class="cmp-del" data-act="cmp" data-id="' + esc(i.id) + '">移除</button></th>';
    }).join('') + '</tr></thead>';

    var body = '<tbody>' + CMP_ROWS.map(function (r) {
      return '<tr><th>' + esc(r[0]) + '</th>' + items.map(function (i) {
        var v = r[1](i);
        if (v == null || v === '') return '<td><span class="todo-pill">待补充</span></td>';
        if (r[0] === '官方网址') return '<td><a href="' + esc(v) + '" target="_blank" rel="noopener noreferrer nofollow" style="color:var(--green)">' + esc(v.replace(/^https?:\/\//, '')) + ' ↗</a></td>';
        return '<td>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    }).join('') +
      '<tr><th>操作</th>' + items.map(function (i) {
        return '<td><a class="tlink" href="#/c/' + esc(i.id) + '">查看详情 →</a></td>';
      }).join('') + '</tr></tbody>';

    host.innerHTML = '<div class="cmp-wrap"><table class="cmp">' + head + body + '</table></div>' +
      '<p style="margin-top:12px;font-size:12.5px;color:var(--ink-3)">表中“待补充”表示名录未收录且未获官方核实，非“无此项要求”。</p>';
  }

  /* ---------------- 收藏 ---------------- */
  function renderFav() {
    var host = $('#fav');
    var ids = Object.keys(fav);
    if (!ids.length) {
      host.innerHTML = '<div class="empty"><h3>收藏夹是空的</h3><p>点开任一赛事，点击“收藏”，就会出现在这里，方便集中查看与比较。</p>' +
        '<a class="btn btn-primary" href="#/">浏览全部赛事</a></div>';
      return;
    }
    var arr = ITEMS.filter(function (i) { return fav[i.id]; }).sort(function (a, b) { return a.no - b.no; });
    host.innerHTML = '<div class="list is-grid">' + arr.map(function (i) { return card(i, []); }).join('') + '</div>';
  }

  /* ---------------- 数据说明 ---------------- */
  function renderAbout() {
    var m = META;
    var html = '';
    html += '<h2>这套数据从哪来</h2>' +
      '<p>全部 190 条记录来自学校《学科竞赛目录》（附表2）。该表只包含 <b>序号、竞赛项目、类别、级别、备注</b> 四列信息；' +
      '网站上的“官方网址”“赛事简介”“参赛对象与要求”“报名方式”“报名时间”“比赛时间”等字段，原表并未收录。</p>' +
      '<div class="callout warn"><b>原则：没有查到的，一律写“待补充”。</b>我们不对缺失字段做任何推测或填充，' +
      '以免同学按错误的时间、错误的网址去报名。</div>';

    html += '<h2>字段口径</h2>' +
      '<table class="meta-table"><tbody>' +
      '<tr><th>竞赛类别</th><td>取自原表“类别”列：A 类赛事 / B 类赛事 / C 类赛事，是学校对赛事的认定层级。</td></tr>' +
      '<tr><th>赛事级别</th><td>取自原表“级别”列：国家级 / 省级 / 国际级。ACM-ICPC 原表标注为“国际/国家级”，此处保留“国际级 / 国家级”。</td></tr>' +
      '<tr><th>学科类别</th><td>原表没有该列。依据竞赛名称与研究领域归入 16 个学科门类，<b>仅用于检索导航</b>，不代表学校认定。</td></tr>' +
      '<tr><th>等级</th><td>原表未设“等级”列，故全部标注“待补充”；学校认定层级请以“竞赛类别”为准。</td></tr>' +
      '<tr><th>官方网址</th><td>已收录 ' + (m.withUrl || 0) + ' 项，来自多所高校公开的竞赛目录汇总（互相印证）。其余赛事未收录，标注“待补充”并提供检索入口。</td></tr>' +
      '<tr><th>报名时间</th><td>已为 ' + (m.withHint || 0) + ' 项提供“往年参考窗口”，来自公开赛事安排汇总，<b>非官方发布</b>，每年会变动。</td></tr>' +
      '<tr><th>比赛时间</th><td>原表与公开汇总均未提供可靠日期，全部“待补充”。</td></tr>' +
      '</tbody></table>';

    html += '<h2>“待补充”是什么意思</h2>' +
      '<ul><li>不是“该赛事没有这项要求”，而是<b>本条数据暂未获得官方信息</b>。</li>' +
      '<li>报名方式、组队人数、参赛资格等细节，各赛事每年都会在官网发布通知，请以当年通知为准。</li>' +
      '<li>如需补充或纠错，可联系创新创业学院 / 研究生院，或直接修改 <code>data/competitions.json</code> 后重新部署。</li></ul>';

    html += '<h2>免责与更新</h2>' +
      '<p>竞赛目录随国家、湖南省教育行政主管部门及学校政策变动，由创新创业学院、研究生院、宣传统战部另行调整认定。' +
      '本网站仅作信息聚合与导航，不构成报名依据；因赛事安排调整产生的差异，以官方发布为准。</p>' +
      '<p style="color:var(--ink-3);font-size:12.5px">数据版本：' + esc(m.generatedAt || '') + ' · 共 ' + (m.total || ITEMS.length) + ' 项赛事</p>';

    $('#about').innerHTML = html;
  }

  /* ---------------- 徽标 / 提示 ---------------- */
  function syncBadges() {
    var favN = Object.keys(fav).length;
    var b1 = $('[data-badge="fav"]'), b2 = $('[data-badge="compare"]');
    if (b1) { b1.hidden = !favN; b1.textContent = favN; }
    if (b2) { b2.hidden = !compare.length; b2.textContent = compare.length; }
  }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('is-on');
      setTimeout(function () { t.hidden = true; }, 220);
    }, 1900);
  }

  function toggleFav(id) {
    if (fav[id]) { delete fav[id]; toast('已取消收藏'); } else { fav[id] = 1; toast('已加入收藏'); }
    saveFav();
    syncBadges();
    var view = currentView();
    if (view === 'list') renderList();
    else if (view === 'detail') renderDetail(id);
    else if (view === 'fav') renderFav();
  }

  function toggleCmp(id) {
    var i = compare.indexOf(id);
    if (i > -1) { compare.splice(i, 1); toast('已移出对比'); }
    else {
      if (compare.length >= 4) { toast('最多同时对比 4 项赛事'); return; }
      compare.push(id); toast('已加入对比（' + compare.length + '/4）');
    }
    syncBadges();
    var view = currentView();
    if (view === 'list') renderList();
    else if (view === 'detail') renderDetail(id);
    else if (view === 'compare') renderCompare();
  }

  /* ---------------- 路由 ---------------- */
  var VIEWS = { list: '#view-list', detail: '#view-detail', compare: '#view-compare', fav: '#view-fav', about: '#view-about' };
  var cur = 'list';

  function currentView() { return cur; }

  function route() {
    var h = location.hash.replace(/^#/, '');
    var view = 'list', id = null;
    if (h.indexOf('/c/') === 0) { view = 'detail'; id = h.slice(3); }
    else if (h === '/compare') view = 'compare';
    else if (h === '/fav') view = 'fav';
    else if (h === '/about') view = 'about';
    cur = view;

    Object.keys(VIEWS).forEach(function (k) { $(VIEWS[k]).hidden = (k !== view); });
    $$('.nav a').forEach(function (a) { a.classList.toggle('is-active', a.dataset.nav === view); });

    if (view === 'detail') renderDetail(id);
    else if (view === 'compare') renderCompare();
    else if (view === 'fav') renderFav();
    else if (view === 'about') renderAbout();

    syncBadges();
    closeDrawer();
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = (view === 'detail' && ITEMS.filter(function (i) { return String(i.id) === String(id); })[0]
      ? ITEMS.filter(function (i) { return String(i.id) === String(id); })[0].name + ' · '
      : '') + '学科竞赛导航 · 中南林业科技大学';
  }

  /* ---------------- 抽屉（移动端筛选） ---------------- */
  function openDrawer() {
    $('#filters').classList.add('is-open');
    var mask = $('#drawerMask');
    mask.hidden = false;
    requestAnimationFrame(function () { mask.classList.add('is-on'); });
    $('#btnOpenFilter').setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    var f = $('#filters');
    if (!f.classList.contains('is-open')) return;
    f.classList.remove('is-open');
    var mask = $('#drawerMask');
    mask.classList.remove('is-on');
    setTimeout(function () { mask.hidden = true; }, 220);
    $('#btnOpenFilter').setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  /* ---------------- 初始化 ---------------- */
  function initStats() {
    var m = META;
    $('#stats').innerHTML = [
      ['赛事总数', m.total || ITEMS.length],
      ['A 类赛事', (m.clsCounts || {}).A || 0],
      ['国家级', (m.levelCounts || {})['国家级'] || 0],
      ['已收录官网', m.withUrl || 0]
    ].map(function (x) { return '<li><strong>' + x[1] + '</strong>' + x[0] + '</li>'; }).join('');
  }

  function bind() {
    var sf = $('#searchForm');
    if (sf) sf.addEventListener('submit', function (e) { e.preventDefault(); });
    $('#q').addEventListener('input', function () {
      state.q = this.value;
      $('#qClear').hidden = !this.value;
      apply();
    });
    $('#qClear').addEventListener('click', function () {
      $('#q').value = ''; state.q = ''; this.hidden = true; $('#q').focus(); apply();
    });
    $('#sort').addEventListener('change', function () { state.sort = this.value; renderList(); });

    $$('.seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.view = b.dataset.view;
        $$('.seg-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        try { localStorage.setItem(LS_VIEW, state.view); } catch (e) { }
        renderList();
      });
    });

    $('#btnReset').addEventListener('click', function () { resetFilters(); apply(); });

    // 事件委托
    document.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (act) {
        e.preventDefault();
        e.stopPropagation();
        var id = act.dataset.id;
        if (act.dataset.act === 'fav') toggleFav(id);
        else if (act.dataset.act === 'cmp') toggleCmp(id);
        else if (act.dataset.act === 'copy') {
          var url = location.origin + location.pathname + '#/c/' + id;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () { toast('链接已复制'); }, function () { toast('复制失败，请手动复制地址栏'); });
          } else { toast('链接：' + url); }
        }
        return;
      }

      var clr = e.target.closest('[data-clear]');
      if (clr) {
        var k = clr.dataset.clear;
        if (k === 'all') { resetFilters(); }
        else if (k === 'regMonth' || k === 'contestMonth') { state[k] = ''; if ($('#fRegMonth')) $('#fRegMonth').value = state.regMonth; if ($('#fContestMonth')) $('#fContestMonth').value = state.contestMonth; }
        else { delete state[k][clr.dataset.value]; syncChips(); }
        apply();
        return;
      }

      var emp = e.target.closest('[data-empty]');
      if (emp) {
        var kind = emp.dataset.empty;
        resetFilters();
        if (kind === 'A') { state.cls.A = 1; }
        if (kind === 'level') { state.level['国家级'] = 1; }
        syncChips();
        apply();
        return;
      }

      var chipEl = e.target.closest('#filterGroups .chip');
      if (chipEl) { /* 由各自监听处理 */ }

      var seg = e.target.closest('.seg-btn');
      if (seg) return;
    });

    $('#btnOpenFilter').addEventListener('click', openDrawer);
    $('#btnCloseFilter').addEventListener('click', closeDrawer);
    $('#drawerMask').addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeDrawer(); }
      if (e.key === '/' && document.activeElement !== $('#q') && cur === 'list') {
        e.preventDefault(); $('#q').focus();
      }
    });

    window.addEventListener('hashchange', route);
  }

  function syncChips() {
    $$('#filterGroups .chip').forEach(function (el) {
      el.setAttribute('aria-pressed', !!state[el.dataset.group][el.dataset.value]);
    });
  }

  function boot() {
    renderFilters();
    initStats();
    bind();
    if (state.view === 'table') $$('.seg-btn').forEach(function (b) { b.classList.toggle('is-on', b.dataset.view === 'table'); });
    syncBadges();
    apply();
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
