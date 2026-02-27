# 伤寒论智能辨证 Android APK 构建指南

## 🎯 项目状态
✅ **Java环境**: 已就绪 (17.0.12)
✅ **Capacitor配置**: 已完成
✅ **Android平台**: 已添加
✅ **Web构建**: 成功完成
✅ **资源同步**: 已完成

## 📱 应用功能
- 🔍 智能症状匹配
- 💊 33个核心经方
- 💡 127条经典加减法
- 🎨 美观的UI界面
- 📱 移动端适配

## 🚀 构建步骤

### 1. 安装Android SDK (必需)
由于Android SDK未完全安装，您需要：

#### 选项A: 安装Android Studio (推荐)
1. 下载并安装 [Android Studio](https://developer.android.com/studio)
2. 安装时选择"Standard"安装
3. 启动Android Studio，完成初始设置
4. 确保SDK路径为: `C:\Users\Liukun\AppData\Local\Android\Sdk`

#### 选项B: 手动安装命令行工具
1. 下载 [Android命令行工具](https://developer.android.com/studio#command-tools)
2. 解压到: `C:\Users\Liukun\Android\Sdk`
3. 运行SDK Manager安装必要组件

### 2. 配置环境变量
设置环境变量 (PowerShell管理员权限):
```powershell
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "C:\Users\Liukun\AppData\Local\Android\Sdk", "User")
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Users\Liukun\AppData\Local\Android\Sdk\platform-tools", "User")
```

### 3. 构建APK
完成SDK安装后，运行:
```bash
cd web/android
.\gradlew assembleDebug
```

### 4. 输出文件
APK将生成在:
```
web/android/app/build/outputs/apk/debug/app-debug.apk
```

## 📋 应用信息
- **应用名称**: 伤寒论智能辨证
- **包名**: com.example.shanghanlun
- **版本**: 1.0.0
- **最低Android版本**: API 21 (Android 5.0)

## 🎉 特色功能
1. **智能辨证**: 根据症状自动匹配经方
2. **加减建议**: 基于《伤寒论》原文的智能加减法
3. **现代应用**: 连接传统中医与现代疾病
4. **安全提醒**: 毒性药物安全警示
5. **抓药单**: 一键生成处方清单

## ⚠️ 重要声明
本应用仅供中医学习与研究参考，绝不能替代专业医师诊断与治疗！

## 🔧 技术栈
- **前端**: React + Vite + TypeScript
- **移动端**: Capacitor
- **构建工具**: Gradle
- **Java版本**: 17
- **Android SDK**: 最低API 21

## 📞 支持
如有构建问题，请检查:
1. Java版本是否正确 (17+)
2. Android SDK是否完整安装
3. 环境变量是否配置正确
4. 网络连接是否正常