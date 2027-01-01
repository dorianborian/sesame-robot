// Run with Node.js and playwright-core. All requests go to a mock robot.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium, webkit } = require('playwright-core');

function portalHtml(flag) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sesame-portal-'));
  try {
    const flags = flag === undefined ? [] : ['-DSESAME_ENABLE_PAW_CONTROL=' + flag];
    const binary = path.join(dir, 'portal');
    execFileSync(process.env.CXX || 'c++', [
      '-std=c++11', '-I', path.join(__dirname, 'host'), ...flags, path.join(__dirname, 'render-portal.cpp'), '-o', binary
    ], { stdio: 'inherit' });
    return execFileSync(binary, { encoding: 'utf8' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const html = portalHtml();
const disabledHtml = portalHtml(0);
assert.equal(html, portalHtml(1));
assert.match(html, /id="pawToggle"/);
assert.doesNotMatch(disabledHtml, /pawToggle|pawMode|pawStick|\/api\/paw/);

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
      if (url.searchParams.has('go')) return route.fulfill({headers:{'X-Motion-Id':'def'}, body:'OK'});
      return route.fulfill({body: 'OK'});
    });
    const toggle = page.locator('#pawToggle'), selector = page.locator('#pawMode');
    const stick = page.locator('[aria-label="Right front paw joystick"]');
    const left = page.locator('[aria-label="Left front paw joystick"]');
    const choice = mode => selector.locator(`button[value="${mode}"]`);
    const enter = async mode => {
      await toggle.tap();
      await choice(mode).tap();
    };
    const aim = () => requests.filter(r => r.op === 'aim').at(-1);
    const until = async check => {
      for (let i = 0; i < 100; i++) {
        if (check()) return;
        await page.waitForTimeout(25);
      }
      assert.fail('Timed out: ' + check + ' ' + JSON.stringify(requests.slice(-4)));
    };
    await page.goto('http://192.168.4.1/');
    assert(await stick.isHidden() && await left.isHidden() && await selector.isHidden());
    assert.equal(await toggle.textContent(), 'Manual paw control');
    await toggle.tap();
    assert(await selector.isVisible() && await stick.isHidden() && await left.isHidden());
    assert.equal(await selector.locator('[aria-pressed="true"]').count(), 0);
    assert.equal(await toggle.textContent(), 'Back to movement');
    await toggle.tap();
    assert(await selector.isHidden() && await page.locator('.dpad').isVisible());
    assert.equal(requests.length, 0);
    await enter('right');
    await until(() => aim());
    assert.deepEqual(requests[0], {op:'start', paw:'right'});
    assert.deepEqual(aim(), {op:'aim', session:'abc123', paw:'right', x:'0', y:'0'});
    assert(await stick.isVisible() && await left.isHidden() && await selector.isVisible());
    assert.equal(await choice('right').getAttribute('aria-pressed'), 'true');
    assert(await page.locator('.dpad').isHidden());
    assert(await page.locator('.grid button').first().isDisabled());
    const box = await stick.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x + 150, y);
    await until(() => aim().x === '100' && aim().y === '0');
    const limit = await stick.evaluate(el => (el.clientWidth - el.querySelector('.paw-knob').offsetWidth) / 2);
    // Drag past one edge while retaining a partial deflection on the other axis.
    await page.mouse.move(x + 150, y - limit / 2);
    await until(() => aim().x === '100' && Math.abs(+aim().y - 50) <= 2);
    for (const [dx, dy] of [[1,1], [1,-1], [-1,-1], [-1,1]]) {
      await page.mouse.move(x + dx * (limit + 2), y - dy * (limit + 2));
      await until(() => +aim().x === dx * 100 && +aim().y === dy * 100);
      const knob = await stick.locator('.paw-knob').boundingBox();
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
    await enter('right');
    await page.getByText(/Robot busy/).waitFor();
    busy = false;
    failAim = true;
    await enter('right');
    await page.getByText(/Paw control stopped/).waitFor();
    failAim = false;
    await enter('right');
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
    await enter('right');
    await until(() => requests.at(-1).op === 'start');
    await toggle.tap();
    assert(await toggle.isDisabled());
    resolveStart();
    await unlocked();
    assert.deepEqual(requests.slice(beforeStart), [{op:'start', paw:'right'}, {op:'stop', session:'abc123'}]);
    startGate = null;
    await enter('right');
    await until(() => requests.at(-1).op === 'aim');
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await until(() => requests.at(-1).op === 'stop');
    await unlocked();
    assert(await stick.isHidden());

    // Select left immediately, then change sides without stopping or reserving again.
    const beforeLeft = requests.length;
    await enter('left');
    await until(() => requests[beforeLeft + 1]);
    assert.deepEqual(requests[beforeLeft], {op:'start', paw:'left'});
    assert.deepEqual(aim(), {op:'aim', session:'abc123', paw:'left', x:'0', y:'0'});
    assert(await stick.isHidden() && await left.isVisible());
    assert(await left.evaluate(el => document.activeElement === el));
    await page.keyboard.down('ArrowRight');
    await until(() => aim().x === '100');
    await toggle.focus();
    await until(() => aim().x === '0');
    await page.keyboard.up('ArrowRight');
    await choice('right').tap();
    await until(() => aim().paw === 'right');
    assert(await left.isHidden() && await stick.isVisible());
    assert.equal(await choice('right').getAttribute('aria-pressed'), 'true');

    // The OS repeats a held key after focus moves to the new joystick.
    await page.keyboard.down('ArrowUp');
    await until(() => aim().y === '100');
    await choice('left').tap();
    await until(() => aim().paw === 'left');
    const afterSwitch = requests.length;
    await page.keyboard.down('ArrowUp');
    await until(() => requests.length > afterSwitch);
    assert.equal(aim().y, '0', 'a held key moved the newly selected paw');
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('ArrowUp');
    await until(() => aim().y === '100');
    await page.keyboard.up('ArrowUp');
    await until(() => aim().y === '0');

    const beforeBoth = requests.length;
    await choice('both').tap();
    await until(() => aim().paw === 'both');
    const centered = {op:'aim', session:'abc123', paw:'both', lx:'0', ly:'0', rx:'0', ry:'0'};
    assert.deepEqual(aim(), centered);
    assert(requests.slice(beforeLeft + 1).every(r => r.op === 'aim' && r.session === 'abc123'));
    assert(await stick.isVisible() && await left.isVisible() && await selector.isVisible());
    assert.equal(await choice('both').getAttribute('aria-pressed'), 'true');
    const l = await left.boundingBox(), r = await stick.boundingBox();
    assert(l.x + l.width < r.x && l.y === r.y);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    // Both inputs share one in-flight request. Releasing a key on one side
    // must not disturb the other, even with a slow robot.
    delay = 180;
    await left.focus();
    await page.keyboard.down('w');
    await page.keyboard.down('ArrowLeft');
    await until(() => aim().ly === '100' && aim().rx === '-100');
    await page.keyboard.up('w');
    await until(() => aim().ly === '0' && aim().rx === '-100');
    await page.keyboard.up('ArrowLeft');
    await until(() => aim().rx === '0' && inFlight === 0);
    assert.deepEqual(aim(), centered);
    delay = 0;

    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      const p1 = {id:1, x:l.x+l.width/2, y:l.y+l.height/2};
      const p2 = {id:2, x:r.x+r.width/2, y:r.y+r.height/2};
      const moved1 = {id:1, x:l.x+6, y:l.y+6};
      const moved2 = {id:2, x:r.x+r.width-6, y:r.y+r.height-6};
      const scroll = await page.evaluate(() => scrollY);
      await touch('touchStart', [p1, p2]);
      await touch('touchMove', [moved1, moved2]);
      await until(() => aim().lx === '-100' && aim().ly === '100' &&
                        aim().rx === '100' && aim().ry === '-100');
      await touch('touchEnd', [moved1]);
      await until(() => aim().lx === '0' && aim().ly === '0' &&
                        aim().rx === '100' && aim().ry === '-100');
      await touch('touchCancel', []);
      await until(() => aim().rx === '0' && aim().ry === '0');
      assert.deepEqual(aim(), centered);
      assert.equal(await page.evaluate(() => scrollY), scroll);
    }
    pawBusy = true;
    await stopAll.tap();
    await until(() => requests.slice(beforeBoth).some(r => r.op === 'stop'));
    assert(await toggle.isDisabled() && await selector.isHidden());
    assert(await stick.isHidden() && await left.isHidden() && await wave.isDisabled());
    pawBusy = false;
    await unlocked();
    assert(await selector.isHidden() && await page.locator('.dpad').isVisible());

    // Changing the selection while start is pending uses the latest choice
    // for the very first aim. No intermediate paw should be raised.
    const beforePending = requests.length;
    startGate = new Promise(resolve => { resolveStart = resolve; });
    await enter('both');
    await until(() => requests[beforePending]);
    await choice('left').tap();
    resolveStart();
    await until(() => requests[beforePending + 1]);
    assert.deepEqual(requests[beforePending], {op:'start', paw:'both'});
    assert.deepEqual(requests[beforePending + 1], {op:'aim', session:'abc123', paw:'left', x:'0', y:'0'});
    startGate = null;
    assert(await left.isVisible() && await stick.isHidden());
    delay = 350;
    await page.keyboard.down('ArrowLeft');
    await until(() => aim().x === '-100' && inFlight === 1);
    await choice('both').tap();
    await page.keyboard.up('ArrowLeft');
    await until(() => aim().paw === 'both');
    assert.deepEqual(aim(), centered);
    delay = 0;
    await until(() => inFlight === 0);
    await page.setViewportSize({width: 740, height: 375});
    await page.waitForFunction(() => innerHeight === 375 && innerWidth === 740);
    await page.waitForFunction(() => {
      const area = document.querySelector('#pawMode').getBoundingClientRect();
      const stop = document.querySelector('.btn-stop-all').getBoundingClientRect();
      return area.top >= 0 && stop.bottom <= innerHeight;
    }, undefined, {timeout: 3000});
    await toggle.tap();
    await unlocked();
    // Poll an actual sequence of button and axis transitions, including release.
    const gamepad = (button, axis = 0) => page.evaluate(([button, axis]) => {
      const pad = {index: 0, axes: [0, axis],
        buttons: Array.from({length: 17}, (_, i) => ({pressed: i === button}))};
      Object.defineProperty(navigator, 'getGamepads', {configurable: true, value: () => [pad]});
      activeGamepadIndex = 0;
      pollGamepad();
    }, [button, axis]);
    await gamepad(null);
    const beforeWalk = requests.length;
    await gamepad(null, -1);
    await until(() => requests.slice(beforeWalk).includes('?go=forward'));
    await toggle.tap();
    assert(await selector.isHidden(), 'a previous walk still needs its release');
    await gamepad(null);
    await until(() => requests.slice(beforeWalk).some(q => q === '?stop=1' || q === '?release=def'));
    for (const stopButton of [8, 16]) {
      const before = requests.length;
      await toggle.tap();
      await gamepad(12);
      await gamepad(null);
      assert(await selector.isVisible(), 'D-pad release closed paw selection');
      await choice('both').tap();
      await until(() => requests.slice(before).some(r => r.op === 'aim'));
      await gamepad(null, -1);
      await gamepad(null);
      await gamepad(15);
      await gamepad(null);
      assert(await left.isVisible() && await stick.isVisible());
      assert(requests.slice(before).every(r => r.op === 'start' || r.op === 'aim'));
      await gamepad(stopButton);
      await until(() => requests.slice(before).some(r => r.op === 'stop') &&
                        requests.slice(before).includes('?stop=1'));
      await unlocked();
      await gamepad(null);
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'paw joystick passed');
  } finally {
    await browser.close();
  }
}
async function testDisabled(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.fulfill({
      contentType: 'text/html', body: disabledHtml
    }));
    await page.goto('http://192.168.4.1/');
    assert(await page.locator('.dpad').isVisible());
    assert(await page.getByRole('button', { name: 'Settings', exact: true }).isVisible());
    assert.equal(await page.locator('#pawToggle').count(), 0);
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'disabled portal passed');
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    await testDisabled(engine);
    await test(engine);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
