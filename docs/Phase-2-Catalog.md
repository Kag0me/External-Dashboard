# Oracle 元数据扫描与历史

本地开发模式下，以 System Admin 或 Data Steward 打开 Admin Console。上方 Data catalog 展示真实元数据，下方 Publishing demo 仍使用独立模拟数据。角色切换只影响演示界面，尚未接入企业鉴权。

## 使用

1. 在后端 application-local.yml 设置 oracle.catalog.schema 和 oracle.catalog.objects。只扫描明确授权的对象，修改后重启后端。
2. 选择 Scan metadata。页面默认比较本次和上次有快照的扫描，也可通过 Compare with 选择更早的版本。
3. 在 Scan history 选择 View 查看历史版本。重新打开页面默认显示最近一份可用快照，无需连接 Oracle 重新扫描。

## 存储与边界

Flyway V2 在 PostgreSQL 创建 app.catalog_scan。每次手动扫描保存一条独立记录，成功或部分成功时写入 JSONB 快照。只记录元数据，不保存业务行或数据库密码。Oracle 访问失败时保存 FAILED 状态，不替换已有快照。若 PostgreSQL 本身不可用则无法记录本次操作。

历史按 Schema 和排序去重后的完整白名单隔离。白名单变化后从新范围的首份快照开始比较。切回原范围后可重看旧历史。当前仅面向单个本地 Oracle 数据源。

- COMPLETE 表示所有配置对象可见。
- PARTIAL 表示部分或全部对象不可见。对象可能已删除或权限已改变，需人工确认。
- FAILED 没有可比较的快照。

比较在浏览器进行，覆盖对象可见性、类型、注释、字段增删、采集到的类型与精度、可空性、约束及引用字段。未比较视图 SQL、默认表达式及检查约束正文。扫描不会发布语义定义。

## 本地接口

- POST /api/v1/admin/catalog/scans 发起扫描并保存结果。
- GET /api/v1/admin/catalog/scans 按 ID 倒序读取当前范围的摘要。
- GET /api/v1/admin/catalog/scans/{id} 读取单份快照。失败记录或其他范围的 ID 返回 404。

本地验证覆盖应用重启、重复扫描、独立范围下的连接失败与部分可见、跨范围读取拒绝，以及浏览器历史回看和模拟变更对比。
