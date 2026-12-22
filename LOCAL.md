# EverDwell 本地开发与验收

使用 Node 24 和 pnpm 11.25.0，在仓库根目录运行。

- 首次安装用 `pnpm install --frozen-lockfile`。浏览器测试使用 Playwright Chromium，未安装时尝试本机 Chrome。也可用 `pnpm exec playwright install chromium` 或设置 CHROME_PATH。
- `pnpm check` 跑单元测试、材料目录校验、静态构建、浏览器流程。默认使用 4397–4405 中的多个本机端口，可设 TEST_PORT 改变起点。浏览器报告和截图位于 exports/browser/。浏览器流程使用内存数据库，关闭后清空。
- `pnpm preview` 或双击 preview-surveys.cmd 重建并启动 http://127.0.0.1:4195/ 和 /admin/?demo=1#surveys。Windows 也可直接用 node scripts/build.mjs 再运行 node work/survey-preview.mjs。
- 本地后台演示数据仅供显示，用户概览和清单使用独立示例。问卷保存在 .wrangler/phase3-preview.sqlite。仅本地问卷可以读写，前台使用模拟账号 demo@example.invalid，点击发送验证码后输入 123456。不会发信，没有接通正式登录、云端 AI 或正式后台。其他旧预览端口可能仍有旧页面。
- work/test-* 中独立历史脚本有各自的场景，未全部纳入 check。旧文章原文比对需要设置 ARTICLE_DIR 指向原始 Markdown 文件目录，WebKit 需另装。不要把真实用户文件放入测试目录。

## 构建与上线边界

- 静态资源逐项登记在 scripts/public-files.json。pnpm build 检查缺失文件、链接、格式、已知私密字段及多余输出。修改资源列表后如出现旧文件，先把原 dist 移到备份位置。自动检查不能替代人工审阅。
- 发布前先完成本地验收并取得明确上线授权。当前线上根目录配置不会随本地代码自动改变。发布时须协调 Cloudflare 构建命令 node scripts/build.mjs、Node 24、静态输出 dist 和同级 functions/，保留 D1、邮件和 AI 绑定，先验证预览部署再切正式流量。禁止按旧根目录配置直接推送。
- 核对主页、后台、访客接口、未授权拒绝、登录回跳、内部文件无法读取。SPA 回落返回主页时应检查响应内容。已公开的旧提交或缓存不会因新构建自动消失。
- 第一阶段基线为 phase-1-before（bec1dd9）。用 git show phase-1-before 查看，git diff phase-1-before HEAD 比较。确认回退后先保护本地改动，再用 git revert 对应阶段提交，保留历史。线上回退还需匹配原构建配置，静态版本回退不会还原数据库。
