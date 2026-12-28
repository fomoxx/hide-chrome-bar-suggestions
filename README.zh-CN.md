# Hide/Disable Chrome Omnibox Suggestions

[English](README.md) · **简体中文**

**自动隐藏 Chrome 地址栏（Omnibox）与新标签页中的历史搜索建议，并支持屏蔽指定网站自动补全——最小化 Manifest V3 权限、零追踪、零外部请求。**

[Chrome 应用商店](https://chromewebstore.google.com/detail/mmpochobbdodlkfloecpicjaecionmgh) · [产品页](https://fomoxx.com/apps/hide-chrome-bar-suggestions/) · [更新日志](CHANGELOG.md) · [安全与隐私](SECURITY.md)

![Hide/Disable Chrome Omnibox Suggestions 总览](design/store-assets/screenshot-1-hero.png)

## 为什么做这个扩展

Chrome 移除了关闭新标签页地址栏历史下拉建议的原生开关。无论是开会共享屏幕、录屏演示，还是日常专注搜索，只要点进地址栏就会直接暴露以前的搜索记录。

**Hide/Disable Chrome Omnibox Suggestions** 会在不误删正常浏览历史的前提下，自动清理匹配的搜索历史记录，并允许你按域名或路径前缀屏蔽不想自动补全的网站。

## 核心特性

- **实时清理 + 全量回溯**：访问搜索页时自动删除对应历史记录；首次安装或点击「立即清理」时支持按时间分页扫描全部本地旧搜索（不受 30 天或单次查询条数截断限制）。
- **精准多搜索引擎支持**：默认开启 **Google**（覆盖 `google.com`、`google.co.jp`、`google.com.hk`、`google.de` 等真实地区域名），并可一键勾选 **Bing**、**百度（Baidu）**、**DuckDuckGo**、**Yahoo** 与 **Yandex**。
- **不误删普通浏览历史**：仅匹配搜索结果页（`/search`、`?q=` 等），完整保留 Google 地图、Docs、Drive、Gmail 与所有普通网页历史。
- **屏蔽自定义网站自动补全（最多 10 个）**：添加域名、显式端口或区分大小写的路径前缀（如 `x.com`、`reddit.com/r/chrome`、`bit.ly/AbC`、`127.0.0.1:8443`），添加同时自动清理已有匹配记录。内置公共后缀与共享云根域拦截，且不通配任意子域名，防止跨租户误删。
- **克制的原生风格弹窗**：支持浅色 / 深色模式与中英双语切换，直接展示运行状态、累计清理条数、一键清理与内置 30 秒排查清单。

### 屏蔽指定网站自动补全

![屏蔽自定义网站自动补全](design/store-assets/screenshot-2-custom-sites.png)

### 多搜索引擎与浅色 / 深色模式

![多搜索引擎与深浅色界面](design/store-assets/screenshot-3-engines-dark.png)

### 透明边界与内置排查指南

![零追踪隐私说明与内置排查清单](design/store-assets/screenshot-4-privacy-help.png)

## 安装与本地开发

- **从 Chrome 应用商店安装（推荐）**：[前往 Chrome 应用商店安装](https://chromewebstore.google.com/detail/mmpochobbdodlkfloecpicjaecionmgh)

零依赖、无需构建步骤；仅运行单元测试需要 Node.js 22+：

```sh
# 运行单元测试
node --test tests/extension.test.mjs

# 打包可上传 Chrome 应用商店的 zip 至 dist/
bash scripts/package.sh
```

- **在 Chrome / Chromium 本地加载**：
  1. 打开 `chrome://extensions`
  2. 开启右上角 **开发者模式**
  3. 点击 **加载已解压的扩展程序**，选择本仓库根目录

## 隐私与权限

扩展本身**零外部网络请求、零统计埋点、零第三方脚本**。

| 权限 | 用途 |
| :--- | :--- |
| `history` | 通过 `chrome.history.search`、`chrome.history.getVisits` 与 `chrome.history.deleteUrl` 查询并删除匹配的搜索引擎或用户自定义站点记录。 |
| `storage` | 使用独立的 `chrome.storage.local` 键分别保存本地配置（开关、搜索引擎、自定义网站、语言）与清理统计，互不覆盖。 |

不申请任何网页主机权限、不申请 `tabs` 权限，也不读取任何网页正文。

> **关于 Chrome 同步的说明**：当你开启了 Chrome「历史记录」同步时，Chrome 原生的 `chrome.history.deleteUrl()` 会通过 Google Sync 将删除操作同步到其他已登录设备（`DeleteLocalAndRemoteUrl`）。扩展本身不会连接任何服务器；如希望删除仅保留在当前设备，请在 `chrome://settings/syncSetup` 中关闭「历史记录」同步。

## 常见问题：为什么还是看到建议？

1. **时钟图标（旧搜索记录）**：打开扩展弹窗，点击「立即清理」即可扫清本地较早的搜索记录。
2. **删完又自动冒出来**：Chrome 历史同步或 Google「网络与应用活动」会从云端恢复记录，请在 `chrome://settings/syncSetup` 关闭「历史记录」同步。
3. **星标 / 地球 / 放大镜图标**：来自书签、已打开标签页或 Chrome 在线搜索预测（扩展无法拦截服务端预测），可在 `chrome://settings/syncSetup` 关闭「自动补全搜索字词和网址」。

## 参与贡献与开源协议

欢迎提交 Issue 或 Pull Request，请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

基于 [MIT License](LICENSE) 开源 © 2026 [fomoxx](https://fomoxx.com/)。
