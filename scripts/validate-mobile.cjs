// PLAYWRIGHT_MODULE may point to an existing Playwright installation.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const base = process.env.MOBILE_BASE_URL || 'http://localhost:3000';
const output = process.env.MOBILE_OUTPUT || '/tmp/coxvin-mobile-audit';
const demos = ['neo-brutalist-acid', 'kpop-carousel', 'neumorphism', 'bauhaus-primaries', 'warm-stationery'];

(async () => {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  const results = [];
  try {
    for (const width of (process.env.MOBILE_WIDTHS || '320,390,768').split(',').map(Number)) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const route of ['/', ...demos.map(slug => `/project-demos/index.html?preview=/${slug}`)]) {
        await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await page.locator('h1, .ws-h1, .bpr-h1, img[alt="Nari"]').first().waitFor();
        await page.waitForTimeout(1200);
        const slug = route === '/' ? 'home' : route.split('/').pop();
        const geometry = await page.evaluate(() => ({
          width: innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          clippedText: [...document.querySelectorAll('h1,h2,h3,p,nav a,footer a')].filter(el => {
            const rect = el.getBoundingClientRect();
            if (!rect.width || el.closest('[aria-hidden="true"],.sr-only') || getComputedStyle(el).position === 'absolute') return false;
            // Ignore intentional horizontal rails, not clipped static text.
            let parent = el.parentElement;
            while (parent) {
              if (getComputedStyle(parent).overflowX === 'auto') return false;
              parent = parent.parentElement;
            }
            return rect.left < -2 || rect.right > innerWidth + 2 || el.scrollWidth > el.clientWidth + 3;
          }).map(el => ({ text: el.textContent.slice(0, 70), className: el.className })),
        }));
        assert(geometry.scrollWidth <= geometry.width + 1, `${width} ${route}: horizontal overflow`);
        assert.deepEqual(geometry.clippedText, [], `${width} ${route}: clipped text`);
        if (route === '/') {
          await page.locator('#work').scrollIntoViewIfNeeded();
          await page.getByRole('button', { name: 'Next story' }).click();
          await page.getByRole('heading', { name: 'K-pop Carousel', exact: true }).waitFor();
          assert.match(await page.getByRole('link', { name: 'Preview K-pop Carousel' }).getAttribute('href'), /preview=\/kpop-carousel/);
          assert.equal(await page.locator('#work canvas').count(), 0, 'Touch carousel should not load WebGL');
          await page.screenshot({ path: `${output}/${width}-work.png` });
          for (const tab of await page.getByRole('tab').all()) {
            await tab.tap();
            await page.waitForFunction(id => document.getElementById(id)?.getAttribute('aria-selected') === 'true', await tab.getAttribute('id'));
          }
          await page.getByRole('tab', { name: 'Digital Experiences' }).tap();
          assert.equal(await page.locator('#services canvas').count(), 0, 'Touch services should not load WebGL');
          assert.equal(await page.locator('#services img[alt^="Interface design"]').count(), 6, 'Touch services gallery should render six images');
          await page.locator('#faqs summary').first().tap();
          assert(await page.locator('#faqs details').first().evaluate(el => el.open));
          await page.locator('#contact').scrollIntoViewIfNeeded();
          await page.screenshot({ path: `${output}/${width}-footer.png` });
          assert.equal(await page.locator('[data-trail-image]').count(), 0);
          for (const link of await page.locator('a[href="https://cal.com/coxvin"]').all()) assert.equal(await link.getAttribute('target'), '_blank');
        }
        if (route.includes('neo-brutalist-acid') && width < 640) {
          await page.getByRole('button', { name: 'Menu', exact: true }).tap();
          await page.getByRole('navigation', { name: 'Mobile', exact: true }).getByRole('link', { name: 'New drops' }).tap();
          assert.equal(await page.getByRole('button', { name: 'Menu', exact: true }).getAttribute('aria-expanded'), 'false');
        }
        if (route.includes('neumorphism') && width < 768) {
          await page.getByRole('button', { name: 'Open menu' }).tap();
          await page.getByRole('navigation', { name: 'Mobile', exact: true }).getByRole('link').first().tap();
          await page.getByRole('button', { name: 'Open menu' }).waitFor();
        }
        if (route.includes('kpop-carousel')) {
          await page.getByRole('button', { name: 'Next member' }).tap();
          await page.getByText('Zehn', { exact: true }).waitFor();
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: `${output}/${width}-${slug}.png` });
        results.push({ width, route, ...geometry });
        console.log(JSON.stringify(results.at(-1)));
      }
      assert.deepEqual(errors, [], 'Browser runtime errors');
      await page.close();
    }
    await fs.writeFile(`${output}/results.json`, JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
