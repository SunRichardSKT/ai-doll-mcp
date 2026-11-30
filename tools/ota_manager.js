/* Device settings: check the public release and install explicitly selected local files. */
(() => {
  const releaseAPI = 'https://api.github.com/repos/SunRichardSKT/ai-doll-mcp/releases/latest';
  const releasesURL = 'https://github.com/SunRichardSKT/ai-doll-mcp/releases';
  const checkButton = document.getElementById('checkFirmwareVersion');
  const versionLabel = document.getElementById('firmwareVersion');
  const versionResult = document.getElementById('firmwareVersionResult');
  const releaseLink = document.getElementById('firmwareRelease');
  const updateNotice = document.getElementById('firmwareUpdateNotice');
  let firmware = '';
  let canCheck = false;
  let checking = false;
  let autoChecked = false;
  let latest = null;

  function showRelease() {
    const {tag, parts, assetName} = latest;
    releaseLink.href = `${releasesURL}/tag/${tag}`;
    releaseLink.textContent = '查看 GitHub 发布页';
    const installed = /^doll-lab-(\d+)\.(\d+)\.(\d+)$/.exec(firmware);
    if (!installed || !assetName) {
      versionResult.textContent = assetName ? `GitHub 最新发布 ${tag}，请手动核对当前版本。` :
        `GitHub 最新发布 ${tag} 暂无一代固件附件。`;
      releaseLink.hidden = false;
      updateNotice.hidden = true;
      return;
    }
    const [major, minor, patch] = installed.slice(1).map(Number);
    const order = parts[0] - major || parts[1] - minor || parts[2] - patch;
    updateNotice.hidden = releaseLink.hidden = order <= 0;
    if (order > 0) {
      releaseLink.href = `${releasesURL}/download/${tag}/${assetName}`;
      releaseLink.textContent = '下载新版固件包';
      updateNotice.textContent = `发现新版固件 ${tag} · 查看更新`;
      versionResult.textContent = `发现新版 ${tag}。下载并解压固件包，再选择下方两份文件。`;
    } else {
      versionResult.textContent = order === 0 ? `当前已是最新版本 ${tag}。` :
        `当前版本高于 GitHub 最新发布 ${tag}。`;
    }
  }

  async function checkRelease() {
    if (!canCheck || checking) return;
    checking = checkButton.disabled = true;
    latest = null;
    releaseLink.hidden = updateNotice.hidden = true;
    versionResult.textContent = '正在检查 GitHub 最新版本…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(releaseAPI, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal
      });
      if (!response.ok) throw Error(`GitHub HTTP ${response.status}`);
      const release = await response.json();
      const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(release?.tag_name);
      if (!match || release.draft || release.prerelease || !Array.isArray(release.assets)) {
        throw Error('Unknown release format');
      }
      const tag = match[0];
      const assetName = `AI_Doll_Firmware_${tag}.zip`;
      latest = {
        tag, parts: match.slice(1).map(Number),
        assetName: release.assets.some(asset => asset?.name === assetName && asset.state === 'uploaded') ? assetName : ''
      };
      showRelease();
    } catch (_) {
      versionResult.textContent = '暂时无法查询 GitHub。请稍后重试，也可以继续使用本地固件升级。';
      releaseLink.href = `${releasesURL}/latest`;
      releaseLink.textContent = '查看 GitHub 发布页';
      releaseLink.hidden = false;
    } finally {
      clearTimeout(timeout);
      checking = false;
      checkButton.disabled = !canCheck;
    }
  }

  function observeDeviceStatus(state) {
    if (state?.firmware && state.firmware !== firmware) {
      firmware = state.firmware;
      versionLabel.textContent = firmware;
      if (latest) showRelease();
    }
    canCheck = Boolean(state?.firmware && state.ota?.supported && state.wifi_connected &&
      state.network_mode === 'NORMAL' && location.hostname !== state.ap_ip);
    checkButton.disabled = !canCheck || checking;
    if (canCheck && !autoChecked) {
      autoChecked = true;
      void checkRelease();
    }
  }

  checkButton.onclick = checkRelease;
  window.addEventListener('aidoll:device-status', event => observeDeviceStatus(event.detail));

  let busy = false;
  const button = document.getElementById('upgradeFirmware');
  const hint = document.getElementById('otaResult');
  const bar = document.getElementById('otaProgress');
  button.onclick = async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    let ticket = '';
    let committed = false;
    try {
      const file = document.getElementById('otaFile').files[0];
      const manifestFile = document.getElementById('otaManifest').files[0];
      if (!file || !manifestFile) throw Error('请同时选择 firmware.bin 和 FLASH_MANIFEST.json。');
      if (file.size < 288 || file.size > 1310720 || manifestFile.size > 8192) throw Error('文件大小不适合本设备。');
      const manifest = JSON.parse(await manifestFile.text());
      const matches = (manifest.images || []).filter(item => item.file === 'firmware.bin');
      if (manifest.chip !== 'esp32c3' || manifest.target !== 'ai-doll-supermini-v1' || matches.length !== 1 ||
          matches[0].bytes !== file.size || !/^[a-f0-9]{64}$/.test(matches[0].sha256) ||
          !/^doll-lab-/.test(manifest.firmware || '')) throw Error('固件清单不匹配。');
      const data = new Uint8Array(await file.arrayBuffer());
      if (data[0] !== 0xe9 || data[12] !== 5 || data[13] !== 0 ||
          data[32] !== 0x32 || data[33] !== 0x54 || data[34] !== 0xcd || data[35] !== 0xab) throw Error('请选择 ESP32-C3 应用固件，不要选择合并烧录文件。');
      if (!window.confirm('安装 ' + manifest.firmware + '？升级期间暂停触摸采样并关闭震动输出，保留网络、通道和日志。请保持供电。')) {
        hint.textContent = '已取消，未写入设备。';
        return;
      }
      const before = await api('/api/status');
      bar.hidden = false;
      bar.value = 0;
      hint.textContent = '正在上传并校验…';
      const start = await api('/api/ota', {action: 'start', confirmed: true, target: manifest.target,
        chip: manifest.chip, bytes: file.size, sha256: matches[0].sha256});
      ticket = start.ticket;
      for (let offset = 0; offset < data.length; offset += 3072) {
        const chunk = data.subarray(offset, offset + 3072);
        const reply = await api('/api/ota', {action: 'chunk', ticket, offset,
          data: btoa(String.fromCharCode(...chunk))});
        if (reply.received_bytes !== offset + chunk.length) throw Error('上传进度不一致。');
        bar.value = Math.round(reply.received_bytes * 100 / data.length);
      }
      await api('/api/ota', {action: 'finish', ticket});
      committed = true;
      hint.textContent = '校验通过，设备重启中；等待新固件启动确认…';
      const deadline = Date.now() + 90000;
      while (Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 1500));
        let state;
        try { state = await api('/api/status'); } catch (_) { continue; }
        if (state.boot_id !== before.boot_id && !state.ota.pending_verification) {
          if (state.firmware !== manifest.firmware) throw Error('设备启动了其他版本，可能已回滚。请检查状态。');
          observeDeviceStatus(state);
          hint.textContent = '升级完成：' + state.firmware + '，配置已保留。';
          return;
        }
      }
      throw Error('上传完成，但尚未确认新固件启动。请检查设备地址和状态，勿立即重复升级。');
    } catch (error) {
      if (ticket && !committed) {
        try { await api('/api/ota', {action: 'abort', ticket}); } catch (_) { /* Commit reply may have been lost. */ }
      }
      hint.textContent = error.message + ' 如上传中断，30 秒后自动取消；若提交响应丢失，请先刷新检查版本。';
    } finally {
      busy = false;
      button.disabled = false;
    }
  };
})();
