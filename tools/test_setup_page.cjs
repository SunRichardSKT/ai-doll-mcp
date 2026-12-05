// Render the source or firmware gzip against local API fixtures.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {source} = require('./firmware_test_assets.cjs');
const output = path.resolve(__dirname, '../build/gen1-wifi-redesign');
const hotspot = 'http://192.168.4.1', lan = 'http://192.168.1.50';
const token = 'test_setup_pairing_credential', device = 'demo-doll', hostname = 'ai-doll-001122334455.local';
const wifi = 'Home-2.4G';

async function mount(page, {deviceId = device, online = false} = {}) {
  const errors = [], calls = [];
  const state = {online, unreachable: false, apOpen: true, closeError: false, keepOpen: false, temporaryRemaining: 90};
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/http:\/\/(?:192\.168\.4\.1|192\.168\.1\.50)\//, async route => {
    const req = route.request(), p = new URL(req.url()).pathname;
    if (p === '/setup') return route.fulfill({contentType: 'text/html', body: source('setup_page')});
    if (p === '/settings') return route.fulfill({contentType: 'text/html', body: '<title>Device settings fixture</title>'});
    if (p === '/wifi-feedback.js') return route.fulfill({contentType: 'application/javascript', body: source('wifi_feedback')});
    calls.push({p, auth: req.headers()['x-setup-token'], host: new URL(req.url()).origin});
    if (state.unreachable) return route.abort('failed');
    if (p === '/api/identity') return route.fulfill({json: {device_id: deviceId}});
    if (p === '/api/setup') return route.fulfill({json: {token, enabled: true}});
    assert.equal(req.headers()['x-setup-token'], token);
    if (p === '/api/status') return route.fulfill({json: {
      device_id: deviceId, device_name: '演示娃娃', hostname,
      wifi_connected: state.online, ip: state.online ? '192.168.1.50' : '0.0.0.0', ssid: wifi, config_ap_open: state.apOpen,
      setup_hotspot_always_on: state.keepOpen, setup_remaining_sec: state.temporaryRemaining
    }});
    if (p === '/api/scan') return route.fulfill({json: {scanning: false, networks: [
      {ssid: wifi, secure: true}, {ssid: '<img src=x onerror=alert(1)>', secure: false}
    ]}});
    if (p === '/api/wifi') {
      assert.deepEqual(req.postDataJSON(), {ssid: wifi, password: 'password123'});
      return route.fulfill({json: {ok: true}});
    }
    if (p === '/api/hotspot') {
      assert.equal(new URL(req.url()).origin, hotspot);
      const data = req.postDataJSON();
      calls.at(-1).body = data;
      if (data.action === 'always_on') {
        assert.equal(typeof data.enabled, 'boolean');
        state.keepOpen = data.enabled;
        const response = {ok: true, setup_hotspot_always_on: state.keepOpen, config_ap_open: state.apOpen,
          setup_remaining_sec: state.temporaryRemaining};
        if (!state.keepOpen && !state.temporaryRemaining) state.apOpen = false;
        return route.fulfill({json: response});
      }
      assert.deepEqual(data, {action: 'close', after_wifi: true});
      if (!state.online || state.closeError || state.keepOpen) return route.fulfill({status: 409, json: {error: '热点仍开启'}});
      state.apOpen = false;
      return route.fulfill({json: {ok: true}});
    }
    throw Error('Unexpected API ' + p);
  });
  return {state, calls, errors};
}

async function step(page, stage, pane) {
  assert.equal(await page.locator('[aria-current=step]').textContent(), stage);
  assert.equal(await page.locator('main section:visible').count(), 1);
  assert.equal(await page.locator('#' + pane).isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
}

async function shot(page, name) {
  await page.evaluate(() => document.activeElement.blur());
  await page.screenshot({path: path.join(output, name + '.png'), fullPage: true, animations: 'disabled'});
}

(async () => {
  const executablePath = [chromium.executablePath(), 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser = await chromium.launch({headless: true, executablePath});
  fs.mkdirSync(output, {recursive: true});
  try {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2,
        locale: 'zh-CN', colorScheme, reducedMotion: 'reduce', isMobile: true, hasTouch: true});
      const {state, calls, errors} = await mount(page);
      await page.goto(hotspot + '/setup');
      await page.waitForFunction(() => document.querySelector('#networks').options.length === 3);
      await step(page, '1. 选网络', 'choose');
      assert.equal(await page.locator('#passwordField').isVisible(), false);
      assert.equal(await page.locator('#join').isDisabled(), true);
      assert.equal(await page.locator('img').count(), 0);
      await shot(page, '01-选网络-' + colorScheme);
      await page.selectOption('#networks', wifi);
      await shot(page, '02-填写密码-' + colorScheme);
      await page.click('#join');
      assert.match(await page.textContent('#formError'), /请输入此网络/);
      await page.fill('#password', 'short');
      await page.click('#join');
      assert.match(await page.textContent('#formError'), /至少8/);
      assert.equal(calls.filter(call => call.p === '/api/wifi').length, 0);
      await page.fill('#password', 'password123');
      await page.click('#join');
      await page.waitForFunction(() => document.querySelector('#joinResult').textContent.includes('正在尝试'));
      await step(page, '2. 连接', 'connecting');
      assert.equal(await page.locator('#checkWifi').isVisible(), false);
      await shot(page, '03-正在连接-' + colorScheme);
      state.online = true;
      await page.evaluate(() => refresh());
      await page.locator('#finishWifi').waitFor();
      await step(page, '3. 完成', 'complete');
      assert.match(await page.textContent('#nextHint'), /回到已保存的 Wi-Fi/);
      assert.equal(await page.locator('#openDevice').isVisible(), false);
      assert.equal(calls.filter(call => call.p === '/api/hotspot').length, 0);
      assert.equal(await page.locator('#changeWifi').isVisible(), false);
      assert.equal(await page.inputValue('#password'), '');
      const url = new URL(await page.getAttribute('#openDevice', 'href'));
      assert.equal(url.origin, lan);
      assert.equal(url.pathname, '/setup');
      assert.equal(url.searchParams.get('next'), 'settings');
      assert.equal(new URLSearchParams(url.hash.slice(1)).get('device_id'), device);
      await shot(page, '04-联网成功-' + colorScheme);
      state.unreachable = true;
      await page.evaluate(() => refresh());
      await step(page, '3. 完成', 'complete');
      assert.equal(await page.locator('#finishWifi').isVisible(), false);
      assert.equal(await page.locator('#openDevice').isVisible(), true);
      assert.equal(await page.getAttribute('#openDevice', 'href'), url.href);
      assert.equal(await page.locator('#changeWifi').isVisible(), false);
      state.unreachable = false;
      await page.evaluate(() => refresh());
      state.closeError = true;
      await page.click('#finishWifi');
      await page.locator('#exitError').filter({hasText: '暂未确认热点关闭'}).waitFor();
      assert.equal(state.apOpen, true);
      state.closeError = false;
      await page.click('#finishWifi');
      await page.locator('#openDevice').waitFor();
      assert.equal(state.apOpen, false);
      assert.equal(await page.locator('#finishWifi').isVisible(), false);
      assert.match(await page.textContent('#nextHint'), /若未切回/);
      assert.equal(calls.filter(call => call.p === '/api/hotspot').length, 2);
      await shot(page, '07-退出热点后-' + colorScheme);
      await page.locator('#entryOptions > summary').click();
      assert.match(await page.getAttribute('#openFixed', 'href'), new RegExp(hostname));
      assert.equal(await page.inputValue('#entry'), await page.getAttribute('#openFixed', 'href'));
      await page.click('#copyEntry');
      assert.match(await page.textContent('#copyNote'), /已复制|长按复制/);
      await page.click('#openDevice');
      await page.waitForURL(lan + '/settings#setup_token=' + token);
      const lanCalls = calls.filter(call => call.host === lan);
      assert.equal(lanCalls[0].p, '/api/identity');
      assert.equal(lanCalls[0].auth || '', '');
      assert.equal(lanCalls[1].p, '/api/setup');
      assert.equal(lanCalls[1].auth, token);
      await page.goto(lan + '/setup');
      await page.locator('#openDevice').waitFor();
      assert.equal(await page.getAttribute('#openDevice', 'href'), '/settings#setup_token=' + token);
      assert.equal(await page.locator('#finishWifi').isVisible(), false);
      assert.equal(await page.locator('#changeWifi').isVisible(), true);
      assert.doesNotMatch(await page.textContent('#nextHint'), /切回/);
      assert.equal(calls.filter(call => call.p === '/api/wifi').length, 1);
      assert.deepEqual(errors, []);
      await page.close();
    }

    const operit = await browser.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, locale: 'zh-CN'});
    const {state, calls, errors} = await mount(operit);
    await operit.goto(hotspot + '/setup?client=operit');
    await operit.waitForFunction(() => !document.querySelector('#networks').disabled);
    assert.equal(await operit.locator('#advanced').isVisible(), false);
    state.online = true;
    await operit.evaluate(() => refresh());
    await operit.locator('#complete').waitFor();
    await step(operit, '3. 完成', 'complete');
    assert.match(await operit.textContent('#nextHint'), /返回向导并检查联网/);
    for (const id of ['finishWifi', 'openDevice', 'entryOptions', 'changeWifi']) assert.equal(await operit.locator('#' + id).isVisible(), false);
    assert.equal(calls.filter(call => call.p === '/api/wifi').length, 0);
    assert.equal(calls.filter(call => call.p === '/api/hotspot').length, 0);
    await shot(operit, '05-Operit联网成功');
    await operit.setViewportSize({width: 320, height: 600});
    await step(operit, '3. 完成', 'complete');
    assert.deepEqual(errors, []);
    await operit.close();

    const mismatch = await browser.newPage();
    const wrong = await mount(mismatch, {deviceId: 'another-device', online: true});
    await mismatch.goto(lan + '/setup?next=settings#setup_token=' + token + '&device_id=' + device);
    await mismatch.locator('#problem').waitFor();
    assert.match(await mismatch.textContent('#loadError'), /对应另一台设备/);
    await mismatch.click('#reload');
    await mismatch.locator('#problem').waitFor();
    assert.deepEqual(wrong.calls.map(call => [call.p, call.auth || '']), [['/api/identity', ''], ['/api/identity', '']]);
    assert.deepEqual(wrong.errors, []);
    await mismatch.close();

    const persistent = await browser.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2,
      locale: 'zh-CN', reducedMotion: 'reduce', isMobile: true, hasTouch: true});
    const keep = await mount(persistent);
    await persistent.goto(hotspot + '/setup');
    const keepToggle = persistent.getByRole('switch', {name: '热点常开'});
    await keepToggle.waitFor();
    assert.equal(await keepToggle.isChecked(), false);
    await keepToggle.check();
    await persistent.waitForFunction(() => !document.querySelector('#keepHotspot').disabled);
    assert.equal(keep.state.keepOpen, true);
    await persistent.reload();
    await keepToggle.waitFor();
    assert.equal(await keepToggle.isChecked(), true);
    await shot(persistent, '08-首页热点常开');
    keep.state.online = true;
    await persistent.evaluate(() => refresh());
    await persistent.locator('#openDevice').waitFor();
    assert.equal(await persistent.locator('#finishWifi').isVisible(), false);
    assert.equal(await persistent.getAttribute('#openDevice', 'href'), '/settings#setup_token=' + token);
    assert.match(await persistent.textContent('#nextHint'), /热点会继续开启/);
    await shot(persistent, '09-常开联网成功');
    await keepToggle.uncheck();
    await persistent.locator('#finishWifi').waitFor();
    assert.deepEqual(keep.calls.filter(call => call.p === '/api/hotspot').map(call => call.body),
      [{action: 'always_on', enabled: true}, {action: 'always_on', enabled: false}]);
    assert.deepEqual(keep.errors, []);
    await persistent.close();
  } finally {
    await browser.close();
  }
  console.log('PASS setup: forward flow, hotspot exit and persistence, identity check, reload, Operit and light/dark.');
})().catch(error => {console.error(error); process.exitCode = 1;});

