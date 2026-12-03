# 学科竞赛导航 · 中南林业科技大学

以学校《学科竞赛目录》（附表2）为唯一数据源的大学生竞赛导航站点。纯静态实现，**无需构建、无后端依赖**，压缩包可直接上传到 Cloudflare Pages，并支持绑定自己的域名。

---

## 一、功能一览

| 能力 | 说明 |
| --- | --- |
| 关键词搜索 | 支持竞赛名称、简称/原名、学科、类别、备注联合匹配，多关键词以空格分隔（如 `挑战杯 创业`），按 `/` 键可快速聚焦搜索框 |
| 多维筛选 | 竞赛类别（A/B/C）、赛事级别（国家级/省级/国际级）、学科类别（16 门类）、等级、报名时间（按月）、比赛时间（按月），条件可叠加，筛选结果实时更新 |
| 列表 / 表格双视图 | 卡片视图看重点信息，表格视图做横向速览；排序支持序号、名称、类别、学科 |
| 详情页 | 逐项展示官方网址、赛事简介、参赛对象与要求、报名方式、报名时间、比赛时间、竞赛类别、学科类别、等级、赛事级别，并附名录备注与上下条导航 |
| 赛事对比 | 最多同时对比 4 项赛事，按字段横向排列，便于"选哪个"的决策 |
| 收藏 | 收藏列表保存在浏览器 localStorage，可集中回看 |
| 响应式 | 桌面三栏自适应、平板单栏、手机端筛选收进底部抽屉，卡片单列展示 |
| 部署友好 | 无构建步骤、无第三方 CDN 依赖（字体、图标全部内置），可直接断网运行 |

**信息诚实性**：名录未收录的字段一律显示"待补充"，页面不做任何推测填写；每处补充信息都标注了来源性质（官方 / 公开整理 / 参考）。

---

## 二、目录结构

```
competition-nav/
├── index.html               # 单页应用外壳（列表 / 详情 / 对比 / 收藏 / 数据说明）
├── 404.html                 # 404 页面
├── favicon.svg              # 站点图标
├── robots.txt
├── _headers                 # Cloudflare Pages 响应头（安全头 + 缓存策略）
├── _redirects               # Cloudflare Pages 重定向（兜底到 index.html）
├── wrangler.toml            # Cloudflare Pages 部署配置
├── package.json             # 脚本：数据构建 / 本地预览 / 部署
├── assets/
│   ├── styles.css           # 全部样式（含响应式与打印友好）
│   └── app.js               # 全部交互逻辑（原生 JS，无框架）
├── data/
│   ├── competitions.json    # ★ 唯一数据源（人工维护这个文件）
│   └── competitions.js      # 由脚本生成，前端直接读取（勿手改）
├── scripts/
│   ├── build-data.mjs       # json → js，并做完整性校验
│   └── make-zip.ps1         # Windows 一键打 zip
└── deploy/
    └── cn-competition-nav.zip   # 可直接上传 Cloudflare 的压缩包
```

---

## 三、本地预览

任选一种（都只是起一个静态服务器，不要直接双击 `index.html`，部分浏览器会限制本地文件加载）：

```bash
# 方式 1：Python（系统自带）
cd competition-nav
python -m http.server 5173

# 方式 2：Node
npx --yes serve . -l 5173
```

打开 <http://localhost:5173> 即可。

---

## 四、部署到 Cloudflare Pages

### 方式 A：控制台上传压缩包（最简单，无需命令行）

1. 生成压缩包（或直接使用仓库里 `deploy/cn-competition-nav.zip`）：

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\make-zip.ps1
   ```

   也可以手动压缩：选中 `index.html`、`404.html`、`favicon.svg`、`robots.txt`、`_headers`、`_redirects`、`assets`、`data` 这 8 项，压成一个 zip。

   > ⚠️ **zip 的根目录必须直接是 `index.html`**。如果解压后看到的是 `competition-nav/index.html`，说明多套了一层文件夹，Cloudflare 会报"未找到 index.html"。

2. 登录 Cloudflare Dashboard → 左侧 **Workers & Pages** → **Create** → **Pages** → **Upload assets**。
3. 项目名填 `cn-competition-nav`（或任意名字），上传 zip，点击 **Deploy site**。
4. 几十秒后得到 `https://cn-competition-nav.pages.dev`。
5. 后续更新：进入项目 → **Create new deployment** → 重新上传新的 zip 即可，域名不变。

### 方式 B：命令行（wrangler）

```bash
cd competition-nav
npm install
npx wrangler login                       # 首次需授权
npx wrangler pages deploy . --project-name cn-competition-nav
```

已在 `wrangler.toml` 中配置 `pages_build_output_dir = "."`，无需额外参数。

### 方式 C：连接 Git 仓库（适合多人维护）

把本目录推到 GitHub / GitLab，在 Pages 里选择 **Connect to Git**，构建配置填：

- Framework preset：`None`
- Build command：**留空**
- Build output directory：`/`

之后每次推送自动部署。

---

## 五、绑定自己的域名

前提：你已拥有该域名（在哪家注册都行）。

### 情况 1：域名已托管在 Cloudflare（推荐，全自动）

1. Dashboard → **Workers & Pages** → 打开 `cn-competition-nav` 项目 → **Custom domains** 标签。
2. 点击 **Set up a custom domain**，输入要用的域名，例如：
   - 根域名：`jingsai.com`
   - 或子域名：`nav.jingsai.com`（更推荐，便于和其它服务并存）
3. 点击 **Continue** → **Activate domain**。Cloudflare 会自动写入 CNAME 记录（根域名使用 CNAME flattening）并签发免费 SSL 证书。
4. 等待状态变为 **Active**（通常 1–5 分钟，DNS 生效最长 24 小时）。
5. 打开 `https://你的域名` 验证；建议同时把 `http → https` 打开（SSL/TLS → Edge Certificates → Always Use HTTPS）。

### 情况 2：域名 DNS 在其它服务商（阿里云、腾讯云、GoDaddy 等）

1. 同样先在 Pages 项目的 **Custom domains** 里添加域名，Cloudflare 会提示需要添加一条 CNAME。
2. 到你的 DNS 服务商后台添加记录：

   | 主机记录 | 类型 | 记录值 |
   | --- | --- | --- |
   | `nav`（子域名） | CNAME | `cn-competition-nav.pages.dev` |
   | `@`（根域名） | CNAME / ALIAS / ANAME | `cn-competition-nav.pages.dev` |

   > 根域名能否用 CNAME 取决于服务商是否支持 `ALIAS`/`ANAME`/`CNAME 拉平`。若不支持，两条路：① 把域名 NS 迁到 Cloudflare（免费）；② 只用子域名（如 `nav.xxx.com`）对外访问，根域名做 301 跳转。
3. 回到 Cloudflare 点击验证，等待证书签发（通常 10 分钟内）。

### 换成自定义域名后要检查的 3 件事

- 站点内所有链接都是相对路径 + hash 路由，**不需要改任何代码**，换域名即用。
- 如果将来要把站点放到子路径（如 `xxx.com/jingsai/`），请删除 `_redirects`（其中的兜底规则会让子路径失效），并保证 `index.html` 中的 `./assets/...`、`./data/...` 相对引用成立。
- 想同时绑定多个域名（如 `nav.xxx.com` 和 `jingsai.xxx.com`），在 Custom domains 里重复添加即可，证书各自独立。

---

## 六、数据维护：把"待补充"补齐

数据源只有一个文件：**`data/competitions.json`**。

```jsonc
{
  "meta": { "title": "...", "source": "...", "generatedAt": "2026-12-01" },
  "items": [
    {
      "id": "5",
      "no": 5,
      "name": "全国大学生数学建模竞赛",
      "alias": null,                       // 原名 / 曾用名
      "cls": "B",                          // A / B / C
      "clsLabel": "B类赛事",
      "level": "国家级",                    // 国家级 / 省级 / 国际级
      "subject": "数理与力学",              // 学科门类（前端筛选用）
      "grade": null,                       // 等级：null 即显示“待补充”
      "organizer": null,
      "officialUrl": "https://www.mcm.edu.cn/",
      "intro": null,                       // 赛事简介
      "eligibility": null,                 // 参赛对象与要求
      "regMethod": null,                   // 报名方式
      "regHint": "5月起",                   // 往年参考报名窗口（字符串即可）
      "contestHint": null,                 // 比赛时间
      "note": null,                        // 名录备注
      "tags": []
    }
  ]
}
```

改完执行：

```bash
node scripts/build-data.mjs
```

脚本会重新生成 `data/competitions.js`（前端读取它），同时校验：必填字段是否缺失、`id` 是否重复、`cls` 取值、URL 格式，并在控制台打印统计与问题清单。

想要清空某个"待补充"，把对应字段从 `null` 改成真实内容即可，例如：

```jsonc
"intro": "由教育部高等教育司和中国工业与应用数学学会共同主办，面向全国大学生的数学建模竞赛。",
"regMethod": "由学校统一组织报名，参赛队在竞赛官网注册并提交论文。",
"contestHint": "每年 9 月中旬（周四 18:00 至周日 20:00）"
```

> 提醒：`regHint` 只接受形如 `1月-6月`、`3月起`、`4月` 的字符串，前端按此解析月份用于筛选。

---

## 七、数据来源与口径

| 字段 | 来源 | 完整度 |
| --- | --- | --- |
| 序号 / 竞赛项目 / 类别 / 级别 / 备注 | 学校《学科竞赛目录》附表2（共 190 项，原表序号 1–191，缺 126 号） | 100% |
| 学科类别 | 依据竞赛名称与研究领域归类，**仅用于检索导航**，不代表学校认定 | 100%（参考性） |
| 官方网址 | 多所高校公开的竞赛目录汇总，交叉印证 | 92 / 190 |
| 往年参考报名窗口 | 公开赛事年度安排汇总，**非官方发布**，逐年变动 | 66 / 190 |
| 赛事简介 / 参赛对象 / 报名方式 | 仅"中国研究生创新实践系列大赛"20 项依据官方通知口径填写 | 20 / 190 |
| 比赛时间 / 等级 | 名录与公开渠道均无可核实来源 | 0（全部"待补充"） |

设计原则：**宁可留白，不可编造**。任何未获官方确认的信息一律显示"待补充"，并提示用户前往官网核实；页面底部与"数据说明"页均写明上述口径。

> 竞赛目录随国家、湖南省教育行政主管部门以及学校政策变动，由创新创业学院、研究生院、宣传统战部另行调整认定。本站仅作信息聚合与导航，报名与比赛时间以赛事官网及学校通知为准。

---

## 八、常见问题

**Q：上传 zip 后提示找不到 index.html？**
zip 里多了一层文件夹。重新压缩时进入 `competition-nav` 目录，选中文件本身再压缩。

**Q：绑定域名后打不开 / 证书一直待签发？**
先确认 CNAME 已生效（`nslookup nav.你的域名`），再回 Cloudflare 点击验证；根域名请确认 DNS 商支持 ALIAS/ANAME，否则改用子域名。

**Q：手机上筛选很难点？**
筛选已收进底部抽屉，点右上角漏斗按钮打开；抽屉内可滚动，点遮罩或"收起"关闭。

**Q：想加"报名进行中/已截止"的状态标签？**
在 `competitions.json` 中补充真实的 `regStart`/`regEnd` 日期后，在 `assets/app.js` 的 `card()` 中按日期计算即可；当前因缺乏可信日期，未做该功能，避免误导。

**Q：要不要数据库？**
不需要。190 条结构化数据 + 纯静态托管即可，零成本、零运维；数据量增长到数千条仍可正常使用。
