# Phase 1 — 最小 PoC 插件（dsh-file-explorer）

- 日期：2026-12-18
- 状态：代码已写入工作区，宿主/客户端逻辑已用假 ctx 做过冒烟测试；**尚未真正装进 desktop profile、尚未在 GUI 里验证**（安装需要重启 DSH 桌面端，见下）。

## 1. 这一版做了什么

在工作区根目录建了一个最小 cordis 双端插件：

    dsh-file-explorer/
    |-- package.json          # dsh.bundle.patch + dsh.client.inject + exports
    |-- cordis.patch.yml      # - insert: { id: file-explorer, name: 'dsh-file-explorer' }
    |-- lib/index.js          # 宿主：注册两条 HTTP 路由
    |-- lib/client.js         # 客户端：注册右侧边栏 tab 类型 + tab body
    |-- README.md             # 包说明
    +-- docs/PHASE1_POC.md    # 本文件

### 宿主（lib/index.js）

- inject: ['webServer', 'fs']
- `GET /file-explorer/api/list?path=<abs>`（auth: 'required'）：
  - 用官方 `ctx.fs.resolve(path)` -> `ctx.fs.stat(target)` -> `ctx.fs.listDir(target)`
  - 返回 `{ path, entries: [{ name, type, size }] }`
  - 错误：非目录 400 `{error:'not-a-directory'}`；其它 500 `{error:'fs-error'}`。
  - 不带 path 时用 `os.homedir()`。
- `GET /file-explorer/api/roots`：返回 `{ roots: [{ id:'home', label:'Home', path: homedir }] }`（占位，多根 Root Registry 留待下一版）。

### 客户端（lib/client.js）

- inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'locale']
- 用 `ctx.sidebarRightTabs.register({ id:'dsh-file-explorer', kind:'file-explorer', priority:'extension', title, guide:[...] })` 注册一个右侧边栏 tab 类型，并带一个 guide 入口。
- 用 `ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name:'sidebar.right.pane.tab', key:'dsh-file-explorer' }, ExplorerBody))` 注册页面主体。
- ExplorerBody：一个简单目录列表（当前路径输入框 + Up + Go；目录可点击进入；文件行只显示）；数据来自上面的 `/file-explorer/api/list`。

## 2. 冒烟测试结果（本会话实际运行）

在 Node REPL 里用假的 ctx 调用插件：

- 宿主 exports = ['apply','inject','name']；inject = ['webServer','fs']。
- 注册路由 2 条：exact /file-explorer/api/list auth=required；exact /file-explorer/api/roots auth=required。
- 调 list handler 传入 `?path=F:\WorkSpace`：得到 200，`{ path:'F:\WorkSpace', entries:[{name:'alpha.txt',type:'file',size:12},{name:'sub',type:'directory',size:null}] }`（假 fs 的返回）。
- 调 roots handler：200，home = C:\Users\Administrator。
- stat 返回 file 时：400 `{error:'not-a-directory'}`。
- 客户端：exports = ['apply','inject']；inject = ['slots','sidebarRightTabs','sidebarRight','locale']；apply 依次登记了 tab 类型（id=dsh-file-explorer, kind=file-explorer, priority=extension, guide 1 条）与 slots.register('sidebar.right.pane.tab', key=dsh-file-explorer)（测试时把 react 换成了桩，因为工作区里没有 react 依赖）。

注意：这是假 ctx 的单元级冒烟，不等于在真实 DSH 里跑通 [未知]。

## 3. 怎样安装与验证（需要你在本机执行 / 或授权我执行）

1. 安装进 desktop profile（官方命令）：

       dsh plugin --profile desktop add F:\WorkSpace\dsh-File-Exporer

   （本会话的 Node 里 child_process 被 EPERM 禁止，我无法直接执行该命令；也可由我手工改 profile 的 package.json + node_modules 链接，但会改动运行中的 DSH 配置，需你另行确认。）
2. 重启 DSH 桌面端（当前会话跑在 DSH 里，重启会中断本会话）。
3. 打开右侧边栏 -> 点加号打开 guide 页 -> 应出现 "File Explorer" 入口；点击打开 tab。
4. 页面首次加载默认显示宿主用户主目录列表；顶部可输入绝对路径并点 Go；点目录进入；Up 返回上级。

## 4. 已知风险 / 下一步

- 未在真实 GUI 里验证：`ctx.slots.register('sidebar.right.pane.tab', key)` 不带 locale/store/inject 是否被接受；`ctx.sidebarRightTabs.register` 的 guide 入口能否被点击打开；`/file-explorer/api/*` 的 auth: 'required' 在页面 fetch 时是否自动带凭证。若失败，下一轮按官方源码（asar://node_modules/@deepseek-ai/dsh-client-ui-sidebar-*）修正。
- 下一版：多根 Root Registry（持久化 + ctx.fs.contains 包含校验）、ctx.directoryPicker 选目录（native.pick / browse.list）、树形展示（可评估复用官方 Factory 'sidebar.files.tree'）、ctx.fs.watch 实时刷新。

## 5. 安装记录（2026-12-18）

- 已写入 desktop profile：C:\Users\Administrator\.dsh\profiles\desktop\package.json 的 dependencies 增加 dsh-file-explorer（file:F:/WorkSpace/dsh-File-Exporer），dsh.profile.bundles 末尾加入 dsh-file-explorer；原文件备份为 package.json.bak-20261218。
- 已建链接：profile\node_modules\dsh-file-explorer -> F:\WorkSpace\dsh-File-Exporer。
- 修正：客户端 bundle 必须是 DSH 浏览器模块加载格式（window.__ModuleLoader__.load({ id, factory(require) { ... return module.exports } })），不是 ESM 的 import/export；lib/client.js 已改写为 factory 格式，用 require("react")。
- 是否已在运行中的 GUI 生效待确认；如看不到，重启 DSH 桌面端。

## 6. 第二轮修改（2026-12-18）

- 修复：C:\Users 按 Up 到 C:\ 时 HTTP 500。原因：官方 ctx.fs.listDir 遇到任意一个不可读子项会整目录抛错（Windows 盘根有这类目录）。宿主改为先走 ctx.fs.listDir，抛错或 resolve/stat 失败时用 node:fs 兜底逐项列举（不可读子项跳过）。
- 左侧栏：用 sidebar.session.action（hoc 槽位）在“新会话”那一行右侧加了一个黄色文件夹按钮，点击调用 ctx.sidebarRight.openTab("file-explorer") 直接打开文件查看。
- 文件界面：加了 SVG 图标（文件夹/文件/主页/上一级/刷新/箭头）、路径输入框回车跳转、文件大小显示、空/错误/加载状态。
- 冒烟测试：宿主 4 种情况通过（正常 / listDir 抛错兜底 / resolve 抛错兜底）；客户端 vm 语法与注册检查通过（tab 类型 + 两个槽位注册）。
## 7. 第三轮修改（2026-12-18）

- 宿主新增 /file-explorer/api/session-cwd?sessionId=：返回该会话 header.cwd（inject 增加 sessions）；整个 handler 包 try/catch；list 的 rawList 再抛错也会返回 JSON 500。
- 客户端：文件夹图标改为自绘 Mac 风格蓝色文件夹（目录不再用 FileTypeIcon）；顶部工具栏 = 主页(C:\Users\Administrator) / 上一级 / 刷新 / 定位（会话 cwd）；其下新增面包屑导航条（点击任一级回到该级）。
- 默认打开：挂载时先取 session cwd，有则打开它，无则打开 home。
- 注意：宿主代码（lib/index.js）不会热更新，修改后必须重启 DSH 才生效。
## 8. 第四轮修改（2026-12-18）：4栏(mac风格列) + 输入联想 + VS Code 风格图标

- 4栏（方案B，DOM 注入）：客户端在 AppFrame 网格（[data-shell-bottom] 的父元素）的中间列与右栏之间插入自己的列 div（data-file-explorer-column），把 gridTemplateColumns 从 3 轨改成 4 轨（中间加 340px）；MutationObserver 监听 DOM 变化，React 重设样式后自动补回。左侧栏文件夹按钮 = 显示/隐藏该列（默认显示）。
- 右栏仍在，原 side bar 页面不受影响。左导航 | 对话 | file区 | 右栏(sidebar) = 4栏。
- 地址栏输入联想：宿主 `GET /file-explorer/api/autocomplete?q=`：q 为空/单个字母→盘符（C:\ D:\ E:\ F:\），其余→按父目录+前缀列目录项（最多12条，目录在前）。客户端输入去抖 120ms 请求，下拉建议，点击即跳转。
- 定位键：优先用 props.useSessions + selectSessionDirectory 客户端算 cwd；否则调 /file-explorer/api/session-cwd?sessionId=。
- 文件图标：自绘 VS Code 风格——文件轮廓 + 扩展名彩色小字（MD/JS/TS/{}...），文件夹仍为 Mac 蓝色。
- 注意：宿主代码（lib/index.js）需重启 DSH 生效。
## 9. 第五轮修改（2026-12-18）

- 第4栏黑屏：推断 react-dom/client 模块是 `export default` 形态，原先 `ReactDOMClient.createRoot` 为 undefined 导致没创建根。现在 require 后自动解包 default（react / react-dom/client / session directories 都解包）；createRoot 加 onUncaughtError 把渲染错误写进栏里；缺模块时显示提示文字而不是空白。
- 字体：.fe-root 13→14px，路径/面包屑/联想 13px，文件大小 12px；按钮/输入框 26→28px。
- 后续需求（未做）：把默认 sidebar 的“查看文件内容/预览”并进本插件，以 DSH 现有文件导航为基座增强。

## 10. 第六轮（2026-12-18）

- 诊断：renderer console 事件（console.error）显示插件加载正常、createRoot 与 ColumnApp/ExplorerBody 都渲染成功，tpl=280px minmax(0px, 1fr) 340px minmax(0px, 0px)。
- 根因：AppFrame CSS 里 .centerCol{grid-column:2}、.rightbarCol{grid-column:3} 是写死的；插入第 4 栏后，我们的 el 被自动排到第 4 轨（宽度 0），而 rightbarCol 占了第 3 轨（340px 的空黑）；所以看到的是空右栏容器。
- 修复：el 设 grid-column:3; grid-row:1; 同时给 rightbar 元素内联 style.gridColumn="4"（隐藏时恢复）。另给 el 设 color:var(--dsw-alias-label-primary)、background:var(--dsw-alias-bg-base)、border-left。
- 仍未做：把默认 sidebar 的文件查看/预览并入（后续需求）。

## 11. 第七轮（2026-12-18）：列宽/预览/模糊搜索

- 单列时 .fe-cols.single .fe-col 撑满（width:auto;flex:1）；两列及以上仍 230px。
- 宿主新增 /file-explorer/api/read?path=（文本≤512KB，或 binary+size+mime）与 /file-explorer/api/raw?path=（图片等原始字节，≤16MB）。客户端点击文件→预览面板（返回按钮、文件名、大小、文本 pre 或 img；二进制提示暂不支持）。
- 宿主 /file-explorer/api/autocomplete：带 \ 或 / 仍按路径前缀补全；无分隔符的纯名字→5 分钟内存缓存目录索引（四盘、深度≤4、≤20000 条、≤3.5s），按名字包含匹配（workspace→F:\WorkSpace…；国际端→F:\WorkSpace\国际端上海）；单字母/空→盘符+前缀匹配目录。
- 工作区不是 git 仓库（无 .git）；本会话 child_process 被 EPERM 禁止，无法执行 git 命令。

## 12. 第八轮（2026-12-19）：悬浮预览 + 视图模式 + 关闭即恢复

- 预览改为独立悬浮窗：react-dom 的 createPortal 到 document.body 内 [data-file-explorer-preview] 容器（ReactDOM=unwrap(require("react-dom")); getPreviewHost(); .fe-pv-float position:fixed 右侧 520px 可拖 .fe-pv-resize 左边改宽 pvW；关闭按钮 icon("x")）。预览不再占 file 栏、不再扩列宽（移除 previewOpen 与 prePv 效果）。
- 关闭（左侧文件夹按钮）→ visible=false → el display none + removeTracks(4→3) + rightbar.gridColumn="" → 页面恢复 3 栏；预览悬浮窗独立存在（关闭它用 X）。
- 视图模式：fe-bar 新增 多列/列表/树 按钮（localStorage dsh-file-explorer:mode，默认多列）。列表模式只显示当前最深目录列表；树模式 cols[0].path 懒加载 treeKids/treeOpen，递归 renderTree；都调 openPreviewFile(full,name)。
- 图标新增 down / x；CSS 增 .fe-pv-float/.fe-pv-resize/.fe-modes/.fe-mode/.fe-tree/.fe-tree-row。

## 13. 第九轮（2026-12-21）：更多格式 + 悬浮窗拖动 + 动画

- 悬浮预览窗可拖动：.fe-pv-head onMouseDown=startPvDrag（排除按钮；getBoundingClientRect 起算，pvBox state 控制 left/top/width/height；无 pvBox 时仍 right:24;top:64;bottom:56 默认）。左边 .fe-pv-resize 调宽同时更新 pvBox。
- 格式：PDF（host mimeOf 加 .pdf→application/pdf；iframe src=/file-explorer/api/raw）；HTML（iframe sandbox="" srcDoc=content）；JSON（JSON.parse→stringify 2 美化）；md/csv 原有。
- 动画：@keyframes fe-in（.fe-pv-float/.fe-sugs 入场），.fe-row/.fe-btn/.fe-mode/.fe-crumb 背景色过渡 .12s。

## 14. 第十轮（2026-12-21）：顶部文字重叠修复

- 现象：工具栏下方导航栏/新建文件上方/顶部搜索栏/文件夹前几行文字叠在一起（m01070, m01102）。首次猜测弹性换行无效。
- 根因（推断）：.fe-root 是 height:100% 的 flex 纵向容器，子项 .fe-bar/.fe-nav/.fe-acts/.fe-notice/.fe-search 未设 flex:none（默认 shrink:1），内容超高时被压缩到内容高度以下，溢出的文字与相邻行重叠。
- 修复：.fe-root 加 overflow:hidden；.fe-root>.fe-bar/.fe-nav/.fe-acts/.fe-notice/.fe-search 设 flex:none；.fe-root>.fe-main、.fe-cols、.fe-tree 设 flex:1 1 0%;min-height:0（只让列表区伸缩滚动）。commit e5aef27 → 远端 bbe3d02。
