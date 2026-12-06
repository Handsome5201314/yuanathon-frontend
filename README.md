# 缘客松 Yuanathon 官网前端

在这里协作修改官网的页面、样式、文案和交互。现有前端使用原生 HTML、CSS、JavaScript ES 模块和哈希路由，无需安装 npm 依赖。

[现有官网](https://loveathon.tongyimoheai.top/)

## 本地预览

在仓库根目录运行（需要 Python 3）。

```sh
python -m http.server 5178 --bind 127.0.0.1 --directory public
```

打开 [本地首页](http://127.0.0.1:5178/)。需要指定页面时，可在地址后加 `#/experience`、`#/make` 或 `#/chat`。静态预览用于检查布局、样式和导航。账号、HTML 名片发布、聊天室等功能依赖同源 `/api/`，在接入现有后端的联调环境中验收。

## 常改的位置

- [public/index.html](public/index.html) 放页面结构和主要文案。
- [public/styles.css](public/styles.css)、[public/yuanathon.css](public/yuanathon.css) 和 [public/match.css](public/match.css) 放样式。
- [public/app.js](public/app.js)、[public/people.js](public/people.js) 和 [public/match.js](public/match.js) 分别处理站内导航、生活名片和聊天室交互。
- [public/content.js](public/content.js) 和 [public/profile-guide.txt](public/profile-guide.txt) 放页面内容和生活名片提示词。[public/assets](public/assets) 放公开素材。

## 协作

从 `main` 新建分支，改动完成后开 Pull Request，附上改动说明和桌面、手机截图。上线由官网维护者同步到运行环境。
