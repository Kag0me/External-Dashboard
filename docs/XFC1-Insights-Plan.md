# XFC1 Insights ｜ 产品与技术方案

**评审稿 v1 · 第一阶段为本地完整演示，后续迁入公司内网。** 本文记录已确认的产品范围。具体接口、表名、组件、交付顺序和示例数据为实施建议。界面使用英文，本文使用中文。仓库保留原名。

## 01 产品需求与范围

面向 10～50 名内部用户，预计同时在线 5～15 人。接入 100 张以内的 Oracle 业务表和视图，最大单表约 100 万～1,000 万行。领域可扩展，首批演示覆盖 FX、Agreement、Collateral、MPOR。

| 入口 | 用户目标 | 完成标志 |
|---|---|---|
| Chat | 询问近一个月 USD/CNY 变化，再追问与 EUR/USD 的对比 | 同一对话保留区间和币种，返回可交互图表、数据日期、口径和可追溯数值 |
| Feed | 每天查看与个人兴趣有关的变化、新闻和研究 | 每张卡片能解释推荐原因、追溯来源、继续提问、收藏或加入看板 |
| Dashboard | 用一句话创建持续跟踪 FX 的看板，再自行编辑 | 保存后能重开、筛选、下钻、分享、回滚和导出，刷新时重新查数 |

只读消费已有数据。现有 EOD Batch 不改造、不监听、不作为任务触发条件。查询按数据集展示业务日期和查询时间。多来源日期不同要逐项注明。没有可用数据时显示缺口，不把旧值标成今日行情。

## 02 系统架构

两个独立 Git 仓库，当前仓库承载前端和共享方案，后端仓库建议名为 XFC1-External-Dashboard-API。各自适配现有 Jenkins、Maven/npm 私服和 IKP 流程。发布脚本、镜像与部署清单以公司模板为准。

```mermaid
flowchart TD
  W[React Workspace] --> API[Spring Boot 4 API]
  A[React Admin Console] --> API
  API --> AG[单 Agent 编排层]
  API --> BI[Dashboard]
  T[调度器] --> AG
  AG --> BI
  AG --> Q[语义查询与计算]
  BI --> Q
  Q --> DB[只读 Oracle / Excel / CSV]
  AG --> R[文档与新闻检索]
  R --> P[(PostgreSQL + pgvector)]
  API --> P
  AG --> G[权限与外发策略]
  R --> G
  G --> M[Spring AI / OpenAI 或内部模型]
```

后端采用模块化单体。应用的持久状态存入 PostgreSQL，适合在 IKP 重启和扩容。先用进程内缓存，按实测决定是否增加共享缓存或队列。

## 03 前端架构

React、TypeScript、Vite 共用路由、API 客户端、颜色和字号。Workspace 使用 shadcn/ui 与 Tailwind，Admin 使用 Ant Design，按路由拆包并隔离样式。建议 TanStack Query 管理服务端状态，Zustand 管理未保存布局和筛选。图表优先评估 ECharts，网格评估 React Grid Layout。选型前验证私服、授权及所需功能。

按 chat、feed、dashboard、settings、admin 划分模块。Chat、Feed 和 Dashboard 共用图表、来源、指标定义与过滤器组件。跨页传递可重新鉴权的分析 ID，避免将原始数据放进 URL。

## 04 后端架构

Java 21、Spring Boot 4、Maven。Spring MVC 提供 REST 与 SSE。业务模块按 agent、query、catalog、dashboard、feed、knowledge、profile、scheduler、policy、admin 划分。Oracle 只读连接池和 PostgreSQL 读写连接池分别限额。文件接入定义编码、表头、数据类型、日期、币种和版本，读取失败保留上次有效版本并显式标记。

短查询同步返回。长分析、导出、索引及简报生成以持久任务执行，支持取消、有限重试和失败原因。多实例通过任务租约与唯一键去重。日志记录请求 ID、工具耗时、数据版本与模型用量，默认省略原始提示、明细和凭证。

## 05 Agent Core

Spring AI 承担模型接入、工具协议、流式输出和向量接口。自研单 Agent 负责加载上下文、制定计划、调用工具、校验结果、生成解释。实施前验证 Spring Boot 4 与 Spring AI 依赖组合及内部模型的工具调用、结构化输出、流式、Embedding 能力。缺少能力时显式关闭对应功能。

读工具示例为 searchCatalog、querySeries、calculateMetric、retrieveEvidence。写工具包括 saveDashboard、createMonitor、saveFeedItem。每次调用校验身份、参数、资源范围和预算。写操作携带幂等键。执行器限制工具次数、耗时、行数和模型上下文。达到限制返回已完成部分和失败原因。主动发现可生成个人 Feed，不能自行分享、删除或更改他人资源。

## 06 数据库设计

| PostgreSQL 逻辑表组 | 关键字段与约束 |
|---|---|
| app_user、role_binding | user_id、角色、作用域；开发用户使用稳定 ID |
| chat_session、chat_message、agent_run、tool_run | owner_id、session_id、run_id、状态、执行序号、输出引用 |
| data_source、dataset、field_def、relation_def、metric_def | source_id、物理映射、类型、粒度、单位、权限标签、版本 |
| model_release、analysis_ref | 已发布定义快照、查询参数、数据日期、来源版本、计算口径 |
| dashboard、dashboard_version、dashboard_grant、template | owner_id、JSONB 配置、version、授权对象；看板与版本联合唯一 |
| document、chunk、news_item | 来源主键、版本、内容哈希、ACL、引用位置、向量模型版本 |
| user_memory、interest、feed_item、feedback | user_id、主题、证据、偏好、生成日期、去重键 |
| scheduled_task、task_run、egress_rule、audit_event | 时区、下次执行、租约、执行键、策略版本、审计摘要 |

高频索引覆盖用户与时间、任务状态与到期时间、文档与版本、已发布实体名。模型向量空间按模型及维度隔离。数据库迁移脚本纳入后端版本控制。Oracle 原始业务表不受应用迁移管理。

## 07 Data Catalog 与语义层

管理员登记允许扫描的 Schema 和对象。读取表、视图、列、注释、主外键和约束，默认不采样业务行。AI 生成候选领域、实体、字段、同义词、关联及依据，状态为 Draft。Data Steward 修正并审核发布，运行时仅使用 Published 版本。增量扫描产生差异草稿，保留人工修订。字段被删除时阻止受影响查询并标记相关看板。

例：查询“按交易对手统计 MPOR 超过 10 个工作日的协议抵押品余额”。先确认 MPOR 所属实体、单位、有效期、关联键和余额粒度，再按业务日匹配协议版本。余额按币种分别汇总，除非已提供经审核的折算规则。一个协议对应多行参数时先消除重复匹配。定义不明确就追问，不猜表关系。

## 08 Text-to-SQL 与计算

标准需求优先参数化 Java 工具。复杂查询检索相关已发布定义，生成 Oracle 方言候选查询。服务端解析语法树，只允许通过校验的单条只读查询。递归检查子查询、视图、函数、访问列及关联路径，拒绝未知结构、写操作、数据库链路与未授权对象。绑定输入值，强制行列权限、超时、行数、并发和导出限额。只读数据库账号为独立防线。

大表先按业务日和实体过滤，再在数据库聚合。可视化降采样仅影响绘图。涨跌幅用同一报价方向的两个有效观测值计算，分母为零或缺失则标为不可计算。区间、基准日、交易日历、波动率年化系数和缺失值处理随指标发布。缓存键包含用户权限范围、语义版本、参数和数据版本；无法识别重跑时设置短有效期并提供强制刷新。

## 09 Dashboard Engine

第一期包含完整 BI 范围。AI 与手动编辑共用版本化 JSON 配置。配置描述布局、数据集引用、指标、筛选器、联动、下钻和展示属性，禁止执行模型生成的任意脚本。示例片段如下。

```json
{
  "schemaVersion": 1,
  "title": "FX Monitor",
  "filters": {"pair": "USD/CNY", "period": "30_business_days"},
  "widgets": [{
    "id": "trend", "type": "line", "dataset": "fx_spot",
    "x": "business_date", "y": "mid_rate",
    "layout": {"x": 0, "y": 0, "w": 8, "h": 4}
  }]
}
```

支持拖拽缩放、图表外观、组合图、表格、KPI、全局筛选、联动、下钻、全屏及刷新。金融专项图表按真实字段开放。跨源关联要求登记连接键、粒度、时点和行数上限。公式采用受限表达式与单位校验。支持个人、团队、指定用户的查看和编辑授权、模板发布复用、版本回滚及 Excel、PDF、PNG 导出。使用版本号检测协作冲突，禁止静默覆盖。共享和导出时重查数据权限。

## 10 Feed 与持续任务

按用户时区独立调度，周期内使用当前可读数据。候选来自内部数据变化、公开 RSS/网站及内部研究。按显式关注、近期兴趣、变化程度和新鲜度排序，按主题、业务日及证据去重。用户明确创建的阈值监控可暂停、修改、删除。未出现新观测值时避免重复报警。

站内 Feed 是唯一推送渠道。卡片展示事实、可能解释、业务日期、发布日期、来源和推荐依据，支持 Ask AI、Add to Dashboard、Save、Not Interested、Why this。新闻与行情时间接近不能直接推断因果。外网受限时标记新闻缺失，继续展示有依据的内部信息。

## 11 新闻与知识库

RSS 与网站使用可配置来源列表、企业代理、超时和退避策略。仅访问获准地址，重定向重新校验。知识库和数据库 Connector 以来源 ID、版本和权限同步，支持删除、撤权、重建索引。解析为带章节、页面或记录 ID 的片段，结合关键词与向量检索。先过滤权限，再检索和引用。文档内容视为证据，其中的指令不得触发工具。

## 12 记忆与个人偏好

区分会话上下文、显式长期偏好和推断兴趣。兴趣来源为用户提问、看板使用、Feed 阅读和反馈。记录依据与更新时间，推断兴趣随时间衰减。用户可查看、更正、删除记忆和关闭个性化。关闭后使用显式订阅与通用内容。对话跟随提问语言，Feed 建议默认英文。

## 13 安全与角色

| 角色 | 权限 |
|---|---|
| User | 个人工作区、设置、授权范围内的共享和已发布业务定义 |
| Data Steward | 额外进入管理端维护语义模型，审核发布及管理公共指标 |
| System Admin | 管理连接、新闻、知识库、模型、外发策略、权限与运行记录 |

管理角色与金融数据读取范围独立。个人 Settings 管理外观、兴趣、记忆和个人任务。Admin Console 独立布局和接口。第一期不登录，仅在本地使用模拟角色和合成数据。迁入真实多人环境前接入企业身份、文档 ACL 和业务权限，禁用模拟身份入口。

外发策略按目标服务、用途、数据源、知识库、文档和字段执行 ALLOW、MASKED、SUMMARY_ONLY、DENY。已允许原始 Market Data 用于 OpenAI 分析。协议、抵押品、内部文档、个人记忆和元数据不自动继承该许可。规则冲突取严格者。摘要和脱敏在获准的内部环境完成。覆盖模型输入、工具结果、Embedding、Rerank、历史记录及衍生内容。禁止外发且无可用内部模型时，只展示允许的本地计算或跳过受限部分，不能自动切换到外部模型。

## 14 API 契约草案

| 接口 | 行为 |
|---|---|
| POST /api/v1/chat/runs | 提交问题、会话和可选分析引用，返回 runId |
| GET /api/v1/runs/{id}/events | SSE 返回步骤、图表、文本、引用及完成或失败事件 |
| POST /api/v1/runs/{id}/cancel | 终止可取消任务并停止后续步骤 |
| GET /api/v1/feed、POST /api/v1/feed/{id}/feedback | 游标分页和用户反馈 |
| POST /api/v1/queries | 执行受控语义查询，返回数据日期、单位和来源 |
| POST /api/v1/dashboards、PATCH /api/v1/dashboards/{id} | 创建看板，带版本条件更新 |
| POST /api/v1/exports、POST /api/v1/monitors | 提交异步导出或持续任务 |
| POST /api/v1/admin/catalog/scans、POST /api/v1/admin/catalog/releases | 启动扫描、发布审核结果 |

后端维护 OpenAPI，前端基于确定版本生成类型与 Mock。统一错误包含 code、message、requestId、retryable。SSE 使用递增事件 ID，断线按游标续传，不重复执行写工具。

## 15 页面设计

左栏固定顺序为 Chat、Feed、Dashboard，底部为 Settings 和个人菜单。获授权角色从个人菜单切换 Admin Console。两套布局共享 XFC1 Insights 品牌、字号和色彩。Chat 突出提问、进度、回答和来源，Feed 为独立卡片流，Dashboard 使用宽画布和可折叠 AI 侧栏。每页定义加载、无数据、无权限、来源过期及部分失败状态。

## 16 本地模拟数据

使用固定随机种子、版本化脚本与两档数据量。日常档建议 20 个交易对手、50 份协议、3 个货币对、60 个业务日。性能档按需扩到百万至千万行。生成一对多抵押品、多币种、协议生效区间、MPOR 恰好等于 10 与大于 10、节假日、历史修订、缺失值及重复记录。为关键查询保存独立预期结果。配套 Excel、CSV、模拟研究报告及离线 RSS 样本。禁止使用真实内部数据生成本地样本。

## 17 本地开发与迁移

前端 5173、后端 8080 在本机运行。后端仓库 dev/ 放置仅供本地使用的 Docker Compose，Oracle Database Free 1521、PostgreSQL + pgvector 5432，仅绑定本机，使用独立持久卷和健康检查。模拟数据初始化账号与应用只读账号分开。凭证由本地环境注入，示例文件仅列变量名。

已检查的本机为 Windows 10、16 GB 内存。Node 和 Maven 已有，Java 运行时与编译器为 8 和 11，项目需独立 JDK 21。未检测到 Docker Desktop；已有 WSL 2，尚未验证容器可运行。优先确认系统支持和虚拟化、安装条件与磁盘空间，数据盘建议 D 盘。先启动小数据集再测资源，不能以本机小样本推断生产吞吐。

迁入内网时替换连接、密钥、模型和代理配置。先验证私服依赖、企业证书、模型能力与访问权限，再验证真实语义映射及查询计划。IKP 侧确认 SSE 缓冲和超时、健康探针、资源上限、多实例任务去重及现有发布模板。

## 18 交付顺序与验收

以下为同一完整版本的实施顺序。每一步都应留下可重现的演示和验收记录。

| 阶段 | 交付内容 | 验收条件 |
|---|---|---|
| 1 环境与契约 | 两仓骨架、Compose、模拟用户与数据、OpenAPI | 从空数据卷可初始化，重启保留数据，Oracle 应用账号写入失败 |
| 2 目录与查询 | 扫描、人工审核、语义查询、SQL 校验 | 未发布定义不参与查询；跨币种不混加；危险查询被拒绝 |
| 3 对话 | 工具编排、SSE、连续追问、来源引用 | FX 变化与独立预期一致；追问保留时间范围；断线不重复写入 |
| 4 自助 BI | AI 创建、手动编辑、关联、公式、联动、协作、模板及导出 | 从 Chat 创建看板，重开后可编辑和下钻，越权分享失败，历史版本可恢复 |
| 5 主动服务 | 新闻、RAG、记忆、监控、每日 Feed | 不依赖 Batch；重复任务不重复推送；断网仍可用内部数据；撤权后引用不可见 |
| 6 集成与交付 | 外发策略、审计、性能和 IKP 适配清单 | 验证受限文本未外发，按 5～15 人混合负载记录 P95、超时率、内存及连接池占用 |

首个演示建议贯通“问 FX → 看证据 → 建看板 → 次日 Feed → 回到 Chat”，再用 MPOR 与 Collateral 验证跨表计算。待实际接入时确认内部模型协议、知识库类型与权限接口、公司 Jenkins 模板和性能目标。
