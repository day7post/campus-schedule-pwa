# campus-schedule-pwa 📅

**[在线体验](https://day7post.github.io/campus-schedule-pwa/) · 仅虚构数据，示例口令 `demo1234`。**

把课表和考试装进手机桌面：点图标就看，没网也能看，别人打开网址也看不到你的课表。

一个零依赖的纯静态 PWA 模板，专为大学生设计。数据在部署前用 AES-256-GCM（PBKDF2 派生密钥）加密，服务器上只有密文。打开网址先输口令，解密只在你自己的手机上进行。支持 Cloudflare Pages、GitHub Pages、Netlify 或任何静态托管。

## 为什么做这个

- 教务系统每次都要登录、加载慢，考试周查个考场要翻半天；
- 课表截图存在相册里，找起来费劲，改了课还得重新截；
- 第三方课表 App 要注册、要授权，还把你的课表传到它的服务器；
- 普通网页版课表谁拿到链接谁能看，考试时间地点全暴露。

这个模板的解法：**数据先在本地加密，再部署**。

## 功能

- 📱 **桌面图标**：PWA，可添加到主屏幕，全屏打开像原生 App
- ✈️ **离线可用**：Service Worker 缓存，断网照样打开看
- 🔄 **联网自动更新**：数据文件网络优先，重新部署后手机自动拉新版
- 🔐 **口令加密**：AES-256-GCM + PBKDF2（20 万次迭代），密文部署、本地解密
- 🪶 **零依赖**：纯 HTML/CSS/JS，无构建步骤，整个站不到 50KB
- 🌗 **深浅色**：自动跟随系统
- 🖥️ **任意静态托管**：Cloudflare Pages / GitHub Pages / Netlify / 自己的服务器

## 快速开始（先看示例）

仓库自带一份虚构的示例数据（示例大学），示例口令是 **`demo1234`**。

```bash
git clone https://github.com/day7post/campus-schedule-pwa.git
cd campus-schedule-pwa
npm install
npm test
```

本地预览（需要本地服务器，因为 Service Worker 和 fetch 不能走 `file://`）：

```bash
npx serve .
```

## 项目结构

campus-schedule-pwa/
  index.html          # 入口（口令锁 + PWA 壳）
  css/style.css       # 样式（深浅色，iOS 风格）
  js/crypto.js        # 解密：PBKDF2 + AES-256-GCM
  js/app.js           # 渲染：考试、课表、培养计划、清单
  sw.js               # Service Worker（离线缓存）
  manifest.webmanifest # PWA 清单
  data.enc.json       # 加密后的日程数据（部署此文件）
  data.example.json   # 示例明文数据
  tools/encrypt-data.mjs # 加密 data.json -> data.enc.json
  tests/              # Vitest 单元测试
  .github/workflows/ci.yml    # CI：测试 + lint（ubuntu + windows）
  .github/workflows/pages.yml # 部署到 GitHub Pages
  LICENSE             # MIT
  README.md           # 英文说明
  README.zh-CN.md     # 此文件

## 加密你自己的数据

准备 `data.json`（参考 `data.example.json` 的架构），然后：

```bash
SCHEDULE_PASSPHRASE=你的口令 node tools/encrypt-data.mjs data.json
```

提交并推送 `data.enc.json`。**不要**提交 `data.json` 或口令。

## CI

GitHub Actions 在每次推送/拉取请求到 `main` 时运行：
- `test` — 在 ubuntu-latest 和 windows-latest 上运行 vitest
- `lint` — 对 js/, sw.js, tools/ 运行 eslint

所有 GitHub Actions 都使用 SHA 锁定的版本，保证供应链完整性。

## 无障碍

- 口令锁是 ARIA 对话框（aria-modal）
- 页签使用 role="tablist" / role="tab" 配合 aria-selected
- 清单按钮有用于切换状态的 aria-label
- 键盘导航的 focus-visible 焦点环
- 高对比度颜色跟随系统深浅色模式

## 许可

MIT。见 LICENSE。

## 隐私声明

本模板不会收集或传输任何数据。你的日程在部署前客户端加密，口令不会离开你的手机。

---

English: README.md
