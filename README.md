# 萌芽奇趣岛

供 3～6 岁儿童和家长共同使用的离线启蒙应用。Android 版本为 1.5，支持手机和平板横竖屏。学习记录和星星保存在设备本地。

## 功能

- 汉字王国支持看图识字、查字、笔顺演示和描红，字库覆盖 3500 个常用字。
- 数字城堡包含 0～100、加减法和数学思维游戏。英语乐园包含字母、主题词和生活指令。
- 故事森林提供绘本、排图复述和称象游戏。礼仪小镇提供情景选择和情绪表达练习。
- 古诗国学提供诗词和《三字经》《百家姓》《千字文》《声律启蒙》全本目录、跟读和续读。

## 构建 Android APK

在项目根目录使用 Bash。开发环境使用 Node.js 22、Android Studio 自带的 JDK、Android SDK Platform 35 和 Build Tools 35.0.0。还需要 zip 命令。macOS 默认使用 Android Studio 的 JDK 和用户目录下的 Android SDK，其他环境可设置 JAVA_HOME 和 ANDROID_HOME。

构建脚本使用本机的 ~/.android/debug.keystore 调试签名。若尚未生成，可先用 Android Studio 构建一次调试应用，或执行以下命令。已有签名文件时请勿覆盖。

```bash
mkdir -p "$HOME/.android"
if [ ! -f "$HOME/.android/debug.keystore" ]; then
  keytool -genkeypair -keystore "$HOME/.android/debug.keystore" -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
fi
bash android/build.sh
```

输出为 dist/Sprout.apk。签名密钥不在仓库内。不同签名无法直接覆盖旧版，卸载会清空本地学习记录。

## 目录和配音

- app 包含交互逻辑、样式、课程数据、离线 AAC 配音和内容来源说明 credits.txt。
- design 存放课程插图和图集。build.mjs 校验课程并整理本地资源。
- android 包含 WebView 容器、启动主题、图标、系统返回逻辑和打包脚本。
- ios 保留已有模拟器工程，1.5 仅交付 Android，未做 iOS 验证。
- voice-map.json 用相对 app 的音频路径（省略 .m4a）标识每条配音，数组依次记录微软音色、语速相对变化百分比和合成输入。部分多音字在合成输入中用同音字标音，展示文本以课程文件为准。重新构建直接使用成品配音，无需联网调用语音服务。

在家长中心点「试听配音」可分别试听四位伙伴。未预置语音的汉字依赖设备中文语音。合成语音可能出现多音字或断句偏差。部分传统蒙学内容建议由家长陪读。资料和音频的再分发与商用授权需在公开发布前另行核对。
