# Cosmic Odyssey · 星际漫游

一个以深空探索为主题的沉浸式交互网站，包含首页、太阳系、星际旅行、宇宙档案和探索中心五个路由页面。

## 打开方式

不要直接双击 `index.html`。本项目使用 ES Module、Three.js 纹理和后处理，浏览器需要通过 Vite 本地服务器加载这些文件。

安装依赖后，双击根目录的 `打开网站.cmd` 即可启动并打开网站。也可以手动运行：

```powershell
pnpm install
pnpm run dev
```

启动后访问 <http://127.0.0.1:5173/>。

## 生产构建

```powershell
pnpm run build
pnpm run preview
```

生产文件输出到 `dist/`。

## 主要交互

- 首页：带真实昼夜、云层和大气辉光的 Three.js 地球，以及 Bloom 后处理。
- 太阳系：可旋转缩放的 3D 太阳和八大行星，支持镜头锁定与返回全景。
- 星际旅行：3D 飞船、目的地星球、曲率航线，以及速度、暂停、继续和重置。
- 宇宙档案：可旋转的 3D 银河星图，保留搜索、筛选和详情。
- 探索中心：收藏、浏览记录、旅行记录、探索进度和成就展示。
- 开启声音：通过 Web Audio 合成低频环境声，无需额外音频文件。

探索数据保存在浏览器本地存储中。

## 目录说明

- `src/`：Vue、Three.js 与页面模板源码。
- `public/assets/textures/`：开发阶段使用的行星纹理。
- 根目录 `index.html` 与 `assets/`：可直接由 GitHub Pages 发布的预构建版本。
- `.github/workflows/deploy.yml`：使用 GitHub Actions 时的自动构建与部署配置。
