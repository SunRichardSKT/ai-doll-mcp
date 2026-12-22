# AI Doll 维护入口

一代 ESP32-C3 · v0.1.9　[AI 操作指南](docs/ai/AI_GUIDE.md) · [机器可读清单](docs/ai/gen1.json) · [新手操作步骤](docs/product/新手说明书.md)

面向人类的教程从 [docs/README.md](docs/README.md)开始。AI 安装、调用和硬件测试规则在 [docs/ai/AI_GUIDE.md](docs/ai/AI_GUIDE.md)。开发、构建与交付见 [docs/developers/DEVELOPER_GUIDE.md](docs/developers/DEVELOPER_GUIDE.md)。

- 根据本次实际文件、进程、工具返回和设备身份继续工作，不把旧报告当作当前状态。
- 所有ESP32-C3板型及V2／V2.2等PCB修订属于第一代，硬件从hardware/gen1查找；第二代S3研发状态从hardware/gen2开始，不把计划或问卷当作工程交付。
- USB 烧录每次产生新设备名称；在配对更新和测试中使用新返回的 ID，不硬编码某个用户的设备编号。
- 只接了 CH0 时，只能据此验收 CH0；模拟数据不能证明实体传感器可用。
- 固定配置页 192.168.4.1 需要连接设备热点；127.0.0.1 的管理页只能在运行软件的电脑打开。
- 保留用户历史和已保存校准。已有授权继续执行；不因常规实现选择重复请求确认。
- build/、.tools/、用户配置、日志和数据库不进入 Git 或公共包。
- 修改相关代码后运行相应检查；发布前验证固件清单、完整交付包、文档链接和密钥排除。
- 不把废弃镜像、生成的网页嵌入头文件或旧交付包重新加入源码仓库。可下载的完整包在 GitHub Releases。
- 测试使用声明并安装的 MCP SDK，不把 .tools/ 的旧 Python 二进制轮子插到导入路径前面。
- 软件和固件使用 AGPL-3.0-only；PCB、外壳与制造设计使用 CERN-OHL-S-2.0，具体范围见 [LICENSING.md](LICENSING.md)。保留第三方声明；下载包携带完整许可，网络修改版提供实际对应源码。
