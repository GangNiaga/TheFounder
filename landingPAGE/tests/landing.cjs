// Run with Node and playwright-core on the module search path, plus installed Chrome.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const { before, after, test } = require('node:test');

let browser;
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
before(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
after(async () => { await browser?.close(); });

const sizes = [[390, 844], [1440, 900], [1024, 768], [320, 640]];
for (const [width, height] of sizes) {
  test(`layout, navigation and downloads at ${width} × ${height}`, async () => {
    const phone = width < 810;
    const page = await browser.newPage({
      viewport: { width, height }, hasTouch: phone, isMobile: phone,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      const heading = page.getByRole('heading', { level: 1 });
      assert.equal(await heading.count(), 1);
      assert.ok(await heading.isVisible());
      const menu = page.getByRole('button', { name: /menu/i });
      if (phone) {
        assert.ok(await menu.isVisible(), 'Mobile navigation needs a visible menu button');
        await menu.click();
        assert.equal(await menu.getAttribute('aria-expanded'), 'true');
        await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        assert.ok(await menu.evaluate(element => element === document.activeElement));
        await menu.click();
      }
      const workLink = page.getByRole('navigation').getByRole('link', { name: 'Work', exact: true }).first();
      await workLink.click();
      assert.equal(new URL(page.url()).hash, '#work');
      if (phone) assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      const cards = page.locator('#work details');
      assert.equal(await cards.count(), 4);
      const first = await cards.nth(0).boundingBox();
      const second = await cards.nth(1).boundingBox();
      assert.equal(Math.abs(first.y - second.y) < 2, !phone);
      for (const selector of ['#work details', '#faq details']) {
        for (const item of await page.locator(selector).all()) {
          const toggle = item.locator('summary');
          await toggle.focus();
          await toggle.press('Enter');
          assert.ok(await item.evaluate(element => element.open));
          await toggle.press('Space');
          assert.ok(!(await item.evaluate(element => element.open)));
        }
      }
      const textarea = page.getByRole('textbox', { name: /brief/i });
      const submit = page.getByRole('button', { name: /download/i });
      await textarea.fill('  ');
      await submit.click();
      assert.equal(await textarea.evaluate(field => field.checkValidity()), false);
      const brief = 'FNDR test brief — retail packaging';
      await textarea.fill(brief);
      const [download] = await Promise.all([page.waitForEvent('download'), submit.click()]);
      assert.match(download.suggestedFilename(), /FNDR.*\.txt$/i);
      assert.ok((await readFile(await download.path(), 'utf8')).includes(brief));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  });
}

for (const motion of ['no-preference', 'reduce']) {
  test(`mascot reacts to a desktop pointer with motion setting ${motion}`, async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: motion });
    try {
      await page.goto(url);
      const mascot = page.locator('main img').first();
      await mascot.scrollIntoViewIfNeeded();
      assert.ok(await mascot.evaluate(image => image.complete && image.naturalWidth > 0));
      // Include transformed wrappers so the check tracks the visible artwork.
      const hasChanged = ({ image, baseline }) => {
        const styles = [];
        for (let node = image; node && node !== document.body; node = node.parentElement) {
          styles.push(getComputedStyle(node).transform);
        }
        const current = styles.join('|');
        return baseline === undefined ? current : current !== baseline;
      };
      const image = await mascot.elementHandle();
      const baseline = await page.evaluate(hasChanged, { image });
      const box = await mascot.boundingBox();
      await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.4);
      if (motion === 'reduce') {
        // Allow potential transitions to produce a frame before checking for movement.
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await page.evaluate(hasChanged, { image, baseline }), false);
      } else {
        await page.waitForFunction(hasChanged, { image, baseline }, { timeout: 2000 });
      }
    } finally {
      await page.close();
    }
  });
}
