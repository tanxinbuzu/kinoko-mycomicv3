# MyComic CN Kinoko Plugin v3 Debug

v3 的目标不是直接假装成功，而是先排查首页空白：

- 第一个标签「诊断」不依赖网络，会显示内置测试条目。
- 如果「诊断」都空白，说明 Kinoko 没正确渲染插件或 GitHub 仓库结构/缓存有问题。
- 如果「诊断」有内容，但其他标签空白，说明 MyComic 抓取、TLS、Cloudflare 或解析失败。

安装：把本目录所有文件放在 Git 仓库根目录，然后在 Kinoko 添加仓库 Git URL。
