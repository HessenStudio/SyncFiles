import { test, expect } from '@playwright/test';

test.describe('HImage UI integration flow', () => {
  // Capture console errors once per test
  let consoleErrors: string[] = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
  });

  test('full user journey from home to styled image', async ({ page }) => {
    // -------------------------------------------------
    // 1️⃣  Load home page
    // -------------------------------------------------
    await page.goto('/');
    await expect(page).toHaveURL('/');

    // Nav links exist
    await expect(page.getByRole('link', { name: /studio/i })).toBeVisible();

    // -------------------------------------------------
    // 2️⃣  Service‑worker registration
    // -------------------------------------------------
    const hasSW = await page.evaluate(() => {
      return !!navigator.serviceWorker?.controller;
    });
    expect(hasSW).toBeTruthy();

    // -------------------------------------------------
    // 3️⃣  Navigate to Studio
    // -------------------------------------------------
    await page.getByRole('link', { name: /studio/i }).click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByTestId('studio-canvas')).toBeVisible();

    // -------------------------------------------------
    // 4️⃣  Open StylePicker and verify items
    // -------------------------------------------------
    const pickerBtn = page.getByTestId('style-picker-button');
    await expect(pickerBtn).toBeVisible();
    await pickerBtn.click();

    const dropdown = page.getByTestId('style-picker-dropdown');
    await expect(dropdown).toBeVisible();

    // Verify that a known style exists
    const oilItem = dropdown.locator('[data-id="oil:classical"]');
    await expect(oilItem).toHaveText(/classic oil/i);

    // -------------------------------------------------
    // 5️⃣  Choose oil:classical
    // -------------------------------------------------
    await oilItem.click();

    // Param panel should now contain brushStrength slider
    const brushSlider = page.getByRole('slider', { name: /brush strength/i });
    await expect(brushSlider).toBeVisible();

    // -------------------------------------------------
    // 6️⃣  Change brushing strength to 6
    // -------------------------------------------------
    await brushSlider.fill('6'); // works for <input type="range">

    // The image preview updates – we check that the src attribute changes
    const previewImg = page.getByTestId('styled-image');
    const srcBefore = await previewImg.getAttribute('src');
    // Wait a little for the engine to re‑run
    await page.waitForTimeout(300);
    const srcAfter = await previewImg.getAttribute('src');
    expect(srcAfter).not.toBe(srcBefore);

    // -------------------------------------------------
    // 7️⃣  Use compare slider
    // -------------------------------------------------
    const compareSlider = page.getByTestId('compare-slider');
    await expect(compareSlider).toBeVisible();

    // Move to the middle using the component's 0–100 range.
    await compareSlider.fill('50');

    // Verify that the CSS that splits the image reflects ~50%
    const overlay = page.getByTestId('compare-overlay');
    const clip = await overlay.evaluate((el) => getComputedStyle(el).clipPath);
    expect(clip).toContain('50%');

    // -------------------------------------------------
    // 8️⃣  Switch to a second style (cartoon:anime)
    // -------------------------------------------------
    await pickerBtn.click();
    const cartoonItem = dropdown.locator('[data-id="cartoon:anime"]');
    await cartoonItem.click();

    // New params appear (e.g. “brightness” for cartoon)
    const brightInput = page.getByRole('spinbutton', { name: /brightness/i });
    await expect(brightInput).toBeVisible();

    // Image source changes again
    const srcCartoon = await previewImg.getAttribute('src');
    expect(srcCartoon).not.toBe(srcAfter);

    // -------------------------------------------------
    // 9️⃣  Verify no console errors were emitted
    // -------------------------------------------------
    expect(consoleErrors).toHaveLength(0);
  });
});