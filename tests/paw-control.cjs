// Run with Node.js and playwright-core. All requests go to a mock robot.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium, webkit } = require('playwright-core');

function portalHtml(enabled) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sesame-portal-'));
  try {
    const flags = enabled ? ['-DSESAME_ENABLE_PAW_CONTROL=1'] : [];
    const binary = path.join(dir, 'portal');
    execFileSync(process.env.CXX || 'c++', [
      '-std=c++11', '-I', path.join(__dirname, 'host'), ...flags, path.join(__dirname, 'render-portal.cpp'), '-o', binary
    ], { stdio: 'inherit' });
    return execFileSync(binary, { encoding: 'utf8' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const html = portalHtml(true);
const stockHtml = portalHtml(false);
assert.match(html, /id="pawToggle"/);
assert.doesNotMatch(stockHtml, /pawToggle|pawStick|\/api\/paw/);

async function test(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
    const requests = [], errors = [];
    let busy = false, failAim = false, delay = 0, inFlight = 0;
    let pawBusy = false, statusChecks = 0, failStatus = false, startGate;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.pathname === '/') return route.fulfill({contentType: 'text/html', body: html});
      if (url.pathname === '/api/status') {
        ++statusChecks;
        if (failStatus) return route.abort();
        return route.fulfill({ json: { currentCommand: '', pawBusy } });
      }
      if (url.pathname === '/api/paw') {
        assert.equal(req.method(), 'POST');
        const params = Object.fromEntries(new URLSearchParams(req.postData()));
        requests.push(params);
        if (busy) return route.fulfill({ status: 409 });
        if (params.op === 'start' && startGate) await startGate;
        if (params.op === 'aim') {
          if (failAim) return route.abort();
          if (++inFlight > 1) errors.push('Overlapping joystick updates');
          await new Promise(resolve => setTimeout(resolve, delay));
          --inFlight;
        }
        return route.fulfill({ body: params.op === 'start' ? 'abc123' : 'OK' });
      }
      requests.push(url.search);
      return route.fulfill({body: 'OK'});
    });
    const toggle = page.locator('#pawToggle'), stick = page.locator('#pawStick');
    const aim = () => requests.filter(r => r.op === 'aim').at(-1);
    const until = async check => {
      for (let i = 0; i < 100; i++) {
        if (check()) return;
        await page.waitForTimeout(25);
      }
      assert.fail('Timed out: ' + check + ' ' + JSON.stringify(requests.slice(-4)));
    };
    await page.goto('http://192.168.4.1/');
    assert(await stick.isHidden());
    await toggle.tap();
    await until(() => aim());
    assert.deepEqual(aim(), {op:'aim', session:'abc123', x:'0', y:'0'});
    assert(await page.locator('.dpad').isHidden());
    assert(await page.locator('.grid button').first().isDisabled());
    const box = await stick.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x + 150, y);
    await until(() => aim().x === '100' && aim().y === '0');
    const limit = await stick.evaluate(el => (el.clientWidth - el.querySelector('#pawKnob').offsetWidth) / 2);
    // Drag past one edge while retaining a partial deflection on the other axis.
    await page.mouse.move(x + 150, y - limit / 2);
    await until(() => aim().x === '100' && Math.abs(+aim().y - 50) <= 2);
    for (const [dx, dy] of [[1,1], [1,-1], [-1,-1], [-1,1]]) {
      await page.mouse.move(x + dx * (limit + 2), y - dy * (limit + 2));
      await until(() => +aim().x === dx * 100 && +aim().y === dy * 100);
      const knob = await page.locator('#pawKnob').boundingBox();
      assert(Math.abs(knob.x + knob.width / 2 - x - dx * limit) < 1);
      assert(Math.abs(knob.y + knob.height / 2 - y + dy * limit) < 1);
    }
    if (process.env.PAW_SCREENSHOT) await page.screenshot({path:process.env.PAW_SCREENSHOT});
    await page.mouse.up();
    await until(() => aim().x === '0' && aim().y === '0');
    delay = 190;
    await stick.focus();
    await page.keyboard.down('ArrowUp');
    await until(() => aim().y === '100');
    await page.keyboard.down('ArrowLeft');
    await until(() => aim().x === '-100' && aim().y === '100');
    await page.keyboard.up('ArrowLeft');
    await until(() => aim().x === '0' && aim().y === '100');
    await page.keyboard.up('ArrowUp');
    await until(() => aim().y === '0');
    await until(() => inFlight === 0);
    delay = 0;
    if (engine === chromium) {
      // A real touch stream, including an interruption from the OS.
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      await touch('touchStart', [{ x, y }]);
      await touch('touchMove', [{ x: x + 95, y: y + 95 }]);
      await until(() => aim().x === '100' && aim().y === '-100');
      await touch('touchCancel', []);
      await until(() => aim().y === '0');
    }
    // Acknowledging STOP ALL is not the same as finishing the stand.
    const stopAll = page.locator('.btn-stop-all');
    const wave = page.getByRole('button', { name: 'Wave', exact: true });
    const unlocked = () => page.locator('#pawToggle:enabled').waitFor();
    pawBusy = true;
    await stopAll.tap();
    await until(() => requests.includes('?stop=1') && requests.some(r => r.op === 'stop'));
    await until(() => statusChecks >= 2);
    assert(await stick.isHidden() && await page.locator('.dpad').isHidden());
    assert(await toggle.isDisabled() && await wave.isDisabled());
    assert(await page.locator('#settingsButton').isDisabled() && await stopAll.isEnabled());
    // Gamepad handlers bypass the buttons, so guard the command functions too.
    await page.evaluate(() => { move('forward'); pose('wave'); updateMotor(1, 90); });
    failStatus = true;
    await page.getByText(/Waiting for the robot/).waitFor({ timeout: 3000 });
    assert(await toggle.isDisabled() && await wave.isDisabled());
    assert(!requests.some(r => typeof r === 'string' && r !== '?stop=1'));
    failStatus = pawBusy = false;
    await unlocked();
    assert(await page.locator('.dpad').isVisible() && await wave.isEnabled());
    await wave.tap();
    await until(() => requests.includes('?pose=wave'));
    busy = true;
    await toggle.tap();
    await page.getByText(/Robot busy/).waitFor();
    busy = false;
    failAim = true;
    await toggle.tap();
    await page.getByText(/Paw control stopped/).waitFor();
    failAim = false;
    await toggle.tap();
    await until(() => requests.at(-1).op === 'aim');
    pawBusy = true;
    const beforeStop = statusChecks;
    await toggle.tap();
    await until(() => requests.at(-1).op === 'stop' && statusChecks > beforeStop);
    assert(await stick.isHidden() && await wave.isDisabled());
    pawBusy = false;
    await unlocked();

    // A late start response must be released without ever sending an aim.
    let resolveStart;
    startGate = new Promise(resolve => { resolveStart = resolve; });
    const beforeStart = requests.length;
    await toggle.tap();
    await until(() => requests.at(-1).op === 'start');
    await toggle.tap();
    assert(await toggle.isDisabled());
    resolveStart();
    await unlocked();
    assert.deepEqual(requests.slice(beforeStart), [{op:'start'}, {op:'stop', session:'abc123'}]);
    startGate = null;
    await toggle.tap();
    await until(() => requests.at(-1).op === 'aim');
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await until(() => requests.at(-1).op === 'stop');
    await unlocked();
    assert(await stick.isHidden());
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'paw joystick passed');
  } finally {
    await browser.close();
  }
}
async function testStock(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.fulfill({
      contentType: 'text/html', body: stockHtml
    }));
    await page.goto('http://192.168.4.1/');
    assert(await page.locator('.dpad').isVisible());
    assert(await page.getByRole('button', { name: 'Settings', exact: true }).isVisible());
    assert.equal(await page.locator('#pawToggle').count(), 0);
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'stock portal passed');
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    await testStock(engine);
    await test(engine);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
