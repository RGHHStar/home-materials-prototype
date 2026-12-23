# 第六阶段 · 账号保存与跨设备读取

本地基线 170be4d，标签 phase-6-before，开发分支 local/phase-6。离线备份在项目上级 .local-backups/phase6-170be4d.bundle，已用 git bundle verify 检查。未推送、未迁移正式 D1、未开发 iOS 客户端。

## 使用方式

运行 pnpm preview（默认 4195，本次预览使用 PORT=4196）。打开 /#house 或 /#assessment。仅在非隔离测试的本地预览中，模拟账号 demo@example.invalid 配合 123456，不发邮件。新窗口需要再次模拟登录。主站正式构建不含模拟登录模块。预览仅在 127.0.0.1 提供服务，数据留在本地 .wrangler/phase3-preview.sqlite。测试采用独立内存库。

- 手动保存，不自动上传访客的选择。每个账号一份当前设计，至少选一个系统。首次进入可主动打开已存方案。保存其他设备更改过的设计会提示冲突，可查看已存材料，确认替换当前选择后再次编辑。没有自动合并。刷新或退出前需要主动保存。
- 完成评估后可以选择保存全部 40 道题的选项，按账号提供历史，最新创建的在前。完全相同的一套答案只保留一次，分数由共用评分函数按答案重算。退出或切换账号清理这两块数据并取消进行中的请求。
- 继续用同一 Supabase 项目和已验证的用户 ID。管理员用户数及清单按账号去重。问卷沿用 /api/surveys 的 user_id 归属、已答状态和禁止二次提交机制。管理员不新增私人设计或评估内容的查看权限。

## 给未来客户端的接口约定

所有请求走同一个站点 /api/saves，Authorization 传 Bearer 加当前 Supabase 用户访问令牌，不传邮箱、用户 ID 或服务密钥。原生 HTTP 客户端无需 Origin，跨站浏览器请求受限。写入用 application/json，最多 8192 字节。响应不可缓存。登录和刷新令牌由客户端管理。

| 方法与查询 | 说明 |
| --- | --- |
| GET ?kind=design | design 为空或包含 version、schema、data、savedAt |
| PUT ?kind=design | 提交 schema=1、version 和 data。首次 version=0，更新使用已读版本，响应返回最新 design |
| POST ?kind=assessment | 提交 schema=1 和 data，响应 assessment 含 id、schema、data、savedAt |
| GET ?kind=assessment | 返回 history 数组及 next。若非空，下一页用 &before=上次的next，按创建顺序每页最多十份 |

设计 data 为系统 ID 到材料英文目录名的映射。用 shared/catalog.mjs 的 planSystems 构造，禁止使用浏览器数组位置作为材料标识。评估 data 为 src/questions.mjs 中每个问题 ID 到从 0 开始的选项序号的映射。显示用 src/assessment-score.mjs，与网站一致。若材料键、题目、选项顺序或评分规则有不兼容变化，保留旧版读取并升级 schema。旧版无法识别新记录时不加载。时间使用 UTC ISO 字符串。

错误码 400 参数不合法，401 需登录，403 来源受限，405 方法不符，409 版本冲突，413 请求过大，415 需要 JSON，503 暂时无法验证或存取。409 时保留本机选择，读取服务器版本并交给用户决定。不要直接以新版本号静默重试。相同数据重试不会重复创建评估，设计写入使用带版本条件的单条 SQL。

## 测试和后续发布

- pnpm check 包含 work/saves.test.mjs 和 work/check-saves.mjs。可单独执行 node scripts/build.mjs 及 node work/check-saves.mjs。覆盖账号隔离、无效数据、重复保存、冲突、分页、断网、退出、两种屏幕和完整评分。截图及日志在 exports/phase6。浏览器使用本地模拟账号和 Chromium，未测试真机或正式服务。
- 用户确认上线后再核对 D1 备份和绑定，先应用 migrations/0006_account_saves.sql，再发布网站和 Functions。迁移只新增两个表和一个索引，重复运行不改已有表。正式复测需要同账号双会话与另一测试账号。iOS 由接手方完成后再验证真机。
- 回退网站时从当前发布点创建撤销提交，恢复基线应用，保留新增表，避免丢失已保存内容。Supabase 与 D1 分属不同服务，将来实现账号删除时需要同步处理两张表内的个人记录。


## 本地验收记录

pnpm check 全流程通过。126 项单元测试，13 个系统、62 种材料，204 个构建文件。浏览器回归覆盖 320、390、820、1440 像素宽度。新增双会话流程以 1440 和 390 模拟同账号两端，检查更改保存、冲突确认、断网、完整评估恢复、退出。另在 4196 持久预览以模拟验证码登录并读取空设计成功。正式服务和真实 iOS 客户端未连接。
