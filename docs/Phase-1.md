# Phase 1 本地验收

前端 XFC1-External-Dashboard 和后端 XFC1-External-Dashboard-API 是同级独立 Git 仓库。后端根目录 README.md 提供启动与数据说明。使用 IntelliJ IDEA 时可直接打开后端 pom.xml。

前端执行 npm ci、npm run dev。打开 [Settings](http://127.0.0.1:5173/#Settings)，在 Local FX data 选择货币对并点击 Query API。仅开发模式显示，其他原型功能仍使用浏览器模拟数据。查询失败时显示错误，不回退到静态报价。

后端提供 [OpenAPI 0.1.0](http://127.0.0.1:8080/openapi.json)。契约更新时在前端根目录执行以下命令。

```sh
npx openapi-typescript@7.13.0 ../XFC1-External-Dashboard-API/src/main/resources/static/openapi.json -o src/api.generated.ts
npm run build
```

## 本地结果

- 前端生产构建与后端 Maven 打包通过。
- Oracle Free 和 PostgreSQL + pgvector 空卷初始化成功，重启后 20 个交易对手、50 份协议、150 笔抵押品、180 个汇率点和 3 名模拟用户保持不变。
- Oracle XFC_READER 执行零行 UPDATE 被拒绝，返回 ORA-41900。
- 重启前后，Vite 代理查询 2026-03-23 至 2026-03-27 的合成数据均与独立预期一致。EURUSD +0.0007，GBPUSD +0.0007，USDJPY +0.07。
