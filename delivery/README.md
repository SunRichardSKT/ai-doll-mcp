# 下载与交付文件

[第一代核心全连接说明书（PDF，14 页）](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.8/AI_Doll_Gen1_Connection_Manual_zh-CN.pdf)

[软件 v0.1.8](https://github.com/SunRichardSKT/ai-doll-mcp/releases/tag/v0.1.8) · [一代 C3 固件 v0.1.8](https://github.com/SunRichardSKT/ai-doll-mcp/releases/tag/v0.1.8)

一代固件默认使用 10 kΩ B3950，支持自定义阻温曲线和独立湿润触发。Windows 和 Linux 包均提供 Claude Code 连接入口。[端口设置](../docs/daily/SENSOR_CHANNELS.md) · [更新说明](../CHANGELOG.md)

使用 SullyOS（糯米机）请下载[专用适配包](https://github.com/SunRichardSKT/ai-doll-mcp/releases/tag/v0.1.8-sully.1)，按[电脑或手机配置说明](../docs/integrations/OFFICIAL_CLIENTS.md#sullyos)绑定聊天。一代 v0.1.8 无需刷机。

## 应该下载哪个

| 包 | 适合谁 | 解压后做什么 |
| --- | --- | --- |
| [AI_Doll_Code_v0.1.8.zip](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.8/AI_Doll_Code_v0.1.8.zip) | Windows 用户 / 软件开发者 | 普通 Chat 双击 AI_Doll.cmd；自建应用本机接收双击 AI_Doll_Server.cmd |
| [AI_Doll_Firmware_v0.1.8.zip](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.8/AI_Doll_Firmware_v0.1.8.zip) | 仅升级一代 C3 核心 | 按[无线升级说明](../docs/daily/OTA_UPDATE.md)操作，或使用配套 USB 烧录工具 |
| [AI_Doll_PCB_v0.1.5.zip](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.5/AI_Doll_PCB_v0.1.5.zip) · 11.10 MiB | 采购和手工焊接主板 | 按实物版本选择工程、BOM与制造文件，下单前复核 |
| [AI_Doll_Server_v0.1.8.tar.gz](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.8/AI_Doll_Server_v0.1.8.tar.gz) | 远程 Linux 服务器 | 运行 sudo bash Install_Server.sh，按提示填写域名 |
| [AI_Doll_Operit.toolpkg](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.8/AI_Doll_Operit.toolpkg) | Operit 安卓用户 | 在包管理中导入，选择电脑、服务器或仅手机连接，按标题绑定原聊天 |
| [AI_Doll_Enclosures_v0.1.5.zip](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.5/AI_Doll_Enclosures_v0.1.5.zip) · 4.93 MiB | 3D打印与机械修改 | 最终插座板、已制带线板及独立充电模块的加固壳；按实物选STL或STEP |
| [AI_Doll_Stacked_Enclosure_v0.1.5.zip](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.5/AI_Doll_Stacked_Enclosure_v0.1.5.zip) · 1.11 MiB | 已制带线板上下堆叠壳 | 长宽46.29×56.45mm，总高35.6mm；底壳、绝缘托板、上盖整套打印 |

Operit 无需为了取得手机工具包下载 Windows 包。服务器管理页可导出连接文件、连接码与临时二维码；仅手机模式默认从设备热点读取，不要求实体标签。原电脑入口继续兼容，完整包内含相同工具包。[统一安装](../docs/integrations/OPERIT_SETUP.md) · [免电脑指南](../docs/integrations/OPERIT_NO_PC.md)。

Windows包内置Python。Linux小型包不含Windows运行环境，由容器准备。PCB包保留第一代最终版与已制板参考资料；按[硬件目录](../hardware/gen1/pcb/README.md)区分版本，第一代最终版见[锁扣插座板](../hardware/gen1/pcb/candidates/c3-socket-20261105/README.md)。

[Windows 首次安装](../docs/start/AI_INSTALL.md) · [远程部署](../docs/integrations/REMOTE_SERVER_SETUP.md) · [给 AI 的执行指南](../docs/ai/AI_GUIDE.md) · [全部文档](../docs/README.md)

## 许可

软件 AGPL-3.0-only，硬件 CERN-OHL-S-2.0，第三方资源保留各自声明。具体适用范围见 [项目许可](../LICENSING.md)。

## 如何校验发布包

按下载版本核对校验值。一代 C3 固件 v0.1.8 的校验值见 [SHA256SUMS.txt](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v0.1.8/SHA256SUMS.txt)。

配套软件 v0.1.8 的校验值见 [DELIVERY_MANIFEST.json](DELIVERY_MANIFEST.json) 与 [SHA256SUMS.txt](SHA256SUMS.txt)。ZIP 和 TAR 内附逐文件清单 `MANIFEST.json`，ToolPkg 使用 `CHECKSUMS.json`。Linux 包另附 `.sha256`。

Linux安装入口位于本版 TAR 内，解压后运行 `Install_Server.sh`；使用同版安装器，保留原目录、项目名与数据卷。大型文件仅放在Releases，源码目录保留下载链接与校验元数据。


## 交付范围

公共包只包含代码、文档、固件、PCB 和公共模板，不包含个人配对、Wi-Fi、令牌或互动数据库。更新保留自己的 build 数据，远程部署保留数据卷。

新板烧录：双击 Flash_ESP32.cmd，可选随包固件、本地项目固件 ZIP 或查询 GitHub 最新正式版，校验后点击一键烧录。日常管理：双击 AI_Doll.cmd。手机连接娃娃热点后，配网页为 http://192.168.4.1/setup，未开启“热点常开”时，首次热点最长开放 10 分钟，新配网成功后最多再保留 90 秒，可点“完成并退出热点”提前关闭。开启常开后可手动切回家庭网络。运行中长按 BOOT 约 3 秒再松开可重开热点，保持 RST 不动。

每次 USB 烧录产生新内部配对编号；可选择自定义显示名和热点名并保留独立日志；标准烧录保留设置，恢复出厂才清空设备。安装后按实际通道检查采样与聊天接入，检查记录见[验证汇总](../docs/reports/VALIDATION.md)。
