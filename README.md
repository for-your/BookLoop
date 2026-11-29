# BookLoop · 书循

面向校园的二手教材循环平台，支持按课程找书、发布闲置教材、预约线下交接和信用评价，并提供基于真实书目与平台规则的「小循」AI 选书助手。

项目采用单体部署：FastAPI 提供业务接口并托管 `web/`，SQLite 保存业务数据，图片与缓存保存在本地。默认运行不需要单独配置数据库服务或前端构建工具。

## 功能

- **账号与个人中心**：学号密码登录、演示短信验证码登录、微信绑定与登录、角色权限、个人资料、站内消息。
- **教材目录**：教材审核、课程与教材关联、学科分类、真实封面、Excel 导入与模板下载。
- **发布与找书**：出售挂牌、求购、课程与关键词检索、价格及成色筛选、收藏与到货提醒。
- **交易与交接**：预约、卖方确认、改约、取消、六位码核销、交接点与暂存记录。
- **信用与管理**：双向评价、信用流水、交易申诉、举报处理、捐赠审核、统计导出、业务参数和操作日志。
- **小循 AI**：结合目录、课程、在架货源和价格提供选书建议；支持上下文对话、可选模型和限流后的备用模型。
- **校园资讯**：定期同步学校官网图文资讯，读取失败时使用本地缓存或随项目提供的内容。

后端主要功能及调用关系见 [CODE.md](CODE.md)。

## 技术栈

| 用途 | 实现 |
| --- | --- |
| 后端接口 | Python、FastAPI、Pydantic 2、Uvicorn |
| 数据访问 | SQLAlchemy 2、SQLite |
| 认证与字段保护 | PyJWT、bcrypt、cryptography |
| Excel 导入与导出 | openpyxl |
| 配置 | python-dotenv、系统环境变量 |
| AI 与外部请求 | Python 标准库 urllib；兼容 Chat Completions 的 HTTPS 服务 |
| 页面 | 本地 Vue 3 脚本、HTML、CSS、JavaScript |

## 环境要求

- **Python 3.10 或以上，推荐 Python 3.12**。
- 可使用 pip 安装 `requirements.txt` 中的依赖。
- AI 回复、真实微信授权和资讯同步需要访问相应外部服务。未配置 AI 时，其他业务仍可运行。

执行安装前先确认解释器版本：

```bash
python --version
```

如果输出为 Python 3.8 或 3.9，请先切换解释器。虚拟环境会沿用创建它时使用的 Python 版本。

## 快速开始

将项目克隆或下载到本地，在项目根目录执行以下步骤。

### 1. 创建虚拟环境并安装依赖

Windows PowerShell：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

macOS / Linux：

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

后续命令中的 `python` 指上述虚拟环境的解释器。可以激活环境后执行，也可以直接使用 `.\.venv\Scripts\python.exe` 或 `.venv/bin/python` 替代。

如果已安装 uv，也可用 `uv venv --python 3.12` 创建环境，再按上述方式安装依赖。

### 2. 初始化演示数据

```bash
python scripts/init_data.py
```

该脚本会建表并增量写入演示数据；在全新数据库中包含 7 个账号、51 条教材、10 门课程、10 条挂牌和 4 个交接点，同时关联 48 份封面资源。重复执行会复用已有数据，不会重置已有账号密码或已发生的交易。

如果只需要空业务库，可以跳过此步：应用启动时仍会自动建表并写入默认业务参数，但不会创建管理员或演示账号。

### 3. 启动服务

```bash
python run.py
```

| 地址 | 说明 |
| --- | --- |
| <http://127.0.0.1:8000/> | 平台页面 |
| <http://127.0.0.1:8000/api/docs> | Swagger 接口文档 |
| <http://127.0.0.1:8000/api/openapi.json> | OpenAPI 定义 |
| <http://127.0.0.1:8000/api/health> | 健康检查 |

健康检查的正常返回示例：

```json
{"code":0,"msg":"success","data":{"status":"ok","service":"campus-book-cycle"}}
```

使用 `Ctrl+C` 停止服务。`DEBUG=true` 时，开发入口会监听 `src/` 的修改并自动重启。

### 演示账号

以下密码仅是首次初始化时的默认值；如果已配置 `DEMO_PWD` 或 `ADMIN_PWD`，以配置值为准。

| 角色 | 学号 / 登录账号 | 默认密码 | 说明 |
| --- | --- | --- | --- |
| 学生 | `20230001` | `campus@2026` | 常规演示账号，已绑定微信演示身份 |
| 学生 | `20230002`、`20230003`、`20230005`、`20230006` | `campus@2026` | 可用不同账号演示交易双方 |
| 学生 | `20230004` | `campus@2026` | 信用分 55，受发布门槛限制，仍可购买 |
| 平台管理员 | `admin` | `admin@2026` | 审核、用户管理、业务参数与统计 |

交易示例：用 `20230002` 预约 `20230001` 的挂牌，卖方登录后确认，再由买卖任一方输入核销码完成交易。平台管理员也可核销。

## 配置

默认配置可以启动本地演示。需要修改时，将 `configs/.env.example` 复制为 **`configs/.env`** 并编辑：

```powershell
# Windows PowerShell
Copy-Item configs/.env.example configs/.env
```

```bash
# macOS / Linux
cp configs/.env.example configs/.env
```

已存在 `configs/.env` 时直接编辑现有文件。应用默认只读取该路径；系统环境变量的优先级更高。修改配置后需重启服务。

| 配置项 | 默认值 / 行为 | 作用 |
| --- | --- | --- |
| `DEBUG` | `true` | 控制 `run.py` 的开发热重载 |
| `BOOKLOOP_ENV_FILE` | `configs/.env` | 指定其他环境文件；需在启动前设置为系统环境变量 |
| `BOOKLOOP_DATA_DIR` | `data` | 运行数据目录；相对路径按项目根目录解析 |
| `SECRET_KEY` | 开发用默认值 | JWT 签名密钥；部署时设置独立随机值 |
| `AES_KEY` | 留空则生成并保存密钥文件 | 学号和手机号的加密密钥；已有数据库必须继续使用原密钥 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `120` | 访问令牌有效期 |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | 刷新令牌有效期 |
| `DEMO_PWD` / `ADMIN_PWD` | 见演示账号表 | 仅对首次创建的对应账号生效 |
| `WECHAT_APPID` / `WECHAT_SECRET` | 空 | 真实微信授权所需凭据 |
| `WECHAT_MODE` | `mp_h5` | 公众号网页授权；`open_qr` 表示开放平台扫码 |
| `WECHAT_REDIRECT_URI` | `http://127.0.0.1:8000/` | 微信授权回调地址 |
| `WECHAT_MOCK` | 未提供微信凭据时默认开启 | 示例配置显式设为 `true`；真实授权需改为 `false` |

`data/seed/` 始终从项目根目录读取，不随 `BOOKLOOP_DATA_DIR` 改变。这样可用不同运行数据目录进行隔离演示或检查。

### 连接小循 AI

在 `configs/.env` 中填写服务提供方的实际凭据：

```dotenv
AI_ENABLED=true
AI_BASE_URL=https://token.sensenova.cn/v1
AI_API_KEY=填写服务提供方的密钥
AI_MODEL=deepseek-flash
```

`AI_BASE_URL` 是 HTTPS API 根地址，后端会追加 `/chat/completions`。所选模型需要能按提示返回 JSON 对象，包括回答正文、书目 ID 和建议追问。配置值中的默认地址和模型不代表项目自带可用额度。

| 可选项 | 默认值 | 行为 |
| --- | --- | --- |
| `AI_MODELS` | 空 | 逗号分隔的额外可选模型；主模型及备用模型自动加入可选列表 |
| `AI_FALLBACK_MODEL` | 空 | 主模型收到 429 时，在剩余超时预算内尝试一次备用模型 |
| `AI_MAX_TOKENS` | `4096` | 单次输出 token 上限，实际限制在 512～8192 |
| `AI_TIMEOUT_SECONDS` | `45` | 单次回复的超时预算，实际限制在 5～60 秒 |
| `AI_HOURLY_LIMIT` | `100` | 当前服务进程的每小时全局提问额度 |

重启后访问 `/api/assistant/status`，`data.enabled=true` 表示已启用且存在密钥，不代表服务商连通性已验证。可在页面实际发送一条提问检查回复。

没有密钥或关闭 AI 时，对话接口返回 503 和配置提示。助手不会代替用户创建订单、发布教材或修改私人数据。

## 数据与维护

### 数据位置

```text
data/
├── seed/                  # 随项目分发的演示数据与封面
│   ├── demo.json
│   ├── cover-library.json
│   └── covers/
├── app.db                 # 首次初始化或启动时自动生成
├── .aes_key               # 未配置 AES_KEY 时自动生成
├── uploads/               # 上传图片
├── campus_news/           # 新闻快照与下载配图
└── backups/               # 封面导入脚本生成的数据库备份
```

备份前停止服务，将数据库、对应加密密钥及上传目录一起备份；如使用环境变量 `AES_KEY`，还需保留原配置。数据库与密钥不匹配会影响账号查询和字段解密。`configs/.env`、运行数据库、密钥及上传内容已通过 `.gitignore` 排除。

### 教材目录导入

```bash
python scripts/import_books.py "教材目录.xlsx"
```

可先从 `/api/catalog/import/template` 下载模板。表头使用中文列名：`课程代码`、`课程名`、`书籍编号`、`书名`、`作者`、`出版社`、`版次`、`定价`、`任课教师`、`学院`、`学期`、`用途`。

每行应填写书名；填写课程代码时会建立课程关联。编号留空可自动分配，提供编号时须为 1～13 位数字；兼容旧表头 `ISBN`。库中字段虽名为 `isbn`，其当前含义是 **13 位平台书籍编号**，不能据此判断出版 ISBN。

### 封面导入与演示数据重建

```bash
python scripts/import_covers.py
```

封面导入读取 `data/seed/cover-library.json`，匹配已有书目或补建目录。脚本会先将 SQLite 数据库备份到当前运行目录下的 `backups/`。`--renumber` 会重新编排全部平台书籍编号，应确认外部引用后再使用。

```bash
python scripts/init_data.py --reset
```

**`--reset` 会删除当前运行数据库的全部业务表并重建演示数据。** 仅用于确认可以清空的数据环境，执行前先备份。

后台维护线程启动后每 60 秒检查订单超时、挂牌到期、暂存超期和长期未登录账号的挂牌。校园资讯成功同步后 72 小时再更新；失败后保留原内容，一小时后重试。

## 部署说明

默认入口只监听本机 `127.0.0.1:8000`。需要更改端口或监听地址时，可在项目根目录运行：

```bash
python -m uvicorn src.main:app --host 0.0.0.0 --port 8000 --workers 1
```

当前实现适合单进程部署：限流与参数缓存在内存中，每个进程都会启动自己的维护线程。对外提供服务时，应配置 HTTPS 反向代理、持久化数据目录和实际允许的跨域来源。

短信验证码目前固定为 `888888`，微信支持演示身份，上传扫描也仅保留接入钩子。这些是演示实现；对外部署前需要接入实际认证及检测服务，并关闭微信模拟模式、更换开发密钥和默认账号密码。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 提示 Python 版本不符合要求，或出现类型注解异常 | 确认运行和创建虚拟环境的解释器均为 Python 3.10+ |
| 提示找不到 `model_validator`、`DeclarativeBase` | 用当前虚拟环境重新安装 `requirements.txt`，确保使用 Pydantic 2 和 SQLAlchemy 2 |
| 页面能打开，但没有书籍和演示账号 | 执行 `python scripts/init_data.py`；只启动应用不会导入业务数据 |
| 修改环境文件没有生效 | 确认编辑的是 `configs/.env`，检查同名系统环境变量并重启服务 |
| AI 提示未连接或不可用 | 检查密钥、HTTPS API 根地址、模型名和额度；503、429、504 分别可能表示不可用、限流和超时 |
| 移动数据库后无法登录 | 核对原数据库对应的 `.aes_key` 或 `AES_KEY`，不要为旧库重新生成密钥 |
| 端口 8000 被占用 | 停止原服务，或使用 Uvicorn 命令指定其他端口 |

## 项目结构

```text
BookLoop/
├── README.md              # 运行、配置与维护说明
├── CODE.md                # 后端主要功能与代码阅读指南
├── run.py                 # 开发启动入口
├── requirements.txt       # Python 直接依赖
├── configs/               # 环境配置与示例
├── src/
│   ├── main.py            # 应用装配、生命周期、静态资源
│   ├── db.py              # 引擎、会话、建表与兼容补列
│   ├── models.py          # ORM 模型
│   ├── schemas.py         # 请求模型
│   ├── core/              # 配置、认证、权限、限流、响应
│   ├── routers/           # HTTP 业务接口
│   └── services/          # 可复用业务逻辑与外部服务调用
├── scripts/               # 演示数据、Excel 和封面导入
├── data/seed/             # 可复现种子数据
├── web/                   # 直接托管的页面与静态资源
└── design/                # 设计资料、图片和课程文档
```
