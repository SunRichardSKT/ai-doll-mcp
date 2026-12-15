"""Loopback-only MCP for SullyOS running in this computer's browser."""
import asyncio
import json
from pathlib import Path
import socket
import sys
import time

from browser_mcp import site_origin
from owned_processes import alive, launch, terminate
from private_storage import write_json
from service_lifecycle import ServiceLease

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'build/device-lab/sully'
PORT = 8776


def settings():
    path = WORK / 'settings-private.json'
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}


def status():
    try:
        cfg = settings()
    except (OSError, ValueError):
        return dict(running=False, error='无法读取 SullyOS 配置，请检查文件权限或恢复备份。')
    return dict(origin=cfg.get('origin', ''), running=alive(cfg.get('process')))


def connection():
    cfg = settings()
    if not alive(cfg.get('process')):
        raise ValueError('请先启动 SullyOS 连接。')
    key = json.loads((WORK / 'address-private.json').read_text(encoding='utf-8'))['key']
    return dict(url=f'http://localhost:{PORT}/{key}/mcp')


def halt(cfg):
    process = cfg.get('process')
    if alive(process):
        terminate(process)
        if alive(process):
            raise ValueError('SullyOS 服务仍在运行，请稍后重试。')


def stop(disable=True):
    with ServiceLease(WORK / 'control.lock'):
        cfg = settings()
        halt(cfg)
        cfg.pop('process', None)
        if disable:
            cfg['enabled'] = False
        write_json(WORK / 'settings-private.json', cfg)
    return dict(running=False, message='SullyOS 本机连接已停止。')


def start(site=None):
    from operit_service import protocol_check
    from remote_mcp import CapabilityStore
    with ServiceLease(WORK / 'control.lock'):
        cfg = settings()
        origin = site_origin(cfg.get('origin') if site is None else site)
        store = CapabilityStore(WORK)
        changed = cfg.get('origin') != origin
        if changed:
            halt(cfg)
        process = cfg.get('process')
        launched = not alive(process)
        if launched:
            with socket.socket() as probe:
                try:
                    probe.bind(('127.0.0.1', PORT))
                except OSError:
                    raise ValueError('本机端口 8776 已被占用，请检查正在运行的服务。') from None
            if cfg and (changed or not cfg.get('enabled')):
                store.reset()
            child, process = launch([sys.executable, '-X', 'utf8', str(Path(__file__).resolve()),
                                     str(WORK), str(PORT), origin], ROOT)
        try:
            url = store.local_url('127.0.0.1', PORT)
            deadline = time.monotonic() + 20
            while alive(process) and time.monotonic() < deadline:
                try:
                    check = asyncio.run(asyncio.wait_for(protocol_check(url), timeout=3))
                except Exception:
                    time.sleep(.2)
                    continue
                if launched:
                    write_json(WORK / 'settings-private.json', dict(origin=origin, enabled=True, process=process))
                return dict(origin=origin, running=True, message='本机 MCP 已就绪，请在 SullyOS 测试连接。', **check)
            raise ValueError('SullyOS 本机 MCP 握手失败，请检查 8776 端口和采集服务。')
        except Exception:
            if launched:
                terminate(process)
                child.wait(timeout=5)
            raise


if __name__ == '__main__':
    import uvicorn
    from remote_mcp import create_private_remote
    folder, port, origin = Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    with ServiceLease(folder / 'service.lock'):
        _, app, _ = create_private_remote(folder, port=port, browser_origin=origin)
        uvicorn.run(app, host='127.0.0.1', port=port, access_log=False, log_level='critical')
