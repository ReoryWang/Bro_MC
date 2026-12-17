# MINEBRO

轻量级像素地牢游戏。用浏览器打开 [Bro_MC/index.html](Bro_MC/index.html)，保持同级资源目录完整。

[项目结构](Bro_MC/README.md) · [开发路线](Bro_MC/docs/开发路线.md) · [本机存档](Bro_MC/docs/存档说明.md)

在仓库根目录用 Node.js 24 运行测试。

```sh
node --test Bro_MC/tests/*.test.cjs
```

Android 构建脚本依赖本机 JDK、Android 工具和调试签名。构建环境与 dist 成品未纳入版本控制。
