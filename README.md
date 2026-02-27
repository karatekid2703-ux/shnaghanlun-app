# 《伤寒论》智能辨证 APP（项目骨架）

## 这是什么
- 一个面向小白的入门项目：输入症状 → 匹配《伤寒论》方剂 → 展示原文依据、组成和煎服法。
- 先不搭建复杂后端，数据用本地 JSON 存储，方便你尽快“跑起来”。

## 技术选型（通俗解释）
- 前端：建议用 React Native + Expo（新手友好）。
  - 原因：
    - 一套代码同时面向 Android/iOS；Windows 上先跑 Android，iOS 以后再说（需要 Mac）。
    - Expo 上手最简单：扫码就能在真机上预览，生态资料多。
  - 以后如果你想要“更原生”的能力，可一键从 Expo 弹出（eject）。
- 数据/后端：先用本地 JSON 文件（/data/shanghan_sample.json）。
  - 原因：
    - 没有服务器也能用，操作简单、稳定可靠。
    - 后续再把 JSON 数据迁移到数据库或接口即可。
- AI 集成（后续）：
  - 方案思路：把用户输入的症状做成“提示词”，调用大模型 API（如 OpenAI、通义、DeepSeek 等），让模型做“症状→条文/方剂匹配”的排序/解释；模型只做“辅助推荐”，最终仍以条文映射表为准。

## 目录结构（当前）
```
.
├─ src/                 ← 将来放业务代码（页面、逻辑）
├─ components/          ← 将来放通用组件（按钮、列表项等）
├─ data/
│  └─ shanghan_sample.json  ← 示例数据（你可以先用它练习）
└─ README.md
```

## 下一步怎么做（一步步来）
1) 安装必备软件（见下方“环境准备”）。  
2) 在此目录初始化 Expo 工程：

```powershell
npx create-expo-app@latest . --template blank
```

3) 启动项目：
```powershell
npm start
```
- Android：用 Android Studio 打开模拟器，或用真机 USB 调试；
- iOS：需要 Mac（或真机使用 Expo Go 扫码）。

4) 在 React Native 中使用本地 JSON：
   - 将 `data/shanghan_sample.json` 作为静态资源导入：

```javascript
// 示例（在任意 js/tsx 文件中）
import sample from '../data/shanghan_sample.json';
console.log(sample.length); // 查看数据条数
```

5) 建议的第一个页面：
   - 页面上放一个输入框（或若干症状勾选项），
   - 点击“匹配方剂”，从 JSON 中按“symptom_keywords”做最简单的包含匹配，
   - 列出匹配到的方剂卡片，展示“原文、组成、煎服法”。

## 环境准备（Windows）
- Node.js LTS（必装）：
  - 下载：https://nodejs.org/zh-cn
  - 或命令安装：
    ```powershell
    winget install OpenJS.NodeJS.LTS
    ```
- Git（推荐）：
  - 下载：https://git-scm.com/download/win
  - 或命令安装：
    ```powershell
    winget install Git.Git
    ```
- Android Studio（用于 Android 模拟器/SDK）：
  - 下载：https://developer.android.com/studio
  - 安装后用 SDK Manager 安装最新 Android SDK 和 Emulator；用 AVD Manager 创建一个虚拟设备。
- Expo（无需全局安装 CLI）：
  - 初始化命令见上：`npx create-expo-app@latest .`
  - 启动：`npm start`
  - 手机上安装 Expo Go（Android/iOS 应用商店皆可），扫码预览。

> iOS 开发/打包需要 macOS 和 Xcode；Windows 暂时只能真机通过 Expo Go 预览 iOS。

## 关于数据准确性与合规
- 本项目仅作学习/参考，不提供诊疗建议。
- JSON 中的样例配方、剂量与条文仅作演示，正式发布前需由中医专业人士审核。

---

祝你学习顺利！如果你愿意，我可以在你完成 Expo 初始化后，继续帮你写“症状匹配 → 方剂列表”的第一个页面。 
