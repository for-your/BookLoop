# BookLoop 主要功能代码解释

本文说明后端业务、数据模型和命令行脚本，帮助理解请求如何进入系统、数据如何流转，以及小循如何生成回复。运行步骤及环境变量见 [README.md](README.md)，本文不展开 `web/` 的实现。

## 1. 代码组织与阅读顺序

后端按职责分成四层：

| 层次 | 位置 | 负责什么 |
| --- | --- | --- |
| 应用与基础设施 | `src/main.py`、`src/db.py`、`src/core/` | 应用启动、配置、数据库会话、认证权限和统一响应 |
| 数据结构 | `src/models.py`、`src/schemas.py` | 数据库表结构及请求参数校验 |
| HTTP 接口 | `src/routers/` | 接收请求、检查权限、推进业务流程并返回结果 |
| 业务服务 | `src/services/` | 目录导入、书目聚合、匹配、信用、通知、AI 和定时维护 |

建议先读 `main.py → core/config.py → db.py → models.py`，然后沿一条业务链阅读，例如 `routers/orders.py → services/credit.py → services/notify.py`。理解核心流程后再看管理员接口和导入脚本。

路由与服务在同一 Python 进程运行，数据库为 SQLite；服务层既有查询函数，也有会提交事务的业务函数，不能假设整个请求只有一次提交。

## 2. 应用如何启动

```mermaid
flowchart TD
    A[python run.py] --> B[检查 Python 版本并启动 Uvicorn]
    B --> C[加载配置和导入 src.main:app]
    C --> D[进入 lifespan]
    D --> E[init_db 建表与兼容补列]
    E --> F[启动维护线程和资讯线程]
    F --> G[接收 API 与静态资源请求]
    G --> H[退出时通知后台线程停止]
```

- [run.py](run.py)：要求 Python 3.10+，默认监听本机 8000 端口；`DEBUG` 控制开发热重载。
- [src/main.py](src/main.py)：创建 FastAPI 应用，注册异常处理、跨域中间件、10 个路由组和静态资源挂载。
- `lifespan()`：先执行 `init_db()`，再启动两个守护线程；退出时设置线程停止事件。
- 路由统一加 `/api` 前缀。上传图片、教材封面、资讯图片分别挂载到 `/static/uploads`、`/static/covers`、`/static/news`。
- 页面根目录最后挂载，防止它提前接管 `/api` 请求。

启动应用只创建结构与默认参数。演示账号、教材和挂牌由 `scripts/init_data.py` 单独导入。

## 3. 配置和数据库

### 路径与配置优先级

[src/core/config.py](src/core/config.py) 从自身文件位置计算 `PROJECT_ROOT`，各运行入口无需依赖终端的当前目录来定位配置和资源。

1. `BOOKLOOP_ENV_FILE` 可在启动前指定环境文件，默认是 `configs/.env`。
2. `load_dotenv(..., override=False)` 保留系统中已经设置的环境变量。
3. `BOOKLOOP_DATA_DIR` 决定数据库、上传、密钥、资讯缓存和备份的位置；相对路径以项目根目录为基准。
4. `SEED_DIR` 固定指向项目中的 `data/seed/`，与运行数据目录分开。
5. 未设置 `AES_KEY` 时，读取或创建运行目录下的 `.aes_key`。

业务参数的默认值保存在 `DEFAULT_PARAMS`，初始化时写入 `sys_params`。之后通过 [services/params.py](src/services/params.py) 的 `get_param()` 读取，优先使用数据库值，并缓存 60 秒。`set_param()` 提交修改后会清空缓存。

### 数据库会话与兼容处理

[src/db.py](src/db.py) 的职责是：

- `engine`：建立指向运行目录 `app.db` 的 SQLite 引擎，关闭 SQLite 的同线程检查，以适应请求线程和维护线程。
- `SessionLocal`：生成独立会话，关闭自动 flush，提交后不自动使对象过期。
- `get_db()`：作为 FastAPI 依赖提供请求会话，并在结束时关闭；调用方决定何时 `commit()`。
- `init_db()`：用 `Base.metadata.create_all()` 建立缺失的表，补齐默认参数，兼容已停用的旧交接管理员账号。
- `_ensure_column()`：针对旧库补充 `handoff_points.created_by`、`handoff_points.college` 和 `storage_items.reminded`。

`create_all()` 不会自动把任意旧表升级为新模型；当前只对上述字段进行轻量迁移。`init_db(drop=True)` 会先删除全部表，仅由明确的重建操作使用。

旧角色 `point_admin` 不再参与登录与业务授权。初始化会禁用这类账号、清空其交接点关联和交接点负责人字段，但保留历史用户及订单记录。

### 21 张表的职责

所有模型位于 [src/models.py](src/models.py)。时间字段主要使用无时区的 UTC 时间。

| 模型 / 表 | 职责与主要关联 |
| --- | --- |
| `User` / `users` | 账号、角色、信用分、登录锁定；学号和手机号加密存储 |
| `WechatBinding` / `wechat_bindings` | 用户与微信 openid 的唯一绑定 |
| `Book` / `books` | 教材目录、平台编号、封面、审核与停版状态 |
| `Course` / `courses` | 课程代码、名称、教师、学院与学期 |
| `CourseBook` / `course_books` | 课程与教材多对多关联，并记录教材用途 |
| `Listing` / `listings` | 一条待售货源，关联教材、卖家和交接点 |
| `Wanted` / `wanted` | 用户求购条件，包括最低成色和最高价格 |
| `Favorite` / `favorites` | 用户收藏的教材，用于到货提醒 |
| `Message` / `messages` | 匹配、订单、信用等站内通知 |
| `Order` / `orders` | 买卖双方、挂牌、预约时段、核销码和交易状态 |
| `OrderEvent` / `order_events` | 订单状态变化和操作轨迹 |
| `Appeal` / `appeals` | 已完成交易的申诉与管理员裁定 |
| `HandoffPoint` / `handoff_points` | 平台预设或用户自定义交接点 |
| `HandoffSlot` / `handoff_slots` | 交接点每日半小时时段、容量和占用数 |
| `StorageItem` / `storage_items` | 暂存归属、截止时间和提醒状态 |
| `Review` / `reviews` | 双方对描述、成色、履约的评价 |
| `CreditLog` / `credit_logs` | 信用分变动、变动后分数和业务来源 |
| `Report` / `reports` | 举报记录及管理员处理结果 |
| `Donation` / `donations` | 主动捐赠与暂存超期转入回收的记录 |
| `SysParam` / `sys_params` | 可配置业务阈值 |
| `OperationLog` / `operation_logs` | 操作人、动作、对象、前后值和 IP |

`Book` 表示一本目录中的教材，`Listing` 表示某位卖家的一个货源。同一教材可以关联多个课程，也可以有多个挂牌。

`Book.isbn` 是历史字段名，目前用于 13 位平台顺序编号。`services/book_numbers.py` 负责补零、合法性检查、分配新编号和处理重复编号；不能把它当作出版 ISBN 校验器。

## 4. 一次请求经过哪些环节

以需要登录的业务请求为例：

```text
HTTP 请求
  → schemas.py 校验请求体
  → get_db() 提供会话
  → get_current_user() 校验访问令牌和账号状态
  → 路由检查资源归属与业务条件
  → 服务函数查询或更新模型
  → commit() 持久化
  → ok() 封装响应
```

- [src/schemas.py](src/schemas.py)：Pydantic 2 请求模型。身份、挂牌、订单和评价使用独立模型；AI 输入额外限制角色、历史长度、书目卡片数量和未知字段。
- [core/response.py](src/core/response.py)：成功返回 `{"code":0,"msg":"success","data":...}`；`BizError` 携带业务提示和 HTTP 状态。
- `main.py` 为 `BizError`、FastAPI `HTTPException` 和未捕获异常注册处理器；未捕获异常返回统一 500 提示。参数校验失败仍由框架默认返回 422。
- `services/batch.py` 的 `load_map()` 按一组主键批量查询，序列化列表时再查字典，减少逐条加载关联数据的查询次数。
- `services/log.py` 的 `write_log()` 保存操作日志并提交会话。

## 5. 账号、认证与消息

[routers/auth.py](src/routers/auth.py) 集中实现注册、登录、令牌刷新、个人中心和站内消息。

### 注册与登录

- `register()`：加密学号及手机号后检查重复，新用户固定为 `student`，初始信用分读取业务参数。
- `login()`：支持学号密码或手机号验证码；连续输错密码达到 5 次后锁定 15 分钟。
- `refresh()`：只接受类型为 `refresh` 的有效令牌，并再次检查账号是否可用。
- `dashboard()`：聚合个人发布、订单、求购、评价、收藏数和未读消息。

[core/security.py](src/core/security.py) 使用 bcrypt 保存密码哈希，使用 JWT 签发和验证令牌，并对学号、手机号进行 AES-GCM 字段加密。字段加密使用确定性派生 nonce，使相同输入可以通过密文等值查询；数据库必须与原密钥配套使用。

[core/deps.py](src/core/deps.py) 的 `get_current_user()` 检查 Bearer 访问令牌、用户是否存在、角色和状态。`get_admin` 在此基础上要求角色为 `admin`。角色检查不代替路由中的订单参与人或数据归属检查。

### 微信与演示验证码

[services/wechat.py](src/services/wechat.py) 用标准库请求微信授权接口。未绑定身份由路由签发十分钟临时令牌，再进入注册绑定流程。

演示模式中，`code="demo"` 对应预置身份，初始化脚本将其绑定到 `20230001`。短信接口返回固定验证码 `888888`；这是演示行为，没有接入真实短信网关。

### 消息

[services/notify.py](src/services/notify.py) 的 `notify()` 写入 `messages`，由调用方随业务事务提交；`unread_count()` 统计未读数。消息通过 `/api/auth/messages` 读取，不使用独立消息队列或实时推送服务。

## 6. 教材、发布与匹配

### 教材目录

[routers/catalog.py](src/routers/catalog.py) 提供目录查询、新增、管理员修改与审核、课程维护、课程教材关联，以及 Excel 导入。

- 普通用户新增教材后状态为 `pending`，管理员审核通过后才能用于挂牌。
- `services/catalog.py` 的 `serialize_books()` 聚合教材元数据、课程关联、在架数量和最低售价。
- `services/book_discovery.py` 根据标题关键词计算学科分类，生成 SQL 分类表达式，处理封面清单及挂牌图片展示。
- `services/catalog_import.py` 的 `import_catalog()` 使用 openpyxl 读取中文表头，按编号匹配教材；编号为空时按书名和版次匹配或自动分配。课程代码存在时同步建立课程和关联。
- `services/cover_import.py` 的 `import_cover_catalog()` 按书名、别名或封面路径匹配书目，为无匹配条目补建目录；调用方负责提交。

已有成交的目录条目通过删除接口处理时会被标记为 `stopped`，保留交易历史。

### 出售与求购

[routers/listings.py](src/routers/listings.py) 的 `create_listing()` 依次校验发布信用、教材审核、成色、照片、交接点、价格和在架数量，再创建挂牌。

默认规则包括：售价不超过已知原价的 70%、单用户最多 20 本在架、同书最多 3 本在架、有效期 90 天。阈值主要来自 `sys_params`。原价为 0 的教材没有可据以计算的原价比例上限。

挂牌状态包括 `on_sale`、`reserved`、`sold`、`off_shelf`、`expired` 和 `banned`。删除挂牌时，如果已经有关联订单，则拒绝删除以保留交易流水。

`create_wanted()` 保存求购单，然后立即查询现有货源。`services/matching.py` 依据同一教材、成色下限与价格上限匹配；`max_price=0` 表示不限制价格。新挂牌反向匹配未关闭求购单，并给收藏该教材的用户发送到货通知。

### 搜索

[routers/search.py](src/routers/search.py) 从在架挂牌出发，组合书名、作者、编号、课程、学院、价格、成色、交接点和分类条件。分页结果批量加载教材、卖家和交接点，再统一序列化。

`/search/conditions` 等静态路径先注册，`/search/{listing_id}` 放在最后，避免动态路径把固定名称当成挂牌 ID。

## 7. 订单与线下交接

[routers/orders.py](src/routers/orders.py) 实现交易主流程：

```text
买家预约：on_sale 挂牌 → reserved 挂牌 + pending 订单
卖家确认：pending → confirmed
交接核销：confirmed / pending_handoff → completed，同时挂牌 → sold
交易后：互评；符合期限的已完成订单可进入 appealed，裁定后回到 completed
```

当前确认接口直接进入 `confirmed`；`pending_handoff` 是核销、维护等逻辑仍兼容的状态，并非必须经过的单独步骤。

| 函数 | 主要行为 |
| --- | --- |
| `create_order()` | 拒绝购买自己的挂牌；锁定货源，按预约时间创建或复用半小时时段，占用容量，生成订单及六位核销码 |
| `confirm()` | 仅卖方可确认待确认订单，记录确认时间，通知买家 |
| `reschedule()` | 参与方可以改约，受次数上限约束，同时调整时段占用 |
| `cancel()` | 对可取消订单释放时段和预留货源，根据是否临近交接扣分并通知另一方 |
| `verify()` | 买卖任一方或管理员核对六位码，完成交易、标记教材有成交记录，给双方增加信用分 |
| `appeal()` | 对完成后七日内的交易提交申诉，并记录订单事件 |

`_serialize_orders()` 在确认前对双方电话脱敏，在已确认、待交接及完成状态展示联系方式；只有相应订单权限校验通过后才返回订单内容。

核销函数当前还会为有关联交接点的教材创建七日暂存记录，该记录随后参加暂存维护。这是现有数据流程的一部分。

[routers/handoff.py](src/routers/handoff.py) 负责预设交接点、个人交接点、时段查询和暂存查询。个人交接点受所有者限制；学院限定点按当前用户学院筛选，管理员可查看全部。没有独立的交接管理员角色，交易核销统一由订单接口处理。

## 8. 信用、评价与管理

[services/credit.py](src/services/credit.py) 的 `change_credit()` 将信用分限制在 0 与配置上限之间，并写入 `credit_logs`。默认初始分 80、上限 100、发布门槛 60；成交双方各加 2，好评加 1，差评减 3。取消、超时和申诉产生的分数变化由相应业务调用。

[routers/reviews.py](src/routers/reviews.py) 实现七日内双向评价、用户信用公示及管理员申诉裁定。同一方不能对同一订单重复评价。三项评分平均值至少为 4 时按好评加分，不超过 2 时按差评扣分，其余不改变信用。

[routers/admin.py](src/routers/admin.py) 按管理员依赖限制用户管理、内容审核、举报处理、人工信用调整、统计、日志和参数修改。捐赠提交及本人捐赠列表向普通登录用户开放，批准操作由管理员执行。

统计通过已完成订单计算成交数、节约金额、学院排行、热门教材和交接点负载，并使用 openpyxl 导出 Excel。当前 `period=month/quarter/term` 只影响导出文件名，统计数据仍为累计口径，没有按时间段过滤。

## 9. 小循智能体如何回复

入口是 [routers/assistant.py](src/routers/assistant.py)，主要逻辑在 [services/assistant.py](src/services/assistant.py)。它是公开数据驱动的选书对话服务，未接入向量数据库，也没有可执行订单操作的工具调用。

```mermaid
flowchart TD
    A[POST /api/assistant/chat] --> B[参数校验和进程内限流]
    B --> C[build_context 读取公开目录与规则]
    C --> D[候选书目评分并取前 12 条]
    D --> E[组合系统提示和最多 8 条历史消息]
    E --> F[call_provider 请求模型]
    F --> G{主模型返回 429 且配置备用模型?}
    G -->|是| H[在剩余时间内尝试备用模型]
    G -->|否| I[处理回复或返回错误]
    H --> I
    I --> J[校验正文与真实书目 ID]
    J --> K[最多 3 张书目卡片与 3 个追问]
```

### 输入与限流

`AssistantIn` 限制当前问题最长 1000 字、最多 8 条历史消息、历史正文合计最多 6000 字，并允许传入当前教材 ID 和已配置模型名。

路由按客户端地址限制每分钟 6 次、每小时 40 次，再按 `AI_HOURLY_LIMIT` 限制全局每小时请求数。`core/rate_limit.py` 使用带锁的内存滑动窗口，因此这些限制属于当前进程。

### 公开上下文

`build_context()` 读取审核通过且状态为 `active` 的教材，通过 `serialize_books()` 补齐课程、库存和最低价。候选评分综合当前问题、历史问题、书名关键词、课程、预算、先前卡片和是否要求更换推荐，最后保留 12 条。

传给模型的数据还包括候选货源成色分布、当前业务参数和公开通用交接点。不会把账号、电话、私人订单或密钥放入模型上下文。`checked_at` 表示本次读取时刻；库存反映查询当时的状态，实际预约仍以订单接口校验为准。

`reply()` 构造上下文后先 `db.rollback()` 结束只读事务，再等待外部模型，避免长时间持有查询事务。

### 模型请求与错误

`call_provider()` 使用标准库发送非流式 Chat Completions 请求，只接受无凭据、查询参数或片段的 HTTPS 根地址，并禁用 HTTP 重定向。最多允许三个模型请求同时执行，响应体限制为 256 KiB。

| 状态 | 含义 |
| --- | --- |
| 400 | 未启用的模型或其他业务参数问题 |
| 429 | 客户端 / 全局限流、并发槽位不足，或服务商限流 |
| 503 | 未连接 AI、服务地址错误、连接失败或服务商不可用 |
| 504 | 等待模型超时 |
| 502 | 回复不完整、JSON 不合法或回答字段不符合要求 |

只有主模型发生 429 且配置了不同的备用模型时才尝试降级，最多一次，并沿用剩余超时预算。

### 回复校验

提示词要求模型返回 `answer`、`book_ids` 和 `suggestions`。代码兼容 JSON 外层代码块，并拒绝不完整生成结果。正文必须是非空字符串且不超过 2000 字符；提示词另外要求正文尽量控制在 600 字内。

卡片只从本次候选中按真实整数 ID 选出，剔除重复和不存在的 ID，最多三本。追问也会检查类型、去重、限制为每条 40 字以内和最多三条。价格、课程和库存卡片来自数据库，不直接采用模型编造的字段。

这些校验保证返回卡片使用真实候选，但不构成对自然语言回答每个事实的自动证明。提示词要求模型区分无货、未知原价、缺失版次和课程关联，并明确不能声称已替用户执行交易。

## 10. 资讯、图片和后台任务

| 文件 | 主要逻辑 |
| --- | --- |
| `services/campus_news.py` | 从学校官网解析新闻和配图，检查来源域名与下载大小，完整获得四篇内容后原子替换缓存；读取失败则使用 `web/assets/news/seed.json` |
| `services/storage.py` | 按文件扩展名及大小检查上传，生成 UUID 文件名并保存到运行目录，返回静态地址 |
| `services/scheduler.py` | 启动维护守护线程，每 60 秒调用 `maintenance.run_all()`；每轮使用独立数据库会话 |
| `services/maintenance.py` | 关闭超时订单并释放资源、过期挂牌下架、暂存提醒与超期回收、长期未登录账号挂牌下架 |

资讯线程成功同步后 72 小时再更新，失败则保留原快照并一小时后重试。维护线程与资讯线程均在应用生命周期内启动，退出时通过事件通知停止。

上传模块中的 `_scan()` 当前只检查大小；病毒及敏感内容检测是接入钩子，不能理解为已完成真实检测。`listing_images()` 会在展示上传图时过滤本地文件已不存在的上传地址。

## 11. 三个命令行脚本

| 脚本 | 执行逻辑 |
| --- | --- |
| [scripts/init_data.py](scripts/init_data.py) | 读取 `data/seed/demo.json`，建表后依次写交接点、用户、教材、课程关联、挂牌、求购和封面；`--reset` 先删除全部表 |
| [scripts/import_books.py](scripts/import_books.py) | 建表，调用公共 Excel 导入服务，提交并输出新增、更新和跳过数量 |
| [scripts/import_covers.py](scripts/import_covers.py) | 建表，使用 SQLite backup 接口保存导入前数据库副本，再调用封面服务；`--renumber` 重编平台编号 |

脚本会将项目根目录加入模块搜索路径，因此可以通过绝对脚本路径在其他工作目录执行。命令行传入的 Excel 文件路径仍按调用者给定的路径解析。

初始化脚本按业务自然键复用已有记录，重复执行不会重置账号密码，也不会把已成交挂牌恢复为在架。种子数据导入与应用自动建表是不同入口，应分别理解。

## 12. 修改代码时需要保持的约定

- 路径从 `PROJECT_ROOT`、`SEED_DIR`、`DATA_DIR` 派生；配置放在 `configs/`，可复现资源留在 `data/seed/`。
- 模型表结构和请求模型是两套契约：修改模型字段时要考虑旧库补列；修改请求字段时要同步接口调用。
- 教材编号沿用字段名 `isbn`，相关导入、检索及 AI 提示都使用平台编号语义。
- 交易变更应同时核对挂牌状态、订单状态、时段占用、信用流水、订单事件和通知，避免仅更新一个字段。
- 调用 `write_log()`、匹配服务或维护服务前先确认其提交行为；异常导致的请求失败并不必然撤销此前已提交的数据。
- SQLite、内存限流、参数缓存与后台线程按单进程方式使用；当前代码没有跨进程的调度互斥或全局限流协调。
- 演示验证码、微信模拟身份与扫描钩子属于当前实现边界，部署配置应与真实接入状态一致。
