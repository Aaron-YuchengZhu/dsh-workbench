# DSH File Explorer — Phase 0 环境核验报告（v2）

- 日期：2026-12-18（Asia/Shanghai）
- 阶段：Phase 0，只读探索：未修改 DSH 源码、未安装依赖、未创建插件、未改动任何现有配置
- 会话工作区：F:\WorkSpace\dsh-File-Exporer（本报告为工作区内唯一新建文件）
- 本版相对 v1：v1 只能读已安装的第三方插件；v2 直接从运行中的 app.asar 解出了官方 @deepseek-ai 包的源码（412 个包，全部 0.3.0-rc.2），修正了 v1 的"未发现官方目录选择器 / 未发现 ctx.fs"等结论。勘误清单见文末《修订记录》。

## 证据等级说明

- [已验证-运行] = 本会话实际读到的运行数据 / 日志 / 文件内容。
- [已验证-源码] = 从 app.asar 中官方包的 src 源码或类型声明（或已安装插件源码）直接读到。
- [推测] = 基于多条证据的合理推断，未直接读到实现。
- [未知] = 本会话无法确认，需要 Phase 1 实测。

注：下文的 asar 路径写作 asar://node_modules/@deepseek-ai/<包>/<文件>，表示 app.asar 内该包的文件。

---

## 1. 当前环境真实信息

### 1.1 运行版本（[已验证-运行]）

来源：C:\Users\Administrator\.dsh\logs\desktop-next.log 第 469 行：

    2026-12-17T23:55:07.451Z [info] [electron] run.start {"version":"2.0.28-next","platform":"win32","electron":"44.11.5","node":"v24.22.3","safeMode":false,"dsh":"0.3.0-rc.2","elevated":true,"elevationType":"default"}

- DSH 核心版本：0.3.0-rc.2（asar 内 412 个 @deepseek-ai 包全部为 0.3.0-rc.2）
- 桌面壳：dsh-desktop-next 2.0.28-next；Electron 44.11.5；Node v24.22.3；win32；elevated
- 桌面壳仓库：github.com/anywhere-labs/deepseek-harness-desktop（asar://package.json）
- 核心仓库：github.com/deepseek-ai/deepseek-harness（官方各包 package.json 里的 repository 字段）
- 更新源：D:\DeepSeek Harness\DSH NEXT\resources\app-update.yml：owner=anywhere-labs, repo=deepseek-harness-desktop

### 1.2 安装形态与读取方式（[已验证-运行] + [已验证-源码]）

- Electron 桌面应用，安装目录 D:\DeepSeek Harness\DSH NEXT\；核心源码在 resources\app.asar（380,512,227 字节）。
- asar 格式（实测）：字节 4-7（LE）= header 区长度 11,469,264；字节 12-15 = JSON 长度 11,469,255；JSON 从第 16 字节开始；数据区起点 = 8 + 11,469,264 = 11,469,272；文件内容偏移 = 数据区起点 + header 中该文件记录的 offset。
- asar 根目录结构：node_modules / assets / build / cordis.patch.yml / desktop-runtime.json / host.cordis.patch.yml / lib / package.json / scripts。
- 读取工具限制：OPS 的 ops_read_files 无法读 asar 成员（报错 ARCHIVE_MEMBER_UNSUPPORTED）；在本会话的 Node REPL（运行在 Electron 内）里用 Electron 的 original-fs 模块可以直接读 app.asar 原始字节并解析 header。这是本报告 v2 全部源码级证据的来源。
- 用户数据目录：C:\Users\Administrator\.dsh\（profiles / logs / storages / dsh-market 等）。

### 1.3 Web GUI（[已验证-运行]）

- GUI 地址 http://127.0.0.1:55291，直接 GET 返回 401 与 "Connect to this Host" 页面。
- desktop-preferences.json：browserAccess=true, networkExposure=lan, port=0, developerTools=true。
- desktop-locale.json：{"desktop":"zh"}。

---

## 2. 插件开发机制

### 2.1 插件是什么（[已验证-源码]）

DSH 插件是普通 npm 包，用官方 CLI 安装进某个 profile：

    dsh plugin --profile <name> add <package>      # 也可传本地路径

- 依赖注入框架：Cordis（@deepseek-ai/cordis 4.2.0）。桌面壳自身也用 cordis-plugin-loader / cordis-plugin-group / cordis-plugin-include / cordis-plugin-timer 装载插件。
- 安装由 pnpm 完成（nodeLinker=hoisted，store 在 C:\Users\Administrator\AppData\Local\pnpm\store\v11）。
- 桌面壳的命令行适配在 asar://lib/plugin-cli.js，调用 @deepseek-ai/dsh-plugin-manager/operations 的 runPluginCommand。

当前 desktop profile（C:\Users\Administrator\.dsh\profiles\desktop\package.json）已装插件：

    @deepseek-ai/dsh-hooks-claude-code 0.3.0-rc.2 | @liustack/modlens 3.28.1
    @nanmicoder/dsh-agent-teams 0.1.34 | @wenaixi/dsh-ponytail 5.6.11
    billion-context 0.1.219 | dsh-better-sidebar 0.35.1 | dsh-connect-trae 4.19.21
    dsh-connect-workbuddy 5.40.0 | dsh-crew 0.13.0 | dsh-deepseek-cost-monitor 1.1.1
    dsh-ops 0.5.8 | dsh-windows-mcp 0.2.23

该 profile 的 dsh.profile.bundles 列表决定装载顺序（见 2.2）。

### 2.2 package.json 的 dsh 字段与挂载（[已验证-源码]）

    "dsh": {
      "bundle": { "patch": "./cordis.patch.yml" },
      "client": {
        "platform": "web",
        "inject": ["@deepseek-ai/dsh-client-locale", "@deepseek-ai/dsh-client-ui-slots", "..."]
      },
      "manifestVersion": 1
    }

- bundle.patch：宿主侧 cordis 加载器的补丁文件。
- client.inject：浏览器侧挂载前必须注入的服务（包名）；client.platform=web 表示 Web 前端插件；immediately 表示立即挂载。
- profile 根 cordis.yml 是空数组；装载顺序：dsh.profile.bundles 各 bundle -> cordis.patch.yml -> --patch 覆盖层。
- cordis.patch.yml 形态（dsh-better-sidebar 实例）：

      - insert:
          - id: better-sidebar
            name: 'dsh-better-sidebar'
            config: { ... }
            disabled: false     # 也支持 !!js 表达式条件禁用

### 2.3 入口与导出（[已验证-源码]）

- 宿主入口： "main": "lib/index.js"（ESM，type=module），导出 name / inject / Config / apply(ctx, config?)。示例签名（dsh-better-sidebar）：

      export const name = "dsh-better-sidebar"
      export const inject: string[]
      export function apply(ctx: Context, config?: SidebarConfig): void

- 客户端入口：exports["./client"] 指向 lib/client.js，导出 inject / apply(ctx: ClientContext)。客户端 Context 提供 slots、locale、sidebarRightTabs、contextMenus 等服务。
- 官方包一般同时导出 "./package.json"、"./locale/*.json"，有的再导出 "./types"、"./client"。

### 2.4 UI 注册、槽位与卸载（[已验证-源码]）

官方 UI 组合体系（@deepseek-ai/dsh-client-ui-slots 的 README 与源码）：

- 普通 Slot：由父组件声明扩展位，插件用 ctx.slots.register(...) 注册组件，用 ctx.slots.inject(name, factory) 注入数据；共五种 kind：single / list / keyed / chain / hoc。
- 可复用组件工厂（Component Factory）：在 SlotFactoryMap 中声明类型，用 ctx.slots.registerFactory() 安装，调用方用 renderFactorySlot(name, input, options) 渲染，Factory 内部用 useFactorySlot 读取局部选择。
- 真实注册示例（@wenaixi/dsh-ponytail/lib/client.js）：

      ctx.locale.register(NS, { zh: ZH, en: EN });
      ctx.slots.inject("plugins.bundle.config", function () {
        return ctx.slots.register(
          { name: "plugins.bundle.config", key: "@wenaixi/dsh-ponytail", locale: NS, inject: face }, ...);
      });

- 卸载：cordis Context 的 effect/on 回调返回 disposer 即完成注销（context-types 注释：an effect body must return a disposer）。

### 2.5 侧边栏 / 页面 / 菜单扩展入口（[已验证-源码]）

- 右侧边栏标签页注册表：ctx.sidebarRightTabs.register(...)（@deepseek-ai/dsh-client-ui-sidebar-right 的 README）。官方文件页 dsh-client-ui-sidebar-files 的注册写法：

      ctx.sidebarRightTabs.register({ kind: 'files', id: '@deepseek-ai/dsh-client-ui-sidebar-files', band: 'builtin', ... })

- 右侧边栏导航控制器：ctx.sidebarRight。
- 命令：插件可注册命令（官方有 workspace.files 命令，打开/聚焦文件页）。
- 右键菜单：@deepseek-ai/dsh-client-ui-context-menu 提供 ctx.contextMenus 服务；第三方插件在 dsh.client.inject 里声明它并注入 contextMenus，可给文件/目录/会话/工作区/URL/图片/面板加右键动作，无需导入 React 组件，插件卸载后贡献自动消失。
- 独立页面：右侧边栏的 tab 页（files page）是官方提供的"页面"形态；是否存在全屏独立页面的专门 API 本会话未直接读到 [未知]。

---

## 3. 前端技术栈

- React 实际版本：19.3.1（asar://node_modules/react/package.json；asar 内唯一一份 react）。官方描述（dsh-client-ui-react）："React, React DOM, and TanStack Virtual, provided to the browser module table by one replaceable row"。说明前端模块通过"浏览器模块表"提供 React，插件用裸模块名 import 'react' 即可。
  - 注意：部分第三方插件 package.json 的 peerDependencies 写 react ^18.2.0（如 dsh-better-sidebar、dsh-ponytail），但运行时实际是 React 19.3.1。
- TypeScript：官方包发布 src 与 lib/types；第三方插件用 tsc / vite 构建。
- 官方 UI 组件（@deepseek-ai/dsh-client-ui-primitives，0.3.0-rc.2）导出（部分）：Button, Checkbox, Input, Switch, Menu / MenuItemButton / MenuSurface / MenuGroup, Modal, HoverCard, Tooltip, Toast, SegmentedControl, SegmentedTabs, JsonTree, FileTypeIcon, CodeFileIcon, DropZone, SearchField, DisclosureRow, AnimatedRows, PathLabel, RiskConfirmation, StateDot, Tag, Pill 等。
  - Tree：primitives 里没有通用文件树；官方文件树来自 dsh-client-ui-sidebar-files，作为 Component Factory 复用：renderFactorySlot('sidebar.files.tree', input, TREE_OPTIONS)；输入类型 FileTreeInput { root, entries, expanded, onToggle(entry, expanded), onOpen(entry), directories?, highlight?, canOpen?, rowTriggerProps? ... }。它不导出组件值，只导出类型。
  - Table：primitives 中未发现 Table 组件 [已验证-源码-未见]。
  - Dialog：Modal（primitives）；目录选择对话框是 Component Factory 'directory.browser.dialog' / 'directory.browser.web'（见第 5 节）。
  - ContextMenu：dsh-client-ui-context-menu（服务 ctx.contextMenus）+ Menu 系列组件。
- 图标库：官方用内置 FileTypeIcon / CodeFileIcon；第三方插件用 react-icons 5.7.0。
- CSS：普通 CSS 或 CSS Module（如 dsh-client-ui-directory-picker-browse 的 src/client/DirectoryBrowser.module.css）；未发现 tailwind。
- 最佳可参考插件：
  - UI + 侧栏 + 文件树模板：dsh-better-sidebar（第三方，0.35.1）。
  - 官方文件页参考：dsh-client-ui-sidebar-files（asar 源码可读）。
  - 官方目录选择器参考：dsh-client-ui-directory-picker-browse / dsh-host-directory-picker-*。

---

## 4. 文件系统访问能力

### 4.1 三种环境（保持区分）

1. Harness Workspace：本会话 F:\WorkSpace\dsh-File-Exporer（workspace-write 沙箱）。注册表 C:\Users\Administrator\.dsh\storages\workspace.json 存有多个根：default-workspace、F:\WorkSpace\HKO_Audit、Color、镀膜加硬、BarCode、XR项目部、dsh-File-Exporer。
2. Harness 宿主机本地文件系统：Electron/Node 进程所在的 Windows 机器（C:/D:/F:）。宿主机插件在这里运行，可访问 OS 用户可访问的路径（受具体 fs 后端/沙箱后端约束）。
3. 用户浏览器所在机器的文件系统：浏览器沙箱内，插件前端不能直接访问；只能走宿主服务。本会话未发现官方接口直接浏览浏览器本地盘。

### 4.2 ctx.fs — 确实存在（[已验证-源码]）

来自 @deepseek-ai/dsh-fs 的 src/index.ts：

    declare module '@deepseek-ai/cordis' {
      interface Context { fs: FileSystem }
    }
    export abstract class FileSystem extends Service { constructor(ctx) { super(ctx, 'fs') } ... }

FileSystem 方法（源码中同名）：

- resolve(path, { cwd?, signal? }): Promise<FsTarget> — 解析为稳定 target
- processPath(target) / processPathFromHostPath(hostPath) / fileUrl(target)
- contains(parent, child): boolean — 规范包含判断（判断 child 是否在 parent 内）
- stat(target, signal?): Promise<FsInfo | undefined> — { version, type: 'file'|'directory'|'other', size? }
- lstat(path, { cwd? }, signal?) — 不跟随末尾符号链接，可报告 symlink
- listDir(target, signal?): Promise<FsDirEntry[]> — 直接子项 { name, type, target, version?, size? }
- readText(target, signal?) / streamText(target, signal?)
- readBytes(target, signal, maxBytes) / readByteRange(target, {offset,length}, signal?)
- writeText(target, content, expected?, signal?, sandboxPolicy?)
- writeBytes(target, data, expected?, signal?, sandboxPolicy?)
- editText(target, edit, expected?, signal?, sandboxPolicy?)
- patchText(target, hunks, expected?, signal?, sandboxPolicy?)
- deleteFile(target, expected?, signal?, sandboxPolicy?)
- moveFile(source, destination, options, signal?, sandboxPolicy?)
- watch(target, changed, signal): Promise<() => Promise<void>> — 基类默认抛 FS_IO_ERROR "Filesystem watching is not supported by this provider"；具体后端可覆盖
- sandboxMode: getter — 后端默认沙箱模式（undefined 表示不限制）

后端包（均在 asar 中，0.3.0-rc.2）：
- @deepseek-ai/dsh-fs-local —— 本地文件系统后端（含 win32 安全描述符辅助：Koffi 懒加载 Win32 ReplaceFileW/GetFileSecurityW 等）
- @deepseek-ai/dsh-fs-sandbox —— 沙箱写入后端
- @deepseek-ai/dsh-fs-exec-host —— 工具执行宿主的文件系统
- @deepseek-ai/dsh-fs-patch / dsh-fs-observation-policy —— 策略相关

### 4.3 面向客户端的文件 RPC（[已验证-源码]）

@deepseek-ai/dsh-api-workspace-files 的 WorkspaceFiles 远程服务（会话作用域）提供：
- read(scope, path, range, signal) — 文本按行分页
- readBytes(scope, path, options, signal) — 字节区间
- stat(scope, path, signal)
- list(scope, path, signal) — 单层目录（workspace 路径语法）
- search(scope, request, signal)
- changes(scope, path, signal)
- list 用 workspace 路径；read/stat/readBytes/changes 用执行世界里的绝对路径。

与第三方插件 dsh-better-sidebar 的 fs API 对比：后者直接使用 node:fs（宿主侧）且其 /sidebar/api/fs.* 不做 workspace 包含检查（README 原文承认）。官方 dsh-fs 则提供 contains() 做包含判断。

### 4.4 watch、Windows 盘符、UNC、权限

- watch：官方文件页 README 说 "The root and expanded directories refresh from direct-entry watches or on reload"，说明实际运行中目录监听可用；其具体由哪个后端实现（dsh-fs-local 覆盖 watch）本会话未逐行确认 [未知-细节]。
- Windows 盘符：C:、D:、F: 已验证可读；E: 未测 [未知]。
- UNC 路径：未测 [未知]。
- 权限：dsh-better-sidebar 的 HTTP 路由在 Host 头 + connection.admit 信任围栏之后（已验证-源码），但无 workspace 包含检查。官方 dsh-fs 提供 contains()；Agent 工具的 fs 另有 FS_SANDBOX_DENIED 沙箱拒绝（日志已验证）。

### 4.5 官方现成的文件浏览器（[已验证-源码]）

@deepseek-ai/dsh-client-ui-sidebar-files：右侧边栏的 workspace 文件浏览器（"files" 页 + 每个 pane 的一棵 workspace 树 + 搜索 + 直接条目 watch 刷新）。它通过 ctx.sidebarRightTabs.register 注册 kind: 'files' 的标签页，并暴露可复用 Factory 'sidebar.files.tree'。它的树根是"当前会话 workspace"。

---

## 5. 本机目录授权能力（官方已有！）

### 5.1 官方 Directory Picker 服务（[已验证-源码]）

@deepseek-ai/dsh-host-directory-picker 的 src/index.ts：

    declare module '@deepseek-ai/cordis' {
      interface Context { directoryPicker: DirectoryPicker }
    }
    export abstract class DirectoryPicker extends Service {
      constructor(ctx) { super(ctx, 'directoryPicker') }
      abstract capability(): DirectoryPickerCapability
    }

capability() 返回两种形态之一（判别联合 kind）：

- native（宿主显示器上的 OS 目录选择器）：

      interface DirectoryPickerNativeCapability {
        kind: 'native'
        pick(signal: AbortSignal): Promise<string | null>   // 取消返回 null
      }

- browse（应用内目录浏览器，远程客户端也可用）：

      interface DirectoryPickerBrowseCapability {
        kind: 'browse'
        list(path?: string, signal?: AbortSignal): Promise<DirectoryListing>
        createDirectory(path: string, name: string): Promise<string>
      }

DirectoryListing { path, home, crumbs: DirectoryEntry[], entries: DirectoryEntry[], truncated }；DirectoryEntry { name, path, hidden }。

错误码：directory-unreadable / directory-exists / directory-create-failed（DirectoryPickerError）。

### 5.2 官方后端与自适应（[已验证-源码]）

- @deepseek-ai/dsh-host-directory-picker-native —— 原生选择器：Windows 走 Win32 文件夹对话框（src/win32-dialog*.ts，独立子进程 worker + 主线程 driver + abort 关闭窗口）；macOS 走 osascript JXA panel；标题 "Select Workspace Directory"。源码注释写的是 native single-directory chooser（单目录选择），未发现多选支持。
- @deepseek-ai/dsh-host-directory-picker-browse —— 应用内浏览后端（list/createDirectory），远程可用。
- @deepseek-ai/dsh-host-directory-picker-auto —— 启动时探测宿主环境（是否 SSH 启动、bind host、显示会话、chooser 二进制是否存在），选 native 或 browse 后端挂载，并把结果广播给页面。

### 5.3 官方客户端 UI（[已验证-源码]）

@deepseek-ai/dsh-client-ui-directory-picker-browse 在 SlotFactoryMap 中注册两个 root 作用域的 Component Factory：
- 'directory.browser.web' —— 适配 workspace 目录流程（props 为 DirectoryFlowOwnerProps）
- 'directory.browser.dialog' —— 可复用应用内目录对话框（调用方提供自己的 listing 源：listDirectory / createDirectory 与回调）

注：第三方插件使用该对话框时需要按 Factory 约定渲染（或用自己的对话框 + ctx.directoryPicker.capability()）。

### 5.4 多根目录（结论）

- pick(signal) 每次只返回一个绝对路径；browse 后端也是单路径。官方没有"一次选多个根"的 API。
- 但官方 workspace 注册表本身保存多个根（workspace.json 已验证）。
- 所以仍建议做独立的 Root Registry 方案：

1. 新建 Root Registry（宿主服务，如 ctx.fileExplorerRoots），持久化到 profile 私有目录（如 <profile>/file-explorer/roots.json），每条 { id, path, dialect: 'win32'|'posix', addedAt, label }。
2. 添加根的入口：用 ctx.directoryPicker.capability()：native 调 pick()；browse 用 list/createDirectory 做应用内选择（或复用 'directory.browser.dialog' Factory）。可重复调用实现多根。
3. 每个前端文件请求携带 rootId，服务端用 ctx.fs.resolve(root.path) 得到 rootTarget，用 target=ctx.fs.resolve(reqPath) 并用 ctx.fs.contains(rootTarget, target) 校验，拒绝越界。这是官方 API 提供的包含检查，弥补 dsh-better-sidebar 路由的缺口。
4. 根列表变更通过 cordis 事件推送到客户端 store（useSyncExternalStore 模式）。

---

## 6. 可复用的官方 API 清单

| 能力 | 入口 | 证据 | 来源 |
| --- | --- | --- | --- |
| DI / 生命周期 | @deepseek-ai/cordis 4.2.0 Context: get/provide/inject/effect/on/emit/logger/isolate | 源码 | 各包源码 |
| 宿主插件契约 | name / inject / Config / apply(ctx, config?) | 源码 | dsh-better-sidebar, dsh-host-directory-picker |
| 客户端插件契约 | inject: string[] / apply(ctx: ClientContext) | 源码 | dsh-ponytail, dsh-client-ui-directory-picker-browse |
| 文件系统服务 | ctx.fs (FileSystem): resolve/stat/lstat/listDir/readText/readBytes/writeText/editText/deleteFile/moveFile/watch/contains/fileUrl | 源码 | asar://node_modules/@deepseek-ai/dsh-fs/src/index.ts |
| 目录选择服务 | ctx.directoryPicker.capability() -> native.pick() / browse.list()+createDirectory() | 源码 | asar://.../dsh-host-directory-picker/src/index.ts |
| 自适应目录选择 | dsh-host-directory-picker-auto | 源码 | 同包 |
| 应用内目录对话框 | Factory 'directory.browser.dialog' / 'directory.browser.web' | 源码 | dsh-client-ui-directory-picker-browse |
| 官方文件页 | ctx.sidebarRightTabs.register({kind:'files',...}) + Factory 'sidebar.files.tree' | 源码 | dsh-client-ui-sidebar-files |
| 右侧边栏 | ctx.sidebarRight / ctx.sidebarRightTabs | 源码 | dsh-client-ui-sidebar-right README |
| 右键菜单 | ctx.contextMenus（dsh-client-ui-context-menu） | 源码 | 同包 README |
| 槽位/工厂 | ctx.slots.register / inject / registerFactory / renderFactorySlot | 源码 | dsh-client-ui-slots README + 源码 |
| 国际化 | ctx.locale.register(ns, {zh,en}) | 源码 | dsh-ponytail, client-ui-* |
| 文件 RPC | workspaceFiles: list/stat/read/readBytes/search/changes | 源码 | dsh-api-workspace-files |
| 系统打开/定位 | ctx 'openInApp' / dsh-client-ui-open-in-app, dsh-host-open-in-app | 源码 | 已安装插件类型 + 官方包 |
| 安装 | dsh plugin --profile <name> add <package> | 源码 | cordis.patch.yml 注释 |
| React/虚拟滚动 | dsh-client-ui-react (React 19.3.1 + TanStack Virtual) | 源码 | asar://node_modules/@deepseek-ai/dsh-client-ui-react/package.json |

---

## 7. 不支持或尚未确认的能力

- [未知] UNC 路径（\\server\share）与 E: 盘访问。
- [未知] dsh-fs-local 是否逐行实现了 watch（官方文件页说明监听可用，但本会话未读 dsh-fs-local 的 watch 实现）。
- [未知] 是否存在全屏"独立页面"的一级入口（目前确认的是右侧边栏 tab 页这种页面形态）。
- [未知] 原生目录选择器是否支持多选（源码称 single-directory chooser，未见多选）。
- [未知] dsh-fs 的远程/执行宿主后端（dsh-fs-exec-host）对远程环境文件的具体行为。
- [未知] 浏览器所在机器文件系统无直接访问接口（浏览器沙箱限制，未见官方接口）。
- [已验证-未见] primitives 中没有通用 Table 组件，没有通用文件树组件（文件树只在 dsh-client-ui-sidebar-files 以 Factory 提供）。
- [注意] dsh-better-sidebar 的 /sidebar/api/fs.* 路由无 workspace 包含检查（其 README 自述）；使用官方 ctx.fs.contains 可自建授权根校验。

---

## 8. 推荐的实际技术架构

cordis 双端插件 + 官方服务：

    dsh-file-explorer/
    |-- package.json         # dsh.bundle.patch + dsh.client.inject + exports
    |-- cordis.patch.yml     # - insert: { id: file-explorer, name, config }
    |-- lib/
    |   |-- index.js         # 宿主入口: name/inject/Config/apply(ctx, config)
    |   +-- client.js        # 客户端入口: inject/apply(ctx: ClientContext)
    |-- lib/types/**/*.d.ts
    |-- src/
    |   |-- host/roots.ts    # Root Registry（授权根持久化 + ctx.fs.contains 校验）
    |   |-- host/picker.ts   # 调用 ctx.directoryPicker.capability()
    |   |-- host/fs-api.ts   # 基于 ctx.fs 的 listDir/stat/read/watch
    |   |-- client/slots.ts  # 注册侧边栏 tab / 面板
    |   +-- client/Explorer.tsx
    +-- locale/{zh,en}.json

- 宿主侧：inject 需要的 cordis 服务（如 ['webServer','sessions','connection','fs','directoryPicker']，具体服务名按 Phase 1 验证）；不新增依赖。
- 授权根：Root Registry 持久化 + 每次请求 ctx.fs.contains(rootTarget, target) 校验（多根多次调用 ctx.directoryPicker.capability() 的 pick/list）。
- 目录选择 UI：native 走 pick()；browse 走 list()/createDirectory() 或复用 Factory 'directory.browser.dialog'。
- 文件树：可选 (a) 复用 Factory 'sidebar.files.tree'（需按其 FileTreeInput 组织 entries/expanded/onToggle/onOpen）；或 (b) 自写树组件。数据来自 ctx.fs.listDir 或 workspaceFiles remote。
- 入口：用 ctx.sidebarRightTabs.register 注册右侧边栏标签页（与官方 files 页同形态）；右键菜单用 ctx.contextMenus。
- 监听：ctx.fs.watch(target, changed, signal)（若本地后端支持；否则前端手动刷新）。

---

## 9. 最小插件模板

package.json（关键字段）：

    {
      "name": "dsh-file-explorer",
      "version": "0.0.1",
      "type": "module",
      "main": "lib/index.js",
      "exports": {
        ".": "./lib/index.js",
        "./client": "./lib/client.js",
        "./package.json": "./package.json"
      },
      "dsh": {
        "bundle": { "patch": "./cordis.patch.yml" },
        "client": {
          "platform": "web",
          "inject": ["@deepseek-ai/dsh-client-locale", "@deepseek-ai/dsh-client-ui-slots"]
        },
        "manifestVersion": 1
      },
      "peerDependencies": {
        "@deepseek-ai/cordis": "^4.2.0",
        "react": "^19.0.0",
        "react-dom": "^19.0.0"
      }
    }

cordis.patch.yml：

    - insert:
        - id: file-explorer
          name: 'dsh-file-explorer'
          config: {}

lib/index.js（宿主）：

    export const name = 'dsh-file-explorer';
    export const inject = ['fs', 'directoryPicker'];
    export function apply(ctx, config = {}) {
      ctx.effect(() => {
        // 注册授权根服务 / 路由；用 ctx.fs 与 ctx.directoryPicker
        return () => {};
      });
    }

lib/client.js（浏览器）：

    import React from 'react';
    export const inject = ['@deepseek-ai/dsh-client-locale', '@deepseek-ai/dsh-client-ui-slots'];
    export function apply(ctx) {
      // 用 ctx.slots / ctx.sidebarRightTabs / ctx.contextMenus 注册界面
    }

注：具体槽位名、sidebarRightTabs 参数、客户端服务名在 Phase 1 对照官方 README/源码定稿。

---

## 10. 下一阶段（Phase 1）实施建议

1. 先做一个最小 PoC 插件：装在 desktop profile，挂一个右侧边栏 tab（ctx.sidebarRightTabs）并用 ctx.fs.listDir 列出当前 workspace 根的一层；验证插件装载、卸载、客户端 inject。
2. 验证目录选择：在 Windows 上确认 ctx.directoryPicker.capability() 实际是 native 还是 browse，调 pick()/list() 试试；确认多根流程（重复 pick）。
3. 实现 Root Registry + ctx.fs.contains 包含校验（安全前提，先于 UI）。
4. 文件树：先评估复用 Factory 'sidebar.files.tree' 与自写树的成本；接 ctx.fs.listDir 与 watch。
5. 实测 UNC 路径、E: 盘、watch 可用性。
6. 文档用中文；代码/注释/提交信息用英文；测试框架与命令在开工前定下并写入 PRD。

---

## 修订记录（v1 -> v2，2026-12-18）

v2 基于直接解析 app.asar 得到的官方源码，对 v1 的修正如下：

1. 第 4.2 节：v1 写"ctx.fs 不存在（无 ctx.fs 成员）"——**更正**：ctx.fs 存在（@deepseek-ai/dsh-fs 的 FileSystem 服务，含 listDir/stat/readText/watch/contains 等）。v1 只查了第三方插件的结构化 Context 类型。
2. 第 5 节：v1 写"未发现官方 Directory Picker"——**更正**：官方有 ctx.directoryPicker 服务与 native / browse 两套后端（含 Windows 原生文件夹选择器），及客户端 Factory 'directory.browser.dialog'。
3. 第 3 节：v1 写 React 18.2.0——**更正**：实际打包的 react 为 19.3.1（第三方插件 peerDeps 仍写 ^18.2.0）。
4. 第 3 节：补充官方 primitives 组件清单（Menu/Modal/JsonTree 等；无 Table、无通用文件树），以及官方文件树 Factory 'sidebar.files.tree'。
5. 第 2.5 节：补充 ctx.sidebarRightTabs（右侧边栏标签页注册）、ctx.contextMenus（右键菜单）、ctx.slots.registerFactory/renderFactorySlot。
6. 第 4.3 节：补充面向客户端的 workspaceFiles RPC（list/stat/read/readBytes/search/changes）与官方文件页 dsh-client-ui-sidebar-files。
7. 第 1 节：补充 asar 格式实测值（header 11,469,264；数据区起点 11,469,272；412 个 @deepseek-ai 包；根 package.json 名称 dsh-desktop-next 2.0.28-next）与 original-fs 读取方法。
8. 第 7 节：未知项缩减为 UNC/E 盘、watch 后端实现细节、全屏独立页 API、原生多选等。
