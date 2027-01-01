// Run with Node.js and playwright-core. The controller talks only to a mock robot.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium, webkit } = require('playwright-core');

function render() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sesame-motion-'));
  try {
    const bin = path.join(dir, 'portal');
    execFileSync(process.env.CXX || 'c++', ['-std=c++11', '-I', path.join(__dirname, 'host'),
      path.join(__dirname, 'render-portal.cpp'), '-o', bin]);
    return execFileSync(bin, {encoding: 'utf8'});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

const html = render();
async function test(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true});
    page.setDefaultTimeout(4000);
    const requests = [], errors = [];
    let acceptSettings = false, busy = false, expired = false;
    let startGate, endStart, holdGate, endHold;
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/') return route.fulfill({contentType:'text/html', body:html});
      if (url.pathname === '/getSettings') {
        return route.fulfill({json:{frameDelay:100, walkCycles:10, motorCurrentDelay:0}});
      }
      if (url.pathname === '/setSettings') {
        requests.push(url.search);
        return route.fulfill({status: acceptSettings ? 200 : 400, body:'settings'});
      }
      if (url.pathname !== '/cmd') return route.fulfill({json:{}});
      requests.push(url.search);
      if (url.searchParams.has('go')) {
        if (startGate) await startGate;
        if (busy) return route.fulfill({status:409, body:'busy'});
        return route.fulfill({headers:{'X-Motion-Id':'abc'}, body:'OK'});
      }
      if (url.searchParams.has('hold')) {
        if (holdGate) await holdGate;
        if (expired) return route.fulfill({status:409, body:'Movement ended'});
      }
      return route.fulfill({body:'OK'});
    });
    const reset = async () => {
      await page.goto('http://sesame.test/');
      requests.length = 0;
    };
    const seen = async query => {
      for (let i = 0; i < 100 && !requests.includes(query); ++i) await page.waitForTimeout(20);
      assert(requests.includes(query), query + ' missing from ' + JSON.stringify(requests));
    };
    const forward = page.locator('[data-dir="forward"]');
    const press = async () => {
      const b = await forward.boundingBox();
      await page.mouse.move(b.x+b.width/2, b.y+b.height/2);
      await page.mouse.down();
      await page.waitForFunction(() => movement && movement.id);
    };
    await reset();
    await press();
    await seen('?hold=abc');
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await seen('?release=abc');
    const count = requests.length;
    await page.waitForTimeout(400);
    assert.equal(requests.length, count, 'refresh after release');
    assert.equal(requests.filter(q => q.startsWith('?go=')).length, 1);

    // Touch must not generate a second start through compatibility mouse events.
    await reset();
    await forward.tap();
    await seen('?release=abc');
    assert.equal(requests.filter(q => q.startsWith('?go=')).length, 1);
    if (engine === chromium) {
      await reset();
      const cdp = await page.context().newCDPSession(page);
      const b = await forward.boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',
        touchPoints:[{x:b.x+b.width/2, y:b.y+b.height/2}]});
      await page.waitForFunction(() => movement && movement.id);
      await cdp.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]});
      await seen('?release=abc');
    }

    // A quick release while the initial response is in flight must not arm a timer.
    await reset();
    startGate = new Promise(resolve => { endStart = resolve; });
    await forward.click();
    await seen('?go=forward');
    endStart();
    startGate = null;
    await seen('?release=abc');
    await page.waitForTimeout(400);
    assert.deepEqual(requests, ['?go=forward', '?release=abc']);

    // Rejection by a robot already in paw control cannot stop that session.
    await reset();
    busy = true;
    await page.evaluate(() => move('forward'));
    busy = false;
    assert.deepEqual(requests, ['?go=forward']);

    // Someone else pressed STOP. Holding the same button must never restart a walk.
    await reset();
    expired = true;
    await press();
    await seen('?hold=abc');
    await page.waitForFunction(() => movement === null);
    await page.waitForTimeout(400);
    await page.mouse.up();
    assert.equal(requests.filter(q => q.startsWith('?go=')).length, 1);
    assert.equal(requests.filter(q => q.startsWith('?hold=')).length, 1);
    assert(!requests.includes('?stop=1'));
    expired = false;

    // STOP ALL must cancel a pending heartbeat, even if its reply arrives later.
    await reset();
    holdGate = new Promise(resolve => { endHold = resolve; });
    await press();
    await seen('?hold=abc');
    await page.waitForTimeout(350);
    await page.locator('.btn-stop-all').tap();
    await seen('?stop=1');
    await page.mouse.up();
    endHold();
    holdGate = null;
    await page.waitForTimeout(400);
    assert.deepEqual(requests, ['?go=forward', '?hold=abc', '?stop=1']);

    await reset();
    await page.locator('.btn-stop-all').press('Enter');
    await seen('?stop=1');
    assert.deepEqual(requests, ['?stop=1']);

    for (const event of ['blur', 'pagehide', 'offline']) {
      await reset();
      await press();
      await page.evaluate(type => window.dispatchEvent(new Event(type)), event);
      await seen('?release=abc');
      await page.mouse.up();
      assert.equal(requests.filter(q => q === '?release=abc').length, 1);
    }

    await reset();
    await page.evaluate(() => {
      const pad = {index:0, axes:[0,-1], buttons:[]};
      Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]});
      activeGamepadIndex = 0;
      pollGamepad();
    });
    await seen('?hold=abc');
    await page.evaluate(() => window.dispatchEvent(Object.assign(
      new Event('gamepaddisconnected'), {gamepad:{index:0}})));
    await seen('?release=abc');

    await reset();
    await page.evaluate(() => {
      const pad = {index:0, axes:[0,0], buttons:Array.from({length:17}, () => ({pressed:false}))};
      Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]});
      activeGamepadIndex = 0;
      pollGamepad();
      pad.buttons[8].pressed = pad.buttons[12].pressed = true;
      pad.axes[0] = 1;
      pollGamepad();
      pad.buttons[8].pressed = false;
      pollGamepad();
    });
    await seen('?stop=1');
    assert.deepEqual(requests, ['?stop=1']);

    await reset();
    await page.getByRole('button', {name:'Settings', exact:true}).click();
    const motor = page.locator('#motorCurrentDelay'), save = page.locator('.btn-save');
    await motor.waitFor({state:'visible'});
    assert.equal(await motor.inputValue(), '0');
    for (const [field, invalid] of [['motorCurrentDelay','-1'], ['motorCurrentDelay','501'],
      ['frameDelay','0'], ['frameDelay',''], ['walkCycles','1.5']]) {
      const input = page.locator('#' + field);
      const previous = await input.inputValue();
      await input.fill(invalid);
      await save.click();
      assert(await input.evaluate(el => !el.validity.valid));
      await input.fill(previous);
    }
    assert.deepEqual(requests, []);
    await save.click();
    await page.locator('#settingsError').waitFor({state:'visible'});
    assert(await motor.isVisible());
    acceptSettings = true;
    await save.click();
    await motor.waitFor({state:'hidden'});
    assert.equal(requests.length, 2);
    assert.equal(new URLSearchParams(requests[1]).get('motorCurrentDelay'), '0');
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'movement and settings passed');
  } finally {
    await browser.close();
  }
}
(async () => { for (const engine of [chromium, webkit]) await test(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
