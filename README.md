# campus-schedule-pwa 📅

**[在线体验 / Live demo](https://day7post.github.io/campus-schedule-pwa/)** · 仅虚构数据，示例口令 `demo1234`。

**把课表和考试装进手机桌面：点图标就看、没网也能看、别人打开网址也看不到。**

一个零依赖的纯静态 PWA 模板，专为大学生设计。部署到任何静态托管（Cloudflare Pages / GitHub Pages / Netlify 都行），在手机浏览器「添加到主屏幕」，桌面就多一个日程图标——不用装 App、不用登录教务系统、不用把课表发给任何第三方。

> **English summary:** A zero-dependency, offline-first PWA template for college students to keep their class timetable and exam schedule on the phone home screen. Your data is encrypted with AES-256-GCM (PBKDF2-derived key) before deployment, so anyone who opens the URL only sees a passphrase prompt. Works on Cloudflare Pages, GitHub Pages, Netlify, or any static host. Demo passphrase: `demo1234`.

---

## 为什么做这个

- 教务系统每次都要登录、加载慢，考试周查个考场要翻半天；
- 课表截图存在相册里，找起来费劲，改了课还得重新截；
- 第三方课表 App 要注册、要授权，还把你的课表传到它的服务器；
- 普通网页版课表谁拿到链接谁能看，考试时间地点全暴露。

这个模板的解法：**数据先在本地加密，再部署**。服务器上只有密文，打开网址先输口令，解密只发生在你自己的手机里。第一次输完口令后免输，断网也能看上次同步的内容，联网自动拉最新数据。

## 界面长这样

```
┌─────────────────────────┐
│ 我的日程安排              │
│ 12月27日 星期日 · 示例大学 │
│ 已同步 · 数据更新于 …     │
│ ┌考试│课表│培养计划│清单┐ │
│ │ 大学英语1      9 天后 │ │
│ │ 1月05日 09:00 教学楼A │ │
│ │ 高等数学Ⅰ    12 天后 │ │
│ │ 1月08日 14:00 教学楼B │ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

iOS 系统应用式极简 UI：大标题 + 分段页签 + 纯列表，深浅色跟随系统。四个页签：

| 页签 | 内容 |
|---|---|
| 考试 | 考试列表 + 自动倒计时（今天 / X 天后 / 已考完） |
| 课表 | 按星期切换，默认打开今天的课 |
| 培养计划 | 按学期排的课程主线 + 要点备注 |
| 清单 | 可打卡的待办清单（补修课、四级报名等），状态存本机 |

## 功能

- 📱 **桌面图标**：PWA，可添加到主屏幕，全屏打开像原生 App
- ✈️ **离线可用**：Service Worker 缓存，断网照样打开看
- 🔄 **联网自动更新**：数据文件网络优先，你重新部署后手机自动拉新版
- 🔐 **口令加密**：AES-256-GCM + PBKDF2（20 万次迭代），密文部署、本地解密
- 🪶 **零依赖**：纯 HTML/CSS/JS，无框架、无构建步骤，整个站不到 50KB
- 🌗 **深浅色**：自动跟随系统
- 🖥️ **任意静态托管**：Cloudflare Pages / GitHub Pages / Netlify / 自己的服务器

## 快速开始（先看示例）

仓库里自带一份虚构的示例数据（示例大学），示例口令是 **`demo1234`**。

本地预览（需要一个本地服务器，因为 Service Worker 和 fetch 不能走 `file://`）：

```bash
git clone https://github.com/day7post/campus-schedule-pwa.git
cd campus-schedule-pwa
npx serve .        # 或 python3 -m http.server 8000
```

打开浏览器访问本地地址，输入 `demo1234` 即可看到示例课表。

## 换成你自己的数据

1. 复制示例数据，改成你自己的课表、考试和培养计划：

   ```bash
   cp data.example.json data.json
   # 用任意编辑器修改 data.json，字段说明见下方「数据格式」
   ```

2. 用自带工具加密（需要 Node.js，任意较新版本均可）：

   ```bash
   node tools/encrypt-data.mjs data.json
   # 按提示输入你自己的口令，生成 data.enc.json
   ```

3. 部署下面这些文件（**不要**部署明文 `data.json`）：

   ```
   index.html  manifest.webmanifest  sw.js
   icon.svg（部署前运行 node tools/make-icons.mjs 生成 icon-192.png / icon-512.png）  data.enc.json
   ```

4. 手机浏览器打开你的网址 → 输一次口令 → 菜单里「添加到主屏幕」。搞定。

以后课表有变化：改 `data.json` → 重新加密 → 重新部署 `data.enc.json` 一个文件即可，手机联网打开自动是新的。

## 部署到三平台

### Cloudflare Pages

1. 登录 Cloudflare → Workers & Pages → Create → Pages → Upload assets；
2. 把上面 6 个文件打包成 zip 上传（`index.html` 必须在 zip 根目录）；
3. 部署完成得到 `xxx.pages.dev` 地址；有自己的域名可在项目里绑定 Custom domain。

### GitHub Pages

1. 把这 6 个文件放进一个仓库（注意：明文 `data.json` 不要提交，`.gitignore` 已帮你排除）；
2. 仓库 Settings → Pages → Source 选分支根目录；
3. 等一分钟，访问 `https://<用户名>.github.io/<仓库名>/`。

注意：GitHub Pages 仓库如果是公开的，任何人都能下载你的 `data.enc.json` 密文去离线猜口令——口令务必设长一点（见「安全说明」）。

### Netlify

1. 登录 Netlify → Add new site → Deploy manually；
2. 把装有 6 个文件的文件夹直接拖进去；
3. 得到 `xxx.netlify.app` 地址，可在 Domain settings 绑自己的域名。

## 数据格式

`data.json` 结构如下，数组字段顺序固定：

```jsonc
{
  "meta": {
    "title": "我的日程安排",
    "school": "示例大学",
    "term": "2026-2027-1",
    "planTitle": "计算机科学与技术 · 2026级",
    "planSubtitle": "示例大学 · 计算机学院",
    "planBadge": "160",              // 右侧大数字，可留空
    "planBadgeLabel": "毕业学分",
    "planSummary": "通识 50 · 学科基础 55 · 专业 55",
    "notes": ["要点一", "要点二"],
    "sourceNote": "数据来源说明"
  },
  // [课程名, 日期, 时间, 地点, 是否已考完]
  "exams": [["高等数学Ⅰ", "2027-01-08", "14:00–16:00", "教学楼B-203", false]],
  // 键是星期几（1=周一 … 7=周日），值是 [课程名, 节次, 地点, 老师, 周次]
  "timetable": { "1": [["高等数学Ⅰ", "1–2节", "教学楼B-203", "张老师", "1–16周"]] },
  // [学期名, 课程概要]
  "semesters": [["大一上", "高等数学Ⅰ · 线性代数 · …"]],
  // [事项, 说明, 备注]
  "checklist": [["四级报名", "大一下 · 3月报名", "提前抢名额"]]
}
```

## 加密原理

```
你的口令 ──PBKDF2(SHA-256, 200000 次, 随机盐)──▶ 256 位密钥
data.json ──AES-256-GCM(随机 IV)──▶ data.enc.json（部署这个）
手机打开页面 ──输口令──▶ 本地派生同一密钥 ──▶ 本地解密渲染
```

- 服务器和托管平台全程只接触密文；
- 口令输错时 GCM 认证校验失败，页面直接拒绝，不会显示乱码数据；
- 口令只保存在你自己手机的 `localStorage` 里（为了免输），不上传任何地方；
- 每次加密都换随机盐和 IV，同一份数据加密两次密文也完全不同。

## 安全说明（请认真看）

- **口令强度就是全部防线。** 密文是公开可下载的，攻击者可以离线无限次猜口令。PBKDF2 20 万次迭代让每次猜测变慢，但 `123456` 这种口令依然秒破。请用一句自己记得住的长口令，比如一串拼音加数字符号，长度 12 位以上。
- 口令存在手机 `localStorage` 里：手机丢了且没锁屏，捡到的人能打开你的日程。这是「免输口令」的取舍；介意的话可以改代码去掉保存逻辑，每次打开都输。
- 这是个人日程的隐私保护，不是银行级保险箱。不要把身份证号、密码等高敏感信息放进数据文件。
- 明文 `data.json` 和口令不要提交到 Git、不要发给任何人。仓库 `.gitignore` 已排除 `data.json`。

## FAQ

**Q：忘记口令怎么办？**
A：没有找回机制（这正是加密的意义）。本地还有 `data.json` 的话，重新加密设个新口令再部署即可。

**Q：iPhone 能添加到桌面吗？**
A：能。Safari 打开网址 → 分享按钮 →「添加到主屏幕」。iOS 上离线缓存同样可用。

**Q：更新数据后手机上还是旧的？**
A：数据文件是网络优先策略，联网重新打开页面就会拉新版；如果还旧，关掉页面重开一次。改了 `index.html` 本身时，记得更新 `sw.js` 中的缓存版本 `v2`。缓存按站点路径隔离；网络错误、404 或损坏的加密 JSON 不会覆盖上次有效的数据。

**Q：能多人共用一份课表吗？**
A：能，把网址和口令发给同学即可；但口令一旦分享就无法收回，换口令需要重新加密部署。

**Q：为什么不用现成的课表 App？**
A：那些 App 要注册登录、数据在别人服务器上。这个模板数据只在你手里，部署一次长期可用，也没有广告和推送。

## Roadmap

- [ ] 教务系统课表导入脚本（正方 / 强智等常见系统导出文件转 `data.json`）
- [ ] 考试提醒（Web Push，需要自备推送服务）
- [ ] 多学期课表切换
- [ ] 英文界面切换
- [ ] 自定义主题色

欢迎提 Issue 和 PR，见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## License

[MIT](LICENSE) © day7post

如果这个小工具帮到了你，点个 ⭐ Star 就是最好的支持。
