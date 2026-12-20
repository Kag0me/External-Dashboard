# External Dashboard 前端开发指南

External Dashboard 是一个用 React、TypeScript 和 Vite 构建的金融数据工作台。只想体验看板时，安装前端依赖后即可运行，无需启动 Java、Docker 或数据库。

## 三个主要页面

- **Chat** 提供汇率趋势、抵押品分布和 MPOR 等示例问答。可用 **Add to dashboard** 将分析结果加入看板。
- **Feed** 展示每日简报和关注主题的动态，支持收藏、查看详情和继续提问。
- **Dashboard** 用图表和指标卡跟踪数据变化。可以新建看板、添加组件、拖拽排序、保存布局，或从 **History** 恢复之前的版本。

## 本地开发

准备 Node.js 和 npm。推荐 Node.js 24，当前 Vite 支持 Node.js 20.19 及以上的 20.x，或 22.12 及以上版本。首次下载私有仓库需要 GitHub 访问权限。

```sh
git clone https://github.com/Kag0me/External-Dashboard.git
cd External-Dashboard
```

已有代码时，直接进入包含 `package.json` 的前端根目录。首次运行或 `package-lock.json` 更新后，先安装依赖，再启动开发服务器。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

打开 [Dashboard](http://127.0.0.1:5173/#Dashboard)。如果端口已被占用，以终端输出的地址为准。开发模式支持热更新，按 `Ctrl+C` 停止服务。

## 使用 Mock 数据，不连接后端

**日常开发**直接使用上面的开发命令即可。Chat、Feed 和 Dashboard 默认使用前端样例数据，无需配置 `.env` 或 Mock 开关。问答和 AI 编辑均为模拟交互，行情不会实时更新。样例内容可从 [src/data.ts](src/data.ts) 查看。

**纯前端演示**可以改用以下命令。构建版会隐藏需要后端的本地 FX 查询和 Oracle 元数据扫描面板。

```sh
npm run build
npx vite preview --host 127.0.0.1
```

打开 [看板预览](http://127.0.0.1:4173/#Dashboard)。预览使用上一次构建的文件，修改源码后需重新构建。

试用时，点击 **Edit** 进入编辑模式，用 **Add widget** 添加组件，拖动 **Drag** 手柄调整位置，然后点击 **Save**。刷新页面可检查布局是否保留。看板和偏好保存在浏览器的 `localStorage` 中，开发和预览端口的数据相互独立。

## 可选的后端联调

开发模式下，Vite 将 `/api` 请求代理到 `http://127.0.0.1:8080`。只有需要使用 **Settings → Local FX data** 或 **Admin Console → Data catalog** 等联调功能时，才需要按 [后端仓库说明](https://github.com/Kag0me/External-Dashboard-API#readme) 启动 API 和数据库。打开管理台会自动读取扫描历史，后端未启动时这里会提示连接失败，不影响三个主要页面的 Mock 演示。
