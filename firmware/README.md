# 第一代 ESP32-C3 固件

一代正式版 v0.1.9 支持配网时选择热点常开或提前退出临时热点。[配网与恢复](../docs/daily/WIFI_CONNECTION.md) · [AI 操作指南](../docs/ai/AI_GUIDE.md)

这里的 `supermini-lab` 构建目标、`src/` 源码和 `prebuilt/` 镜像均属于第一代 C3 核心，适用于已制带线板与最终锁扣插座板。固件 0.1.7 增加湿润片低读数滤波和干湿标定。设备设置页从 0.1.6 起会自动检查正式发布的新版本。

固件目录保留现有位置，供构建、烧录及OTA工具使用；产品代际见[硬件分类](../hardware/README.md)。目前没有在此提供ESP32-S3二代构建目标或预编译镜像，二代状态见[研发进度](../hardware/gen2/README.md)。

- [预编译镜像与烧录地址](prebuilt/README.md)
- [第一代PCB与接线](../hardware/gen1/README.md)
- [构建与导出](../docs/developers/DEVELOPER_GUIDE.md#编译固件)

软件版本、设备身份、校准和历史的管理方式不因硬件归类改变。
