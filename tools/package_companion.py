"""Package the current code and PCB with explicit public-file allowlists."""
import argparse
import hashlib
import json
import pathlib
import zipfile
import gzip
import io
import tarfile
import posixpath
import re
from urllib.parse import urlsplit
from _source_path import load

ROOT = pathlib.Path(__file__).resolve().parents[1]
VERSION = load('ai_doll.core.version').VERSION
TOOLS = (
    'build_product_materials.py',
    'wifi_feedback.js',
    'test_wifi_feedback.cjs',
    'firmware_test_assets.cjs',
    'test_firmware_tools.py',
    'test_firmware_compat.py',
    'test_setup_page.cjs',
    'qrcodegen_minify.json',
    'vendor/rjsmin.py',
    'vendor/rjsmin.LICENSE',
    'vendor/SOURCES.json',
    'check_firmware.py',
    'test_firmware_delivery.py',
    'test_operit_storage.cjs',
    'pairing_connection.js',
    'test_pairing_exports.py',
    'test_pairing_portal.cjs',
    'test_hotspot_policy.py',
    'test_hotspot_ui.cjs',
    'test_operit_pairing.cjs',
    'test_operit_pairing_ui.cjs',
    'test_operit_qr.cjs',
    'test_operit_archive.cjs',
    'test_operit_sync.cjs',
    'test_operit_sync_lifecycle.cjs',
    'test_archive_lease.py',
    'operit_metadata.py',
    'test_operit_metadata.py',
    'test_operit_queue.cjs',
    'test_operit_continuous.cjs',
    'test_operit_controls.cjs',
    'test_operit_phone.cjs',
    'test_operit_server.py',
    'operit_server_sdk_runner.cjs',
    'test_operit_no_pc_ui.cjs',
    '_source_path.py',
    'test_shared_core.py',
    'test_operit_registration.cjs',
    'prepare_operit_registration_check.py',
    'test_operit_ui_bridge.cjs',
    'test_companion_startup.py',
    'test_flash_ui.cjs',
    'test_operit_address.cjs',
    'test_developer_ui.cjs',
    'companion_experience.py',
    'companion_experience.js',
    'test_companion_experience.py',
    'test_companion_experience_sdk.py',
    'test_companion_experience_ui.cjs',
    'flash_esp32.py',
    'flash_sources.py',
    'test_flash_sources.py',
    'test_flash_esp32.py',
    'flash_server.py',
    'flash.html',
    'open_flash.ps1',
    'test_flash_server.py',
    'export_firmware.py',
    'test_network_policy.cpp',
    'check_documentation.py',
    'operit_service.py',
    'browser_mcp.py',
    'sully_service.py',
    'package_operit.py',
    'test_operit_service.py',
    'test_operit_unified.cjs',
    'operit_test_host.cjs',
    'test_operit_unified_sdk.py',
    'operit_unified_sdk_runner.cjs',
    'test_operit_setup_ui.cjs',
    'delivery_archive.py',
    'test_remote_server_install.py',
    'open_direct_server.ps1',
    'start_direct_server.py',
    'direct_setup.py',
    'test_direct_setup.py',
    'test_server_launcher.py',
    'runtime_python.ps1',
    'build_portable_python.py',
    'test_portable_build.py',
    'test_portable_runtime.py',
    'direct_server.py',
    'direct_mcp.py',
    'test_direct_mcp.py',
    'direct_server.html',
    'direct_server.js',
    'test_direct_server.py',
    'test_direct_frontend.cjs',
    'test_uplink_portal.cjs',
    'host_event_forwarder.py',
    'test_host_event_forwarder.py',
    'operit_simulator.py',
    'control_panel.py',
    'control_panel.html',
    'control_panel.js',
    'console_embed.js',
    'open_control_panel.ps1',
    'test_control_panel.py',
    'test_control_panel_ui.cjs',
    'install_tunnel_client.py',
    'secure_mcp.py',
    'secure_mcp.ps1',
    'test_secure_mcp.py',
    'verify_chat_calls.py',
    'remote_mcp.py',
    'private_storage.py',
    'sakura_frp.py',
    'owned_processes.py',
    'deploy_mcp.py',
    'remote_mcp.ps1',
    'install_chat_mcp.ps1',
    'package_remote_plugin.py',
    'audit_delivery.py',
    'test_private_mcp.py',
    'test_remote_deployment.py',
    'test_private_mcp_device.py',
    'Start_Remote_MCP.cmd',
    'Stop_Remote_MCP.cmd',
    'chat_mcp_gateway.py',
    'test_chat_gateway.py',
    'verify_mcp_connection.py',
    'test_bridge_lifecycle.cjs',
    'test_bridge_lifecycle_device.cjs',
    'conversation_queue.js',
    'test_conversation_queue.cjs',
    'test_existing_chat_mcp.py',
    'test_device_contention.py',
    'package_chatgpt_plugin.py',
    'launch_companion_mcp.ps1',
    'test_expansion.py',
    'test_resistive_inputs.py',
    'test_resistive_ui.cjs',
    'test_expansion_ui.cjs',
    'test_digital_mcp.py',
    'test_digital_ui.cjs',
    'test_digital_device.py',
    'ota_device.py',
    'ota_manager.js',
    'test_ota.py',
    'test_ota_ui.cjs',
    'history_management.py',
    'history_manager.js',
    'test_history_management.py',
    'test_history_ui_fixture.py',
    'test_history_ui.cjs',
    'test_history_mcp.py',
    'test_offline_archive.py',
    'test_offline_device.py',
    'test_offline_ui.cjs',
    'test_serial_transport.py',
    'test_event_integrity.cpp',
    'build_lab.ps1',
    'start_companion.ps1',
    'install_companion_mcp.py',
    'device_setup_server.py',
    'device_lab.py',
    'companion.py',
    'companion_mcp.py',
    'companion.html',
    'test_companion.py',
    'test_companion_device.py',
    'test_companion_ui.cjs',
    'test_mcp_sdk_device.py',
    'test_device_portal.cjs',
    'package_companion.py',
    'channel_editor.js',
    'embed_channel_editor.py',
    'firmware_link.py',
    'test_embed_assets.py',
    'test_channel_devices.py',
    'test_channel_ui.cjs',
    'test_pressure_calibration.cpp',
    'test_sensor_experience.py',
    'test_sensor_experience_ui.cjs',
    'interaction_bridge.py',
    'webhook_delivery.py',
    'mcp_events_adapter.py',
    'bridge_client.js',
    'bridge_demo.html',
    'install_bridge.ps1',
    'test_interaction_bridge.py', 'test_body_combinations.py', 'test_body_combinations.cjs', 'test_body_combinations_ui.cjs', 'test_official_client_configs.py', 'body_combinations_ui.js',
    'test_bridge_ui.cjs',
    'test_bridge_client.cjs',
    'device_transport.py',
    'pair_wifi_device.py',
    'test_device_transport.py',
    'input_observations.py',
    'test_input_observations.py',
    'test_feedback_features_ui.cjs',
    'device_discovery.py',
    'discover_device.py',
    'service_lifecycle.py',
    'run_background.py',
    'configure_startup.py',
    'test_device_discovery.py',
    'test_connection_recovery.py',
    'test_service_lifecycle.py',
    'test_wireless_recovery_ui.cjs',
)
DOCS = (
    'product/README.md',
    'product/content.json',
    'product/requirements.txt',
    'product/产品介绍.md',
    'product/新手说明书.md',
    'product/抱抱星_共感娃娃核心_产品介绍.pdf',
    'product/抱抱星_共感娃娃核心_新手说明书.pdf',
    'product/assets/core-hero.png',
    'product/assets/core-front.png',
    'product/assets/board-reference.jpg',
    'product/assets/IMAGE_NOTES.md',
    'reports/ONBOARDING_013.md',
    'README.md',
    'TROUBLESHOOTING.md',
    'ai/AI_GUIDE.md',
    'ai/gen1.json',
    'daily/CALIBRATION_AND_DAILY_MODE.md',
    'daily/DIGITAL_TEMPERATURE.md',
    'daily/HISTORY_MANAGEMENT.md',
    'daily/INTERACTION_OBSERVATIONS.md',
    'daily/NATURAL_COMPANION.md',
    'daily/OFFLINE_RECORDS.md',
    'daily/OTA_UPDATE.md',
    'daily/RUNTIME_AND_LOGIN.md',
    'daily/SENSOR_CHANNELS.md',
    'daily/USER_GUIDE.md',
    'daily/WIFI_CONNECTION.md',
    'developers/DEVELOPER_GUIDE.md',
    'developers/DEVELOPMENT_PLAN.md',
    'developers/DIRECT_SERVER.md',
    'developers/EXISTING_CHAT.md',
    'developers/MCP_TOOLS.md',
    'developers/PROACTIVE_INTERACTION.md',
    'developers/REPOSITORY_LAYOUT.md',
    'integrations/CHAT_MCP.md',
    'integrations/HOST_INTEGRATIONS.md',
    'integrations/OFFICIAL_CLIENTS.md',
    'integrations/OPERIT_NO_PC.md',
    'integrations/OPERIT_SETUP.md',
    'integrations/REMOTE_MCP.md',
    'integrations/REMOTE_SERVER_SETUP.md',
    'integrations/SECURE_MCP.md',
    'integrations/SERVER_QUICKSTART.md',
    'reports/VALIDATION.md',
    'reports/FIRMWARE_NETWORK.md',
    'reports/FIRMWARE_TRIM.md',
    'reports/FIRMWARE_INPUTS.md',
    'reports/RESISTIVE_INPUTS_012.md',
    'reports/WIFI_FEEDBACK.md',
    'start/AI_INSTALL.md',
    'start/FACTORY_SETTINGS.md',
    'start/MCP_TRANSPORT_DECISION.md',
    'start/QUICK_FLASH.md',
)
SOURCE = ('device_tools.json', 'remote_uplink.h', 'expansion_inputs.h', 'resistive_inputs.h', 'ota_update.h', 'event_storage.h', 'event_clock.h', 'event_integrity.h', 'lab_main.cpp', 'device_page.h', 'setup_page.h', 'touch_events.h', 'network_state.h', 'network_policy.h',
          'channel_devices.h', 'channel_rpc.h', 'pressure_calibration.h', 'device_discovery.h', 'archive_lease.h')
PREBUILT = ('firmware.bin', 'bootloader.bin', 'partitions.bin', 'boot_app0.bin', 'FLASH_MANIFEST.json', 'README.md')
SHARED_SOURCE = ('src/ai_doll/__init__.py', 'src/ai_doll/core/__init__.py', 'src/ai_doll/core/version.py', 'src/ai_doll/core/body_combinations.py',
                 'src/ai_doll/core/interaction_bridge.py', 'src/ai_doll/core/input_observations.py',
                 'src/ai_doll/core/history_management.py', 'src/ai_doll/core/companion_experience.py')
PCB_FILES = (
    'AI_Doll_V2_标准化采购BOM_20261003.csv', 'AI_Doll_V2_板外器件与测试点_20261003.csv',
    'AI_Doll_V2_丝印镜像修正_20261016.epro2', '元器件标准化核对记录.md',
    '丝印镜像修正说明_20261016.md', 'README.md',
)
PCB_PACKAGE = f'AI_Doll_PCB_v{VERSION}.zip'
CODE_README = (ROOT/'README.md').read_bytes().decode('utf-8')
PCB_README = f'# AI Doll PCB · v{VERSION}\n\n第一代最终版为34.29 × 44.45 mm双层C3八路锁扣插座板。下方保留早期已制带线板资料，按实物区分。\n\n- [主板与采购说明](hardware/gen1/pcb/README.md)\n- [早期已制带线板工程](hardware/gen1/pcb/AI_Doll_V2_丝印镜像修正_20261016.epro2)\n- [采购BOM](hardware/gen1/pcb/AI_Doll_V2_标准化采购BOM_20261003.csv)\n- [板外器件与测试点](hardware/gen1/pcb/AI_Doll_V2_板外器件与测试点_20261003.csv)\n- [在用制造资料](hardware/gen1/pcb/ordered-gerber-20260920/已下单PCB封装核对.md)\n- [第一代最终版锁扣插座板](hardware/gen1/pcb/candidates/c3-socket-20261105/README.md)\n\nJ9要求5V输入，主板不包含锂电池充电、升压或保护电路。第一代最终版采用后置开关和三针锁扣电源座，配套103450/PH2.0核心电池壳及独立充电板壳；首板先核对实际插头、开关和电池。\n\n[接线教程](https://github.com/SunRichardSKT/ai-doll-mcp/blob/main/docs/daily/SENSOR_CHANNELS.md) · [外壳选择](https://github.com/SunRichardSKT/ai-doll-mcp/blob/main/hardware/gen1/enclosure/README.md)\n'


def link_unbundled_docs(contents):
    """Keep bundled links offline; point omitted resources to the source repo."""
    for name, raw in list(contents.items()):
        if not name.endswith('.md'):
            continue
        def public_link(match):
            target = match.group(1)
            parsed = urlsplit(target)
            if parsed.scheme or target.startswith(('#', '//')):
                return match.group(0)
            path = posixpath.normpath(posixpath.join(posixpath.dirname(name), parsed.path))
            if path in contents or any(n.startswith(path.rstrip('/') + '/') for n in contents):
                return match.group(0)
            return '](' + 'https://github.com/SunRichardSKT/ai-doll-mcp/blob/main/' + path + ('#' + parsed.fragment if parsed.fragment else '') + ')'
        contents[name] = re.sub(r'\]\(([^)]+)\)', public_link, raw.decode('utf-8')).encode('utf-8')


def package(output, files, readme, version):
    files = sorted(set(files))
    for p in files:
        if not p.is_file():
            raise FileNotFoundError(p)
        relative = p.relative_to(ROOT)
        if any(part in {'build', '.tools', '_local', '.pio', '__pycache__'} for part in relative.parts):
            raise ValueError('Local/private path cannot enter a delivery package')
    contents = {p.relative_to(ROOT).as_posix(): p.read_bytes() for p in files}
    for name in ('LICENSE', 'LICENSING.md', 'hardware/LICENSE'):
        contents[name] = (ROOT / name).read_bytes()
    contents['README.md'] = readme.encode('utf-8')
    link_unbundled_docs(contents)
    manifest = {'version': version, 'files': {
        name: hashlib.sha256(raw).hexdigest() for name, raw in contents.items()}}
    output.parent.mkdir(parents=True, exist_ok=True)
    # Keep an unchanged verified package byte-identical, including its ZIP dates.
    # This avoids republishing the PCB merely because code was updated.
    if output.exists() and zipfile.is_zipfile(output):
        try:
            with zipfile.ZipFile(output) as archive:
                cached = json.loads(archive.read('MANIFEST.json'))
                expected = set(manifest['files']) | {'MANIFEST.json'}
                if (cached == manifest and set(archive.namelist()) == expected and
                        archive.testzip() is None and all(hashlib.sha256(archive.read(name)).hexdigest() == digest
                        for name, digest in manifest['files'].items())):
                    return {'file': output.name, 'files': len(manifest['files']), 'bytes': output.stat().st_size,
                            'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}
        except (OSError, ValueError, KeyError, zipfile.BadZipFile):
            pass
    with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
        for name, raw in sorted(contents.items()):
            archive.writestr(name, raw)
        archive.writestr('MANIFEST.json', json.dumps(manifest, ensure_ascii=False, indent=2))
    with zipfile.ZipFile(output) as archive:
        if archive.testzip() is not None:
            raise ValueError('Delivery ZIP integrity check failed')
        for name, digest in manifest['files'].items():
            if hashlib.sha256(archive.read(name)).hexdigest() != digest:
                raise ValueError('Delivery file checksum mismatch: ' + name)
    return {'file': output.name, 'files': len(manifest['files']), 'bytes': output.stat().st_size,
            'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}


def server_package(delivery, operit_package=None):
    """Small Linux payload: no Windows runtime, firmware images or PCB."""
    names = ['Install_Server.sh', 'LICENSE', 'requirements-server.txt', 'docs/integrations/REMOTE_SERVER_SETUP.md', 'CHANGELOG.md', 'docs/daily/NATURAL_COMPANION.md']
    names += ['LICENSING.md', 'hardware/LICENSE']
    names += ['deploy/direct-server/'+name for name in ('Dockerfile','Dockerfile.dockerignore','compose.yml','compose.backend.yml','Caddyfile','.env.example')]
    names += ['tools/'+name for name in (
        'direct_server.py','direct_mcp.py','browser_mcp.py','companion.py','interaction_bridge.py','input_observations.py',
        'history_management.py','private_storage.py','direct_server.html','direct_server.js','pairing_connection.js',
        'bridge_client.js','conversation_queue.js','channel_editor.js','history_manager.js',
        'console_embed.js','body_combinations_ui.js','companion.html','companion_experience.py','companion_experience.js')]
    names += list(SHARED_SOURCE) + ['tools/_source_path.py', 'docs/integrations/OPERIT_NO_PC.md', 'docs/integrations/OPERIT_SETUP.md', 'docs/integrations/OFFICIAL_CLIENTS.md']
    contents = {name:(ROOT/name).read_bytes() for name in names}
    contents['delivery/AI_Doll_Operit.toolpkg']=(operit_package or ROOT/'delivery/AI_Doll_Operit.toolpkg').read_bytes()
    if b'\r' in contents['Install_Server.sh']:
        raise ValueError('Linux installer must use LF line endings; save Install_Server.sh with LF before packaging')
    if f'\nAPP_VERSION={VERSION}\n'.encode() not in contents['Install_Server.sh']:
        raise ValueError('Linux installer version must match the server package')
    vendor = ROOT/'clients/operit/vendor'
    for asset in ('qrcodegen.js', 'qrcodegen.LICENSE', 'SOURCES.json'):
        contents['clients/operit/vendor/'+asset] = (vendor/asset).read_bytes()
    for name in ('docs/ai/AI_GUIDE.md', 'docs/ai/gen1.json', 'docs/developers/DIRECT_SERVER.md', 'docs/reports/VALIDATION.md', 'docs/reports/ONBOARDING_013.md'):
        contents[name] = (ROOT/name).read_bytes()
    contents['docs/README.md'] = ('# Linux服务包教程\n\n'
        '[远程部署](integrations/REMOTE_SERVER_SETUP.md) · [Operit免电脑使用](integrations/OPERIT_NO_PC.md) · '
        '[Operit设置](integrations/OPERIT_SETUP.md) · [自然陪伴](daily/NATURAL_COMPANION.md)\n\n'
        '[本版说明](../CHANGELOG.md) · [AI使用说明书](ai/AI_GUIDE.md) · [直传协议与延迟排查](developers/DIRECT_SERVER.md) · [检查记录](reports/VALIDATION.md)\n\n'
        '[完整教程目录](https://github.com/SunRichardSKT/ai-doll-mcp/blob/main/docs/README.md)\n').encode()
    contents['README.md'] = ('# AI Doll Linux 服务包\n\n'
        f'v{VERSION}；从解压目录运行安装入口，保留原部署数据。\n\n'
        '准备 Ubuntu / Debian 服务器，将域名解析到它，并放行 TCP 80 / 443。\n\n'
        '上传并解压此包，在解压目录运行：\n\n'
        '```bash\nsudo bash Install_Server.sh\n```\n\n'
        '按提示填写域名，也可粘贴 HTTPS 首页地址。安装入口自动准备 Docker、配置、持久卷与 HTTPS；'
        '完成后显示管理链接，打开即可连接，不需要娃娃账号或模型密钥。\n\n'
        '在管理页生成设备连接配置，用手机粘贴到娃娃“直连服务器”设置。收到实际上传后才显示在线。\n\n'
        '服务同时提供 Streamable HTTP MCP：在已配对设备下复制 MCP 地址，填入原聊天客户端或服务器后端。默认提供 19 个状态、历史与互动工具。\n\n'
        'SullyOS 请在设备卡片选择「SullyOS · 糯米机」，生成[专用 MCP 地址](docs/integrations/OFFICIAL_CLIENTS.md#sullyos)。\n\n'
        'Operit 手机可在管理页下载工具包、连接文件或临时二维码，直接使用服务器，无需电脑或实体二维码标签。见 [Operit 免电脑指南](docs/integrations/OPERIT_NO_PC.md)。\n\n'
        '完整步骤与故障处理见 [远程部署指南](docs/integrations/REMOTE_SERVER_SETUP.md)。'
        '无需上传 Windows Python；不包含个人配置或互动历史。\n').encode()
    link_unbundled_docs(contents)
    manifest = dict(version=f'ai-doll-server-{VERSION}',files={
        name:hashlib.sha256(raw).hexdigest() for name,raw in contents.items()})
    contents['MANIFEST.json'] = json.dumps(manifest,ensure_ascii=False,indent=2).encode()
    output = delivery/f'AI_Doll_Server_v{VERSION}.tar.gz'
    # Stable tar metadata and gzip timestamps produce reproducible downloads.
    with output.open('wb') as handle, gzip.GzipFile(fileobj=handle,mode='wb',filename='',mtime=0) as compressed:
        with tarfile.open(fileobj=compressed,mode='w') as archive:
            for name,raw in sorted(contents.items()):
                item=tarfile.TarInfo(name);item.size=len(raw);item.mtime=0
                item.mode=0o755 if name.endswith('.sh') else 0o644
                archive.addfile(item,io.BytesIO(raw))
    digest=hashlib.sha256(output.read_bytes()).hexdigest()
    checksum=output.with_name(output.name+'.sha256')
    checksum.write_text(digest+'  '+output.name+'\n',encoding='ascii',newline='\n')
    return dict(file=output.name,files=len(manifest['files']),bytes=output.stat().st_size,
                sha256=digest,checksum_file=checksum.name)


def code_files():
    """Collect the public Windows sources without writing release artifacts."""
    files = [ROOT/'Install_Server.sh', ROOT/'AI_Doll_Server.cmd', ROOT/'AI_Doll.cmd', ROOT/'Flash_ESP32.cmd', ROOT/'AGENTS.md', ROOT/'CHANGELOG.md', ROOT/'requirements-flash.txt', ROOT/'requirements-flash-runtime.txt', ROOT/'requirements-companion.txt', ROOT/'.gitignore', ROOT/'LICENSE', ROOT/'firmware/platformio.ini']
    files.append(ROOT/'requirements-firmware.txt')
    files += [ROOT/name for name in ('firmware/README.md','hardware/README.md','hardware/gen1/README.md','hardware/gen2/README.md')]
    files += [ROOT/'hardware/gen2/research'/name for name in ('问卷全文.md','尺寸示意图.png','尺寸示意图.svg')]
    from package_operit import FILES as OPERIT_FILES
    files += [ROOT/'clients/operit'/name for name in OPERIT_FILES]
    files += [ROOT/'delivery/AI_Doll_Operit.toolpkg']
    files += [ROOT/'tools'/name for name in TOOLS]
    files += [ROOT/name for name in SHARED_SOURCE]
    files += [ROOT/'requirements-server.txt', ROOT/'requirements-windows-runtime.lock']
    files += [p for p in (ROOT/'python').rglob('*') if p.is_file()
              and '__pycache__' not in p.parts and p.suffix != '.pyc'
              and not p.is_relative_to(ROOT/'python/Lib/site-packages/bin')]
    if not (ROOT/'python/python.exe').is_file():
        raise ValueError('Build the portable Python runtime before packaging')
    files += [ROOT/'deploy/direct-server'/name for name in ('Dockerfile','Dockerfile.dockerignore','compose.yml','compose.backend.yml','Caddyfile','.env.example')]
    files += [ROOT/'docs'/name for name in DOCS]
    files += sorted((ROOT/'docs/images').glob('*.png'))
    files += [ROOT/'templates'/name for name in ('chatgpt-mcp-config.json','README.md','host-event.example.json','openclaw-hook.example.json')]
    files += [p for directory in ('current-board','resistive-inputs','tear-pad') for p in (ROOT/'hardware/gen1/expansion'/directory).iterdir() if p.is_file()]
    files += [ROOT/'firmware/src'/name for name in SOURCE]
    files += [ROOT/'firmware/prebuilt'/name for name in PREBUILT]
    return files


def pcb_files():
    hardware = ROOT/'hardware/gen1/pcb'
    if not hardware.exists():
        return []
    files = [hardware/name for name in PCB_FILES]
    for directory in ('ordered-gerber-20260920','verification/catalog-20261003',
                      'verification/silkscreen-mirror-20261016','candidates/c3-socket-20261105',
                      'candidates/c3-socket-20261105/manufacturing'):
        files += [p for p in (hardware/directory).iterdir() if p.is_file()
                  and p.suffix.lower() in {'.pdf','.json','.png','.svg','.md','.csv','.txt','.epro2','.drl','.gko','.gbl','.gbp','.gbo','.gbs','.gdl','.gdd','.gtl','.gtp','.gto','.gts'}]
    return files


def main(include_factory=False, software_only=False):
    from check_firmware import check
    from package_operit import build as build_operit
    check()
    delivery = ROOT/'delivery'
    phone_package = build_operit()
    server_output = server_package(delivery)
    files = code_files()
    outputs = [package(delivery/f'AI_Doll_Code_v{VERSION}.zip', files, CODE_README, f'doll-bridge-{VERSION}')]
    firmware_readme = (f'# AI Doll 固件 · v{VERSION}\n\n'
                       '第一代 ESP32-C3 配套固件，支持压力、10 kΩ B3950 温度、湿润感应片和干接点。'
                       '在温度端口可添加自定义曲线，湿润片可单独触发。\n\n'
                       '[镜像与地址](firmware/prebuilt/README.md) · [OTA 升级](docs/daily/OTA_UPDATE.md) · '
                       f'[本版对应源码](https://github.com/SunRichardSKT/ai-doll-mcp/tree/v{VERSION})\n')
    firmware_files = [ROOT/'firmware/prebuilt'/name for name in PREBUILT] + [ROOT/'LICENSE', ROOT/'docs/daily/OTA_UPDATE.md']
    outputs.append(package(delivery/f'AI_Doll_Firmware_v{VERSION}.zip', firmware_files, firmware_readme, f'doll-lab-{VERSION}'))
    pcb = [] if software_only else pcb_files()
    if pcb:
        outputs.append(package(delivery/PCB_PACKAGE, pcb, PCB_README, f'ai-doll-pcb-{VERSION}'))
    outputs.append(server_output)
    outputs.append(dict(phone_package, bytes=(delivery/phone_package['file']).stat().st_size))
    enclosure_packages = () if software_only else (f'AI_Doll_Enclosures_v{VERSION}.zip', f'AI_Doll_Stacked_Enclosure_v{VERSION}.zip')
    for name in enclosure_packages:
        path = delivery/name
        with zipfile.ZipFile(path) as archive:
            manifest = json.loads(archive.read('MANIFEST.json'))
            assert archive.testzip() is None
            assert set(archive.namelist()) == set(manifest['files']) | {'MANIFEST.json'}
            for relative, digest in manifest['files'].items():
                assert hashlib.sha256(archive.read(relative)).hexdigest() == digest, relative
        outputs.append(dict(file=name, files=len(manifest['files']), bytes=path.stat().st_size,
                            sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
    guide_outputs = outputs[:]
    if include_factory:
        from audit_delivery import audit
        factory = delivery / f'AI_Doll_Factory_v{VERSION}.zip'
        verified = audit(factory)
        outputs.append(dict(file=factory.name, files=verified['files'], bytes=factory.stat().st_size,
                            sha256=verified['sha256']))
    (delivery/'DELIVERY_MANIFEST.json').write_text(json.dumps({'packages': outputs}, ensure_ascii=False, indent=2), encoding='utf-8',newline='\n')
    checksums = {item['file']: item['sha256'] for item in outputs}
    for name in ('DELIVERY_MANIFEST.json', server_output['checksum_file']):
        checksums[name] = hashlib.sha256((delivery/name).read_bytes()).hexdigest()
    checksums['Install_Server.sh'] = hashlib.sha256((ROOT/'Install_Server.sh').read_bytes()).hexdigest()
    (delivery/'SHA256SUMS.txt').write_text(''.join(digest+'  '+name+'\n' for name,digest in sorted(checksums.items())), encoding='ascii',newline='\n')
    readme = (f'# 下载与交付文件\n\n[软件 v{VERSION}](https://github.com/SunRichardSKT/ai-doll-mcp/releases/tag/v{VERSION})\n\n'
              '一代固件默认使用 10 kΩ B3950，支持自定义阻温曲线和独立湿润触发。'
              'Windows 和 Linux 包均提供 Claude Code 连接入口。'
              '[端口设置](../docs/daily/SENSOR_CHANNELS.md) · [更新说明](../CHANGELOG.md)\n\n')
    readme += '## 应该下载哪个\n\n| 包 | 适合谁 | 解压后做什么 |\n| --- | --- | --- |\n'
    purposes = {
        f'AI_Doll_Firmware_v{VERSION}.zip': ('已有软件／仅升级开发板', '按固件说明使用OTA应用镜像或配套烧录工具，不全片擦除'),
        f'AI_Doll_Code_v{VERSION}.zip': ('Windows 用户 / 软件开发者', '普通 Chat 双击 AI_Doll.cmd；自建应用本机接收双击 AI_Doll_Server.cmd'),
        f'AI_Doll_Server_v{VERSION}.tar.gz': ('远程 Linux 服务器', '运行 sudo bash Install_Server.sh，按提示填写域名'),
        PCB_PACKAGE: ('采购和手工焊接主板', '按实物版本选择工程、BOM与制造文件，下单前复核'),
        'AI_Doll_Operit.toolpkg': ('Operit 安卓用户', '在包管理中导入，选择电脑、服务器或仅手机连接，按标题绑定原聊天'),
        f'AI_Doll_Enclosures_v{VERSION}.zip': ('3D打印与机械修改', '最终插座板、已制带线板及独立充电模块的加固壳；按实物选STL或STEP'),
        f'AI_Doll_Stacked_Enclosure_v{VERSION}.zip': ('已制带线板上下堆叠壳', '长宽46.29×56.45mm，总高35.6mm；底壳、绝缘托板、上盖整套打印'),
    }
    for item in guide_outputs:
        who, action = purposes[item['file']]
        readme += f"| [{item['file']}](https://github.com/SunRichardSKT/ai-doll-mcp/releases/download/v{VERSION}/{item['file']}) · {item['bytes']/1048576:.2f} MiB | {who} | {action} |\n"
    readme += '\nOperit 无需为了取得手机工具包下载 Windows 包。服务器管理页可导出连接文件、连接码与临时二维码；仅手机模式默认从设备热点读取，不要求实体标签。原电脑入口继续兼容，完整包内含相同工具包。[统一安装](../docs/integrations/OPERIT_SETUP.md) · [免电脑指南](../docs/integrations/OPERIT_NO_PC.md)。\n'
    readme += '\nWindows 完整包内置 Python。Linux 服务包由容器准备运行环境。第一代主板资料见[硬件目录](../hardware/gen1/pcb/README.md)，最终版见[锁扣插座板](../hardware/gen1/pcb/candidates/c3-socket-20261105/README.md)。\n\n'
    readme += '[Windows 首次安装](../docs/start/AI_INSTALL.md) · [远程部署](../docs/integrations/REMOTE_SERVER_SETUP.md) · [给 AI 的执行指南](../docs/ai/AI_GUIDE.md) · [全部文档](../docs/README.md)\n\n'
    readme += '## 许可\n\n软件 AGPL-3.0-only，硬件 CERN-OHL-S-2.0，第三方资源保留各自声明。具体适用范围见 [项目许可](../LICENSING.md)。\n\n'
    readme += f'## 如何校验发布包\n\n使用本版 Release 附带的固定清单，不混用旧版或 main 的滚动清单。\n\n[DELIVERY_MANIFEST.json](DELIVERY_MANIFEST.json) 与 [SHA256SUMS.txt](SHA256SUMS.txt) 记录哈希；ZIP / TAR 内的 MANIFEST.json 记录逐文件校验，ToolPkg 使用 CHECKSUMS.json。Linux 包另有同目录 `.sha256`。\n\n'
    readme += 'Linux安装入口位于本版 TAR 内，解压后运行 `Install_Server.sh`；使用同版安装器，保留原目录、项目名与数据卷。大型文件仅放在Releases，源码目录保留下载链接与校验元数据。\n\n'
    readme += '\n## 交付范围\n\n公共包只包含代码、文档、固件、PCB 和公共模板，不包含个人配对、Wi-Fi、令牌或互动数据库。更新保留自己的 build 数据，远程部署保留数据卷。\n\n'
    readme += '新板烧录：双击 Flash_ESP32.cmd，可选随包固件、本地项目固件 ZIP 或查询 GitHub 最新正式版，校验后点击一键烧录。日常管理：双击 AI_Doll.cmd。手机连接娃娃热点后，配网页为 http://192.168.4.1/setup，未开启常开时首次热点最长10分钟，新配网成功后最多保留90秒，也可提前退出；关闭常开且已配网时正常重启不开热点，运行中长按BOOT约3秒重新开启。\n\n'
    readme += '每次 USB 烧录产生新内部配对编号；可选择自定义显示名和热点名并保留独立日志；标准烧录保留设置，恢复出厂才清空设备。安装后按实际通道检查采样与聊天接入，检查记录见[验证汇总](../docs/reports/VALIDATION.md)。\n'
    (delivery/'README.md').write_text(readme, encoding='utf-8',newline='\n')
    for item in outputs:
        print(item['file'], item['files'], 'files, verified')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--include-factory', action='store_true', help='Add the audited factory archive to the release manifest')
    parser.add_argument('--software-only', action='store_true', help='Package the software, firmware and Operit without regenerating hardware archives')
    args = parser.parse_args()
    main(args.include_factory, args.software_only)
