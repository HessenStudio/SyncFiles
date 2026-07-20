# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui.spec.ts >> HImage UI integration flow >> full user journey from home to styled image
- Location: tests/ui.spec.ts:14:3

# Error details

```
TimeoutError: browserType.launch: Timeout 180000ms exceeded.
Call log:
  - <launching> /Users/tesla/Library/Caches/ms-playwright/firefox-1532/firefox/Nightly.app/Contents/MacOS/firefox -no-remote -headless -profile /var/folders/_q/0hl_rtc14fb82qwtlyc1qb_m0000gn/T/playwright_firefoxdev_profile-O3bsIT -juggler-pipe -silent
  - <launched> pid=75414
  - [pid=75414][err] *** You are running in headless mode.
  - [pid=75414][out] Crash Annotation GraphicsCriticalError: |[0][GFX1-]: RenderCompositorSWGL failed mapping default framebuffer, no dt (t=3.0101) [GFX1-]: RenderCompositorSWGL failed mapping default framebuffer, no dt

```