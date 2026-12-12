// Run with Node.js and playwright-core. All requests go to a mock robot.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright-core');
const html = fs.readFileSync(path.join(__dirname, '../firmware/captive-portal.h'), 'utf8')
  .split('R"rawliteral(')[1].split(')rawliteral"')[0];

async function test(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
    const requests = [], errors = [];
    let busy = false, failAim = false, delay = 0, inFlight = 0;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.pathname === '/') return route.fulfill({contentType: 'text/html', body: html});
      if (url.pathname === '/api/paw') {
        assert.equal(req.method(), 'POST');
        const params = Object.fromEntries(new URLSearchParams(req.postData()));
        requests.push(params);
        if (busy) return route.fulfill({ status: 409 });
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
    await page.locator('.btn-stop-all').tap();
    await until(() => requests.includes('?stop=1') && requests.some(r => r.op === 'stop'));
    assert(await page.locator('.dpad').isVisible());
    assert(await page.locator('.grid button').first().isEnabled());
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
    await toggle.tap();
    await until(() => requests.at(-1).op === 'stop');
    assert(await stick.isHidden());
    await toggle.tap();
    await until(() => requests.at(-1).op === 'aim');
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await until(() => requests.at(-1).op === 'stop');
    assert(await stick.isHidden());
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'paw joystick passed');
  } finally {
    await browser.close();
  }
}
(async () => {
  await test(chromium);
  await test(webkit);
})().catch(error => { console.error(error); process.exitCode = 1; });
