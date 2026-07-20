# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui.spec.ts >> HImage UI integration flow >> full user journey from home to styled image
- Location: tests/ui.spec.ts:14:3

# Error details

```
Error: expect(received).toBeTruthy()

Received: false
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - link "HImage 首頁" [ref=e5] [cursor=pointer]:
      - /url: /
      - generic [ref=e6]: H
      - text: Image
    - navigation "主選單" [ref=e7]:
      - link "首頁" [ref=e8] [cursor=pointer]:
        - /url: /
      - link "工作室" [ref=e9] [cursor=pointer]:
        - /url: /studio
      - link "探索風格" [ref=e10] [cursor=pointer]:
        - /url: /explore
      - link "畫廊" [ref=e11] [cursor=pointer]:
        - /url: /gallery
      - link "關於" [ref=e12] [cursor=pointer]:
        - /url: /about
  - main [ref=e13]:
    - generic [ref=e14]:
      - paragraph [ref=e15]: 你的照片，不必離開裝置
      - heading "留住瞬間，重新著色。" [level=1] [ref=e16]:
        - text: 留住瞬間，
        - emphasis [ref=e17]: 重新著色。
      - paragraph [ref=e18]: 把任何影像帶入你的數位畫室，探索一百多種手工調校的藝術風格。
      - generic [ref=e19]:
        - generic [ref=e20]: ✦
        - heading "將照片帶進畫室" [level=2] [ref=e21]
        - paragraph [ref=e22]: 拖曳、貼上圖片，或從裝置中選擇
        - generic [ref=e23]: JPG · PNG · WebP · TIFF
        - button "選擇圖片" [ref=e24] [cursor=pointer]
      - generic [ref=e25]:
        - generic [ref=e26]: 100+ 專業藝術風格
        - generic [ref=e27]: ·全本地處理
        - generic [ref=e28]: ·你的作品只屬於你
    - generic [ref=e29]:
      - generic [ref=e30]:
        - paragraph [ref=e31]: 一點靈感
        - heading "熱門工作台" [level=2] [ref=e32]
      - link "探索所有風格 →" [ref=e33] [cursor=pointer]:
        - /url: /explore
      - generic [ref=e34]:
        - link "Classic Oil oil" [ref=e35] [cursor=pointer]:
          - /url: /studio
          - generic [ref=e36]: Classic Oil
          - generic [ref=e37]: oil
        - link "Impasto Oil oil" [ref=e38] [cursor=pointer]:
          - /url: /studio
          - generic [ref=e39]: Impasto Oil
          - generic [ref=e40]: oil
        - link "Plein Air Oil oil" [ref=e41] [cursor=pointer]:
          - /url: /studio
          - generic [ref=e42]: Plein Air Oil
          - generic [ref=e43]: oil
        - link "Renaissance Oil oil" [ref=e44] [cursor=pointer]:
          - /url: /studio
          - generic [ref=e45]: Renaissance Oil
          - generic [ref=e46]: oil
        - link "Baroque Oil oil" [ref=e47] [cursor=pointer]:
          - /url: /studio
          - generic [ref=e48]: Baroque Oil
          - generic [ref=e49]: oil
        - link "Studio Oil oil" [ref=e50] [cursor=pointer]:
          - /url: /studio
          - generic [ref=e51]: Studio Oil
          - generic [ref=e52]: oil
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | test.describe('HImage UI integration flow', () => {
  4   |   // Capture console errors once per test
  5   |   let consoleErrors: string[] = [];
  6   | 
  7   |   test.beforeEach(async ({ page }) => {
  8   |     consoleErrors = [];
  9   |     page.on('console', (msg) => {
  10  |       if (msg.type() === 'error') consoleErrors.push(msg.text());
  11  |     });
  12  |   });
  13  | 
  14  |   test('full user journey from home to styled image', async ({ page }) => {
  15  |     // -------------------------------------------------
  16  |     // 1️⃣  Load home page
  17  |     // -------------------------------------------------
  18  |     await page.goto('/');
  19  |     await expect(page).toHaveURL('/');
  20  | 
  21  |     // Nav links exist
  22  |     await expect(page.getByRole('link', { name: /studio/i })).toBeVisible();
  23  | 
  24  |     // -------------------------------------------------
  25  |     // 2️⃣  Service‑worker registration
  26  |     // -------------------------------------------------
  27  |     const hasSW = await page.evaluate(() => {
  28  |       return !!navigator.serviceWorker?.controller;
  29  |     });
> 30  |     expect(hasSW).toBeTruthy();
      |                   ^ Error: expect(received).toBeTruthy()
  31  | 
  32  |     // -------------------------------------------------
  33  |     // 3️⃣  Navigate to Studio
  34  |     // -------------------------------------------------
  35  |     await page.getByRole('link', { name: /studio/i }).click();
  36  |     await expect(page).toHaveURL(/\/studio$/);
  37  |     await expect(page.getByTestId('studio-canvas')).toBeVisible();
  38  | 
  39  |     // -------------------------------------------------
  40  |     // 4️⃣  Open StylePicker and verify items
  41  |     // -------------------------------------------------
  42  |     const pickerBtn = page.getByTestId('style-picker-button');
  43  |     await expect(pickerBtn).toBeVisible();
  44  |     await pickerBtn.click();
  45  | 
  46  |     const dropdown = page.getByTestId('style-picker-dropdown');
  47  |     await expect(dropdown).toBeVisible();
  48  | 
  49  |     // Verify that a known style exists
  50  |     const oilItem = dropdown.locator('[data-id="oil:classical"]');
  51  |     await expect(oilItem).toHaveText(/classic oil/i);
  52  | 
  53  |     // -------------------------------------------------
  54  |     // 5️⃣  Choose oil:classical
  55  |     // -------------------------------------------------
  56  |     await oilItem.click();
  57  | 
  58  |     // Param panel should now contain brushStrength slider
  59  |     const brushSlider = page.getByRole('slider', { name: /brush strength/i });
  60  |     await expect(brushSlider).toBeVisible();
  61  | 
  62  |     // -------------------------------------------------
  63  |     // 6️⃣  Change brushing strength to 6
  64  |     // -------------------------------------------------
  65  |     await brushSlider.fill('6'); // works for <input type="range">
  66  | 
  67  |     // The image preview updates – we check that the src attribute changes
  68  |     const previewImg = page.getByTestId('styled-image');
  69  |     const srcBefore = await previewImg.getAttribute('src');
  70  |     // Wait a little for the engine to re‑run
  71  |     await page.waitForTimeout(300);
  72  |     const srcAfter = await previewImg.getAttribute('src');
  73  |     expect(srcAfter).not.toBe(srcBefore);
  74  | 
  75  |     // -------------------------------------------------
  76  |     // 7️⃣  Use compare slider
  77  |     // -------------------------------------------------
  78  |     const compareSlider = page.getByTestId('compare-slider');
  79  |     await expect(compareSlider).toBeVisible();
  80  | 
  81  |     // Move to the middle using the component's 0–100 range.
  82  |     await compareSlider.fill('50');
  83  | 
  84  |     // Verify that the CSS that splits the image reflects ~50%
  85  |     const overlay = page.getByTestId('compare-overlay');
  86  |     const clip = await overlay.evaluate((el) => getComputedStyle(el).clipPath);
  87  |     expect(clip).toContain('50%');
  88  | 
  89  |     // -------------------------------------------------
  90  |     // 8️⃣  Switch to a second style (cartoon:anime)
  91  |     // -------------------------------------------------
  92  |     await pickerBtn.click();
  93  |     const cartoonItem = dropdown.locator('[data-id="cartoon:anime"]');
  94  |     await cartoonItem.click();
  95  | 
  96  |     // New params appear (e.g. “brightness” for cartoon)
  97  |     const brightInput = page.getByRole('spinbutton', { name: /brightness/i });
  98  |     await expect(brightInput).toBeVisible();
  99  | 
  100 |     // Image source changes again
  101 |     const srcCartoon = await previewImg.getAttribute('src');
  102 |     expect(srcCartoon).not.toBe(srcAfter);
  103 | 
  104 |     // -------------------------------------------------
  105 |     // 9️⃣  Verify no console errors were emitted
  106 |     // -------------------------------------------------
  107 |     expect(consoleErrors).toHaveLength(0);
  108 |   });
  109 | });
```