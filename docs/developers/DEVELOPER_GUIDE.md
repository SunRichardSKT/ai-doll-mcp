# 开发、接口与打包

从源码构建固件、维护服务与接口，并生成交付包。[教程目录](../README.md) · [完整包安装](../start/AI_INSTALL.md)

当前一代 C3 固件为 **0.1.8**，配套软件为 **0.1.8**。[固件下载](https://github.com/SunRichardSKT/ai-doll-mcp/releases/tag/v0.1.8) · [软件下载](https://github.com/SunRichardSKT/ai-doll-mcp/releases/tag/v0.1.8) · [更新说明](../../CHANGELOG.md)。源码中的 `delivery/` 保存下载入口和校验元数据，安装包在 GitHub Releases。

## 项目结构

| 目录 / 文件 | 用途 |
| --- | --- |
| `firmware/src/` | 设备固件、网页、传感器与上传驱动 |
| `firmware/prebuilt/` | 当前四个烧录文件与校验清单 |
| `src/ai_doll/core/` | 共享上下文、事件策略、摘要与历史管理；旧 tools 路径兼容 |
| `clients/operit/` | 统一手机 ToolPkg、配置、工作流和设置面板 |
| `tools/` | 采集、MCP、事件桥、管理页和测试 |
| `deploy/direct-server/` | Linux Docker / Caddy 配置 |
| `templates/` | 公共连接 / 宿主示例，非个人配置 |
| `docs/` | 使用、接口、AI 指引与分阶段报告 |
| `python/` | 完整包运行环境；源码仓库仅说明和元数据 |
| `build/` | 本机配置、SQLite、生成物与证据，不公开 |

维护规则见[AGENTS.md](../../AGENTS.md)。硬件与交付下载见 [公开硬件目录](https://github.com/SunRichardSKT/ai-doll-mcp/tree/main/hardware/gen1/pcb)和 [交付说明](https://github.com/SunRichardSKT/ai-doll-mcp/blob/main/delivery/README.md)。

## 常用端口

| 默认端口 | 服务 | 默认范围 |
| --- | --- | --- |
| 8769 | Windows 管理中心 | 回环 |
| 8768 | 电脑采集 / 历史 / 事件桥 | 回环 |
| 8771 | HTTP / 私密 MCP | 回环；两种入口不要同时启动 |
| 8774 | Secure 专用 MCP 网关 | 回环 |
| 8781 | 设备直传接收服务 | 手工默认回环，本机启动器可选 LAN |
| 8782 | 直传数据库 MCP | Python `--mcp` 启用；Linux Compose 默认启用 |
| UDP 28768 | 已配对设备发现 | 可信局域网广播 |

设备根网页与 MCP 地址是不同用途。Linux 小型包共用接收数据库并提供 19 工具，地址绑定单个配对设备。接口分别见 [工具目录](MCP_TOOLS.md)、[事件桥](PROACTIVE_INTERACTION.md)、[直传服务](DIRECT_SERVER.md)。

## 从源码首次准备开发环境

源码仓库不含 `python/python.exe`。在 Windows 安装开发用 Python 3.12 和 Node.js 18+ 后，从项目根目录建立环境；不要先运行随包解释器或复制别人的 `.venv`：

```powershell
py -3.12 -X utf8 -m venv .venv
.\.venv\Scripts\python.exe -X utf8 -m pip install -r requirements-companion.txt -r requirements-flash.txt
node --version
```

后续源码命令使用这个 `.venv`；MCP 测试使用声明并安装的 SDK，不把 `.tools/` 中的旧轮子加入导入路径。中文路径下显式使用 `-X utf8`。只有制作完整 Windows 交付包时才需要另外构建随包 Python。

已经下载完整 Windows 包、只验证包内运行结果时，可以把下方测试命令中的 `.\.venv\Scripts\python.exe` 换成 `.\python\python.exe`，仍保留 `-X utf8`。包内解释器用于运行软件，不包含开发工具或 pip。

## 编译固件

复用上面的 Python 3.12 开发环境，为 PlatformIO 安装固定版本编译工具与构建端压缩器。日常随包 Python 不等于编译工具已安装：

```powershell
.\.venv\Scripts\python.exe -X utf8 -m pip install -r requirements-firmware.txt
.\tools\build_lab.ps1
```

唯一目标 `supermini-lab`。确认用户需要烧录、实际串口和占用情况后，才用 `build_lab.ps1 -Upload -Port 实际串口`。不自动全片擦除。镜像地址见 [预编译说明](../../firmware/prebuilt/README.md)。

构建后运行 `.\.venv\Scripts\python.exe -X utf8 tools/export_firmware.py`，导出本次三个编译镜像并为完整四文件更新清单。网页嵌入头文件在构建前生成，不提交。正式 USB 烧录使用 `Flash_ESP32.cmd` 或 `tools/flash_esp32.py`，才能生成新的内部设备编号、可选显示名及完整日志；PlatformIO 的直接 Upload 仅供开发调试，保留既有设备编号。

烧录器的`flash_sources.py`共用本地五文件／ZIP和GitHub正式Release选择逻辑。只提取同目录的四镜像及`FLASH_MANIFEST.json`，经地址、大小和SHA-256校验后保存到私有`build/flash-sources/`；下载还核对同版发布包的`SHA256SUMS.txt`。GitHub查询走公开Release页面，避免依赖未认证API额度。查询、下载和烧录分开，准备期间禁止更换来源或开始烧录，实际烧录记录所选来源和清单哈希。相关检查为`test_flash_sources.py`、`test_flash_server.py`、`test_flash_esp32.py`及`test_flash_ui.cjs`；不需访问真实开发板。

原生源码 `firmware/src/archive_lease.h`，随源码包保留；它只包含有限归档租约策略，不改变NVS、Flash分区或电气参数。二维码网页使用随包的 `clients/operit/vendor/qrcodegen.js` 与 `tools/pairing_connection.js`。构建前会额外生成 `firmware/src/pairing_asset.h`、`firmware/src/setup_page_asset.h`、`firmware/src/wifi_feedback_asset.h`及工具清单的`firmware/src/device_tools_asset.h`，与其他 `*_asset.h` 一样由来源生成，不提交或重新加入源码允许列表；修改来源后重新编译和导出镜像，不能只替换网页源码。

[一代固件](../../firmware/README.md)支持压力、NTC、湿润片与干接点。`expansion_inputs.h`保留开关去抖，`resistive_inputs.h`实现NTC与湿润片；OneWire、LIS3DH及PWM执行器不在当前驱动范围。构建保留原分区、SDK回溯与coredump；`check_firmware.py`核对能力标识、版本及镜像。`test_expansion.py`检查压力阈值与旧扩展配置隔离，后台历史仍兼容旧事件。

## 验证原则与入口

本地算法 / 协议测试、真实开发板、目标聊天和真实模型分开记录。用模拟事件验证软件，不称为实体传感器验收。按改动选相关套件，不在用户互动期间执行会重启或覆盖缓存的测试。

```powershell
.\.venv\Scripts\python.exe -X utf8 -m unittest discover -s tools -p test_chat_gateway.py
.\.venv\Scripts\python.exe -X utf8 -m unittest discover -s tools -p test_remote_server_install.py
.\.venv\Scripts\python.exe -X utf8 -m unittest discover -s tools -p test_history_management.py
```

Node / Playwright 页面测试需要开发者另装对应环境，运行 `tools/test_*.cjs`；不属于新手安装步骤。`test_private_mcp_device.py`、`test_offline_device.py` 等实机入口会产生模拟记录，后者会重启并验证容量覆盖，先读文件说明、停采集并确认没有活跃会话。

`tools/test_archive_lease.py` 在隔离临时目录编译并执行生产租约头文件，另用明确设备替身检查真实SQLite提交后ACK、续租、重启和争用；该开发测试需要PATH中有支持C++11的 `g++`。它不是设备烧录或目标Operit验收。对应电脑传输与离线回归为 `test_device_transport.py`、`test_offline_archive.py`。

## 制作交付包

软件与固件使用 AGPL-3.0-only，硬件设计使用 CERN-OHL-S-2.0；范围和第三方例外见 [项目许可](../../LICENSING.md)。下载包必须携带 `LICENSE`、`hardware/LICENSE` 和 `LICENSING.md`，保留依赖自己的许可证。发布修改版网络服务时提供实际运行版本的完整源码入口；不要把上游滚动 `main` 当作修改版对应源码。仅修改许可说明时不重编译或刷写设备。

从干净源码制作完整包时，先完成上面的开发环境准备，再依次执行：

```powershell
.\.venv\Scripts\python.exe -X utf8 tools/build_portable_python.py
.\.venv\Scripts\python.exe -X utf8 hardware/gen1/enclosure/package_enclosures.py --output delivery/AI_Doll_Enclosures_v0.1.5.zip --stacked-output delivery/AI_Doll_Stacked_Enclosure_v0.1.5.zip
.\.venv\Scripts\python.exe -X utf8 tools/package_companion.py
.\.venv\Scripts\python.exe -X utf8 tools/audit_delivery.py delivery/AI_Doll_Code_v0.1.8.zip
.\.venv\Scripts\python.exe -X utf8 tools/audit_delivery.py delivery/AI_Doll_Server_v0.1.8.tar.gz
.\.venv\Scripts\python.exe -X utf8 tools/check_documentation.py --repository .
.\.venv\Scripts\python.exe -X utf8 tools/check_documentation.py --archive delivery/AI_Doll_Code_v0.1.8.zip
.\.venv\Scripts\python.exe -X utf8 tools/check_documentation.py --archive delivery/AI_Doll_Server_v0.1.8.tar.gz
```

`build_portable_python.py` 从官方 CPython 和固定 wheel 构建 Windows x64 运行环境，需要联网。已有完整运行环境时先验证并复用，不要再次覆盖运行中的 `python/`；确需重建时，在停止本项目服务后，将整个已有 `python/` 移到项目内明确的备份位置，再恢复源码的 README、许可和版本元数据后构建。不要打包开发用 `.venv`。

`hardware/gen1/enclosure/package_enclosures.py` 使用已有导出模型和校验文件，生成当前插座板、已制带线板和充电模块三类外壳及独立带线板堆叠包。修改几何时先按[外壳说明](../../hardware/gen1/enclosure/README.md#生成与上传)准备CAD环境、重新生成并检查。完整打包器会核对机械包并生成手机ToolPkg，需要Node.js。

上述命令不重新编译固件；默认使用仓库中已配套校验的四个预编译镜像。只有修改了固件源码时，才先完成“编译固件”与导出清单，再打包。ZIP / TAR 内 `MANIFEST.json` 是逐文件 SHA-256，ToolPkg 使用 `CHECKSUMS.json`。`DELIVERY_MANIFEST.json` 和 `SHA256SUMS.txt` 记录 Windows、Linux、PCB 与独立手机工具包的哈希。

完整包发布到 GitHub Releases。维护工位的独立包按其[打包指南](../start/FACTORY_CHECK.md)构建。源码中的 `delivery/` 保存下载入口与校验清单。Linux 安装器从相同版本的 Release 下载包和校验文件。历史版的校验应使用该版 Release 附带的 `SHA256SUMS.txt` / `DELIVERY_MANIFEST.json`，不能使用滚动更新的 main 清单。目录与冗余清理规则见 [项目结构](REPOSITORY_LAYOUT.md)。

首页与使用指南维护在源文件中，打包复用相同文档；不得将配对、个人历史、隧道令牌或日志加入允许清单。发布前验证所有 Markdown 链接、实际下载校验、固件 / PCB 非文档文件未意外改变。

## 扩展传感器 / 宿主

Claude Code 本机配置通过 `tools/install_companion_mcp.py --client claude_code` 导出，保留绝对路径并显式声明 `type: "stdio"`；服务器页面导出 `type: "http"` 与完整设备地址。两者使用相同工具，配置不改写用户的全局 Claude 设置。客户端格式与导出回归在 `test_official_client_configs.py`，STDIO 协议在 `test_companion_experience_sdk.LocalSDKTests.test_stdio_new_tools`，界面在 `test_operit_setup_ui.cjs`、`test_operit_no_pc_ui.cjs`。

新传感器需实现真实驱动、参数验证、资源冲突与故障质量，再加入能力列表，见 [通道扩展](../daily/SENSOR_CHANNELS.md)。原应用事件接入必须持久去重、处理取消和共享聊天队列，见 [原聊天指南](EXISTING_CHAT.md)。

当前范围与后续工作见 [验证汇总](../reports/VALIDATION.md)和 [开发计划](DEVELOPMENT_PLAN.md)。

## Operit 统一入口

手机主源码在 `clients/operit/`，运行 `.\.venv\Scripts\python.exe -X utf8 tools/package_operit.py` 生成单个 `.toolpkg`。完整包构建会自动包含它。当前 Android 调度、文件选择器和真实后台回复边界见 [统一使用指南](../integrations/OPERIT_SETUP.md)。

运行中的配置修改使用 `settings.updateConfig`，将读取、局部修改和保存放在同一队列中。跨网络等待的操作提交时核对 `control_generation`；停止操作递增该值，使旧请求失效。设备恢复使用明确错误码：`device_restarted` 可重试，`device_identity_changed` 与 `direct_upload_enabled` 停止当前直连任务。相关回归在 `test_operit_storage.cjs` 和 `test_operit_sync_lifecycle.cjs`。

公开工具直接返回结果或Promise，交由Operit按调用完成；不要在await之后调用环境`complete`。1.12.2并发前台与后台调用时，该环境回调可能指向另一调用。`test_operit_registration.cjs --upstream 本地官方runtime目录`用官方运行代码复现旧结果错位，并验证两个返回值隔离；官方脚本缓存仅放在`build/`，不随包交付。

触摸回应风格使用本机`settings.json`的可选`reply_prompt`，缺省或空白沿用`interaction.DEFAULT_REPLY_PROMPT`。`set_experience`只更新提交字段，支持离线保存；每批生成前读取最新值，跨三种连接通路一致。旧配置无须迁移。保留完整事件与回执，用户自定义文本只替换默认回应风格，不作为连接、模型、聊天或工作流配置执行。对应检查在统一工具、队列与官方界面桥用例中。

二维码解码使用本地jsQR（Apache-2.0），生成使用Nayuki（MIT）；固定来源、提交及SHA-256记录在 `clients/operit/vendor/SOURCES.json`，许可证随工具包和需要相应资源的服务包交付。Nayuki的随包JS已由固定TypeScript版本编译，普通源码打包不需重新下载依赖或运行TypeScript编译器。改动供应商文件时先核对来源、许可和哈希，再更新资源与检查；不引入CDN。手机扫码流程使用相机／图片选择器与本地WebView，异步图片解码完成后再读取结果，不能假设 `evaluateJavascript` 等待网页Promise。

源码构建 Docker 前同样需要先生成该 ToolPkg，要求开发环境具有 Node.js 18+；使用 Release 的 Linux 包部署时已包含工具包，用户不需要安装 Node 或另装手机服务。

##临时热点与管理访问

未开启常开时，临时配对窗口最长600秒；新配置的STA首次连通后最多再保留90秒，重复连接不延长窗口。已有STA连接时手动打开保留完整窗口及STA链路；无网只退避重连，不自行开AP。BOOT、USB `setup_mode` 或已授权LAN管理可开启；热点客户端不能通过HTTP续窗。关闭AP不清除Wi-Fi、身份、通道、校准或归档租约。

切网确认时限见 `setup_pairing_handoff_sec`，热点常开状态见 `setup_hotspot_always_on`。Operit 先在热点读取设备，进入配网页连接 2.4 GHz Wi-Fi，再点“返回向导并检查联网”。看到“退出热点并完成连接”时点一次。手机回到家庭网络后，向导核对设备身份、认证并保存连接。支持切网恢复的临时热点若约 30 秒未收到确认，会重开一次。常开或未自动回连时，手动切网并点“检查并完成连接”。

设备状态提供 `setup_window_supported`、`setup_remaining_sec`、`setup_password_required`（已保存的下次热点密码状态）。`POST /api/hotspot`仅为设置页管理接口，要求现有管理鉴权、同源检查和`X-Setup-Token`，action 为 open、close、always_on 或 password；password为空或8～63字节，下次开热点生效。USB维护示例：`{"cmd":"setup_mode","password":"","enabled":true}`重设热点为无密码并开启临时窗口；`enabled:false`仅关闭。没有增加模型可用工具。

`/api/identity`公开最少身份信息；`/api/setup`及状态、配置API要求物理热点窗口、已配对令牌，或已开启的网页登录认证。静态页面不含凭据，允许加载；新浏览器裸LAN地址不会导出令牌。已配对客户端给设置链接附加`#setup_token=...`，网页读入sessionStorage后清除片段，不放入查询参数或日志。若开启网页登录仍须登录；物理热点窗口提供登录恢复，独立热点密码仍生效。

服务器直传与OTA沿用原鉴权和LAN限制。网页开关热点不应中断在线STA或上传，实际无线、手机切网和OTA仍需目标设备验收。旧固件保持原行为，需要升级镜像才获得限时策略。

## 自动检查与修订维护

每次push／PR运行 `.github/workflows/checks.yml`，检查固件清单及固定分区、生产网络与租约策略、完整ToolPkg、实际MCP SDK、文档和Linux交付包。使用已声明依赖，不访问真实板子或手机，不自动发布。Windows完整包仍需本地运行环境与交付审计。

`tools/check_firmware.py` 在导出及完整打包时也执行，保持原历史分区和双OTA槽。每日手机JSON为128条间隔的兼容检查点，已提交归档段保留全部尾部记录；不能只拷贝日文件作完整导出。设置／任务副本校验用于恢复，不承诺文件系统fsync或物理断电安全。详见[0.1.1修订](../../CHANGELOG.md)。

## 一代 v0.1.8 固件资源与工具清单

`device_tools.json`是设备工具元数据的唯一编辑入口；修改后重新构建，不手工维护生成头文件。`channel_rpc.h`只将Flash内元数据交给真实JSON序列化器，分发在`lab_main.cpp`，需要同时维护协议与处理函数。`test_firmware_tools.py`在已有ArduinoJson头文件后编译生产函数并用MCP SDK核对输出，CI固件任务会先安装固定库并编译完整应用。

网页精简只在构建端运行：rJSmin固定源码和许可证位于`tools/vendor/`，gzip编码器Zopfli固定为0.4.3；运行前安装`requirements-firmware.txt`，不要把开发依赖塞进随包Python。更新Nayuki派生脚本时按`clients/operit/vendor/SOURCES.json`的固定TypeScript／Terser命令和配置重建，更新散列并保留许可证；普通构建复用已校验的派生JS，无需npm下载。

压缩资源的浏览器回归使用`test_hotspot_ui.cjs --firmware`、`test_pairing_portal.cjs --firmware`、`test_ota_ui.cjs --firmware`与`test_developer_ui.cjs --firmware`，读取实际生成头文件的gzip数据。它们使用API替身，不访问用户开发板。检查含64位事件编号与完整HTTPS能力，不能改用不兼容的nano格式库或删除回溯支持来取得尺寸收益。

## 网络与配网页

`network_policy.h`中的NetworkRecovery为纯策略，`network_state.h`负责无线电操作。`setup_page.h`由构建生成gzip网页，热点及常见手机探测入口进入简洁向导；认证策略保持原样。新增测试为`test_setup_page.cjs`（可加`--firmware`读取实际嵌入字节），现有`test_hotspot_policy.py`及`test_event_integrity.cpp`检查恢复与历史文件兼容。源包必须包含setup_page.h，不提交派生头文件。

空间测量及取舍见[网络优化报告](../reports/FIRMWARE_NETWORK.md)，BLE尺寸探针不进入任何交付包。

## 电阻扩展与标定

一代 J1～J8 对应 MUX 0～7，先核对配置中的实际映射。以默认 J2／CH1 为例，选择“擦眼泪感应片”和“已接入”并保存。在“湿润片读数与干湿标定”分别观察稳定干布、湿布各约 5 秒，用干态最高值和湿态最低值计算阈值并保存。湿态最低值减干态最高值小于 3 时先检查电极接触、导通和布料，避免用混合采样的两个极值设阈值。湿阈值 1～31 时参考最近 16 次采样的均值。

实现位置为 `firmware/src/resistive_inputs.h`（换算与时序）、`channel_devices.h`（能力与配置）、`touch_events.h`（采样）。0.1.5 将自定义阻温标定点保存在原通道配置中。设备先换算阻值，再按相邻标定点的对数阻值和开尔文温度倒数插值。新湿润通道默认独立触发，已保存的压力联动继续使用。两种模式沿用 `wetness/wipe` 作为回复事件。`test_resistive_inputs.py`、`test_expansion.py` 和 `test_resistive_ui.cjs` 分别检查换算与触发、配置往返和手机网页。

## 首次连接与切网确认

配对草稿由 `core/pairing.js` 私有存储，`status.pairing` 返回安全摘要。网页返回时复用同一草稿并更新地址；新固件以 `network_ready`／`wifi_connected` 判断联网，旧固件兼容 IP。完成配对仍核对公开身份与认证，失败不覆盖连接。

设备 `/setup?client=operit` 仅调整呈现，保持鉴权、热点时限和保护。插件外层按钮读取进度，不依赖系统返回回调。USB 页面诊断折叠到开发者区；Windows 按实际客户端分流并保存选择；Claude 本机配置仅合并 ai_doll，公网路线使用已有 HTTPS 服务器。各平台支持依据见[官方客户端说明](../integrations/OFFICIAL_CLIENTS.md)。

回归入口：`test_operit_pairing.cjs`、`test_operit_pairing_ui.cjs`、`test_operit_setup_ui.cjs`、`test_setup_page.cjs --firmware`、`test_wifi_feedback.cjs --firmware`。构建空间与交付检查见[候选记录](../reports/ONBOARDING_013.md)。
