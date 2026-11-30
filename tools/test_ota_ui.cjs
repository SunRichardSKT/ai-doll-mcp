/* Isolated browser test: no owner device, history or firmware writes. */
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const {chromium} = require('playwright');
const {source:assetSource}=require('./firmware_test_assets.cjs');
(async () => {
  const root = path.resolve(__dirname, '..');
  const executable = [chromium.executablePath(), 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser = await chromium.launch({headless: true, executablePath: executable});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const token = 'ota-fixture-token';
    const lan = 'http://192.168.1.23';
    const releaseAPI = 'https://api.github.com/repos/SunRichardSKT/ai-doll-mcp/releases/latest';
    const releasesURL = 'https://github.com/SunRichardSKT/ai-doll-mcp/releases';
    const firmwareBefore = 'doll-lab-0.1.9', firmwareAfter = 'doll-lab-0.1.10';
    const releaseRequests = [], actions = [];
    let releaseTag = 'v0.1.10', assetAvailable = true, githubOffline = false, finished = false;
    await page.route(releaseAPI, async route => {
      const request = route.request();
      releaseRequests.push({method: request.method(), headers: await request.allHeaders()});
      if (githubOffline) return route.abort();
      const assets = assetAvailable ? [{name: `AI_Doll_Firmware_${releaseTag}.zip`, state: 'uploaded'}] : [];
      return route.fulfill({
        headers: {'access-control-allow-origin': '*'},
        json: {tag_name: releaseTag, draft: false, prerelease: false, assets}
      });
    });
    const assets = Object.fromEntries(['channel_editor', 'pairing', 'wifi_feedback', 'ota_manager']
      .map(name => ['/' + name.replaceAll('_', '-') + '.js', assetSource(name)]));
    const html = assetSource('device_page');
    await page.route(/^http:\/\/192\.168\.(?:1\.23|4\.1)\//, async route => {
      const request = route.request();
      const pathname = new URL(request.url()).pathname;
      if (pathname === '/settings') return route.fulfill({contentType: 'text/html', body: html});
      if (assets[pathname]) return route.fulfill({contentType: 'application/javascript', body: assets[pathname]});
      if (request.headers()['x-setup-token'] !== token) return route.fulfill({status: 401, json: {error: '需要配对'}});
      if (pathname === '/api/setup') return route.fulfill({json: {token, enabled: true}});
      if (pathname === '/api/status') return route.fulfill({json: {
        boot_id: finished ? 'new-boot' : 'old-boot', firmware: finished ? firmwareAfter : firmwareBefore,
        network_mode: 'NORMAL', wifi_connected: true, ip: '192.168.1.23', ap_ip: '192.168.4.1',
        event_storage: {available: true, pending_records: 0, max_records: 256}, ota: {
          supported: true, pending_verification: false
        }
      }});
      if (pathname === '/api/uplink') return route.fulfill({json: {enabled: false}});
      if (pathname === '/api/tool') return route.fulfill({json: {result: {content: [{text: '{"channels":[],"values":[]}'}]}}});
      if (pathname === '/api/ota') {
        const body = request.postDataJSON();
        actions.push(body.action);
        if (body.action === 'start') return route.fulfill({json: {ticket: 'fixture-ticket', chunk_bytes: 3072}});
        if (body.action === 'chunk') return route.fulfill({json: {received_bytes: body.offset + atob(body.data).length}});
        if (body.action === 'finish') {
          finished = true;
          return route.fulfill({json: {ok: true}});
        }
      }
      return route.fulfill({status: 404, json: {error: 'Unexpected fixture request'}});
    });
    const checkButton = page.locator('#checkFirmwareVersion');
    const notice = page.locator('#firmwareUpdateNotice');
    const releaseLink = page.locator('#firmwareRelease');
    const waitVersionResult = message => page.locator('#firmwareVersionResult').filter({hasText: message}).waitFor();

    await page.goto(`${lan}/settings#setup_token=${token}`);
    await waitVersionResult('发现新版 v0.1.10');
    assert.equal(await page.textContent('#firmwareVersion'), firmwareBefore);
    assert.equal(releaseRequests.length, 1);
    assert.equal(releaseRequests[0].method, 'GET');
    for (const header of ['referer', 'authorization', 'cookie', 'x-setup-token']) {
      assert.equal(releaseRequests[0].headers[header], undefined, header + ' must stay local');
    }
    assert.match(await notice.textContent(), /新版固件 v0\.1\.10/);
    await notice.click();
    assert.equal(new URL(page.url()).hash, '#firmwareUpdate');
    assert.equal(await releaseLink.getAttribute('href'), releasesURL + '/download/v0.1.10/AI_Doll_Firmware_v0.1.10.zip');
    await page.waitForResponse(lan + '/api/status');
    assert.equal(releaseRequests.length, 1, 'local status polling must not query GitHub again');
    assert.deepEqual(actions, []);

    releaseTag = 'v0.1.9';
    await checkButton.click();
    await waitVersionResult('当前已是最新版本');
    assert.equal(await notice.isHidden(), true);
    assert.equal(await releaseLink.isHidden(), true);
    releaseTag = 'v0.1.8';
    await checkButton.click();
    await waitVersionResult('当前版本高于');
    assert.equal(await notice.isHidden(), true);

    releaseTag = 'v0.1.10';
    assetAvailable = false;
    await checkButton.click();
    await waitVersionResult('暂无一代固件附件');
    assert.equal(await notice.isHidden(), true);
    assetAvailable = true;
    githubOffline = true;
    await checkButton.click();
    await waitVersionResult('暂时无法查询 GitHub');
    assert.equal(await page.locator('#upgradeFirmware').isEnabled(), true);
    githubOffline = false;
    await checkButton.click();
    await waitVersionResult('发现新版 v0.1.10');

    await page.click('#upgradeFirmware');
    assert.match(await page.textContent('#otaResult'), /同时选择/);
    assert.deepEqual(actions, []);
    const image = Buffer.alloc(4096); image[0] = 0xe9; image[12] = 5;
    Buffer.from('3254cdab', 'hex').copy(image, 32);
    const manifest = {target: 'ai-doll-supermini-v1', chip: 'esp32c3', firmware: firmwareAfter,
      images: [{file: 'firmware.bin', bytes: image.length, sha256: 'a'.repeat(64)}]};
    await page.setInputFiles('#otaFile', {name: 'firmware.bin', mimeType: 'application/octet-stream', buffer: image});
    await page.setInputFiles('#otaManifest', {name: 'FLASH_MANIFEST.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(manifest))});
    page.once('dialog', dialog => dialog.dismiss());
    await page.click('#upgradeFirmware');
    await page.waitForFunction(() => document.querySelector('#otaResult').textContent.includes('已取消'));
    assert.deepEqual(actions, []);
    page.once('dialog', dialog => dialog.accept());
    await page.click('#upgradeFirmware');
    await page.waitForFunction(() => document.querySelector('#otaResult').textContent.includes('升级完成'));
    assert.deepEqual(actions, ['start', 'chunk', 'chunk', 'finish']);
    assert.equal(await page.locator('#otaProgress').evaluate(el => el.value), 100);
    assert.equal(await page.textContent('#firmwareVersion'), firmwareAfter);
    await waitVersionResult('当前已是最新版本');
    assert.equal(await notice.isHidden(), true);
    await page.locator('#upgradeFirmware').scrollIntoViewIfNeeded();
    await page.screenshot({path: path.join(root, 'build/device-lab/ota-fixture-mobile.png')});
    const checksBeforeHotspot = releaseRequests.length;
    await page.goto(`http://192.168.4.1/settings#setup_token=${token}`);
    await page.locator('#firmwareVersion').filter({hasText: firmwareAfter}).waitFor();
    assert.equal(await checkButton.isDisabled(), true);
    assert.equal(releaseRequests.length, checksBeforeHotspot);
    assert.deepEqual(errors, []);
    console.log('PASS: automatic LAN release check, manual retry, version comparison, hotspot guard and confirmed OTA');
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
