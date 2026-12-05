// Exercise delayed and failing local Wi-Fi APIs, including recovery without resubmitting.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {source} = require('./firmware_test_assets.cjs');
const output = path.resolve(__dirname, '../build/gen1-wifi-redesign');

async function text(page, id, part) {
  await page.locator('#' + id).filter({hasText: part}).waitFor();
}

(async () => {
  const executablePath = [chromium.executablePath(), 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser = await chromium.launch({headless: true, executablePath});
  fs.mkdirSync(output, {recursive: true});
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 640}, deviceScaleFactor: 2,
      isMobile: true, hasTouch: true, locale: 'zh-CN', reducedMotion: 'reduce'});
    const errors = [], posts = [];
    let scanMode = 'pending', saveMode = 'ok', online = false, associated = false, ssid = 'home', offline = false;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('http://192.168.4.1/**', async route => {
      const request = route.request(), p = new URL(request.url()).pathname;
      if (p === '/setup') return route.fulfill({contentType: 'text/html', body: source('setup_page')});
      if (p === '/wifi-feedback.js') return route.fulfill({contentType: 'application/javascript', body: source('wifi_feedback')});
      if (offline) return route.abort('failed');
      if (p === '/api/identity') return route.fulfill({json: {device_id: 'test-device'}});
      if (p === '/api/setup') return route.fulfill({json: {token: 'fixture', enabled: true}});
      if (p === '/api/status') return route.fulfill({json: {
        device_id: 'test-device', hostname: 'ai-doll-001122334455.local',
        wifi_connected: online, wifi_associated: associated, ip: online ? '192.168.1.50' : '0.0.0.0', ssid
      }});
      if (p === '/api/scan') return route.fulfill({json: scanMode === 'error' ? {error: '扫描失败'} :
        scanMode === 'pending' ? {scanning: true} : {scanning: false, networks: scanMode === 'empty' ? [] : [
          {ssid: 'home', secure: true, rssi: -50}, {ssid: 'Guest', secure: false, rssi: -52}
        ]}});
      if (p === '/api/wifi') {
        posts.push(request.postDataJSON());
        if (saveMode === 'error') return route.fulfill({status: 500, json: {error: 'write result unknown'}});
        return route.fulfill({json: {ok: true}});
      }
      throw Error(p);
    });

    await page.goto('http://192.168.4.1/setup');
    await page.locator('#choose').waitFor();
    assert.equal(await page.locator('#networks').isDisabled(), true);
    assert.equal(await page.locator('#join').isDisabled(), true);
    scanMode = 'empty';
    await text(page, 'scanHint', '没有找到网络');
    await page.locator('#ssid').waitFor();
    await page.fill('#ssid', 'Hidden-2.4G');
    assert.equal(await page.locator('#passwordField').isVisible(), true);
    scanMode = 'error';
    await page.click('#scan');
    await text(page, 'scanHint', '暂时无法查找网络');
    scanMode = 'found';
    await page.click('#scan');
    await page.waitForFunction(() => !document.querySelector('#networks').disabled);
    await page.click('#toggleManual');
    await page.selectOption('#networks', 'Guest');
    assert.equal(await page.locator('#passwordField').isVisible(), false);
    await page.selectOption('#networks', 'home');
    assert.equal(await page.locator('#passwordField').isVisible(), true);
    await page.fill('#password', 'password123');
    await page.click('#join');
    await text(page, 'joinResult', '正在尝试');
    assert.equal(posts.length, 1);
    assert.equal(await page.locator('#wifiForm').isVisible(), false);

    online = true; ssid = 'old-network';
    await page.evaluate(() => refresh());
    assert.equal(await page.locator('#complete').isVisible(), false);
    online = false; associated = true; ssid = 'home';
    await page.evaluate(() => refresh());
    await text(page, 'joinResult', '正在获取网络地址');
    await page.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 31000;
    });
    await page.evaluate(() => refresh());
    await text(page, 'joinResult', '连接时间较长');
    assert.equal(await page.locator('#checkWifi').isVisible(), true);
    assert.equal(await page.locator('#editWifi').isVisible(), true);
    await page.click('#checkWifi');
    assert.equal(posts.length, 1);
    await page.screenshot({path: path.join(output, '06-连接较慢.png'), fullPage: true, animations: 'disabled'});
    offline = true;
    await page.evaluate(() => refresh());
    await text(page, 'joinResult', '暂时读不到设备');
    await page.click('#checkWifi');
    assert.equal(posts.length, 1);

    offline = false; associated = false; saveMode = 'error';
    await page.evaluate(() => refresh());
    await page.click('#editWifi');
    await page.locator('#networks').waitFor();
    assert.equal(await page.inputValue('#networks'), 'home');
    await page.selectOption('#networks', 'Guest');
    await page.click('#join');
    await text(page, 'joinResult', '暂未确认保存结果');
    assert.deepEqual(posts, [{ssid: 'home', password: 'password123'}, {ssid: 'Guest', password: ''}]);
    await page.click('#checkWifi');
    assert.equal(posts.length, 2);
    online = true; ssid = 'Guest';
    await page.evaluate(() => refresh());
    await text(page, 'connectedNetwork', 'Guest');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.ok((await page.locator('#openDevice').boundingBox()).height >= 48);
    assert.deepEqual(errors, []);
    await page.close();
  } finally {
    await browser.close();
  }
  console.log('PASS Wi-Fi feedback: automatic scan, empty/error recovery, manual/open networks, DHCP, timeout, offline and uncertain save.');
})().catch(error => {console.error(error); process.exitCode = 1;});

