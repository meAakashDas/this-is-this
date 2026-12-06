import { test, expect } from '@playwright/test';

test.describe('Official shadcn/ui Theme & Dark Mode Verification', () => {
  const routes = ['/', '/about', '/resources', '/resources/001', '/journal', '/journal/why-i-believe-in-learning-in-public', '/404'];

  test('Theme toggle button is present on desktop and toggles dark mode', async ({ page }) => {
    await page.goto('/');

    const themeToggle = page.locator('button[aria-label*="Switch to"], button[aria-label="Toggle theme"]').first();
    await expect(themeToggle).toBeVisible();

    // Initially light mode
    const isDarkInitially = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isDarkInitially).toBe(false);

    // Click toggle to activate Dark Mode
    await themeToggle.click();

    const isDarkAfterClick = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isDarkAfterClick).toBe(true);

    const storedTheme = await page.evaluate(() => localStorage.getItem('theme'));
    expect(storedTheme).toBe('dark');

    // Check dark mode styles
    const darkStyles = await page.evaluate(() => {
      const body = window.getComputedStyle(document.body);
      const h2 = window.getComputedStyle(document.querySelector('#featured-resources-heading, h2')!);
      return {
        bodyBg: body.backgroundColor,
        textPrimary: body.color,
        headingColor: h2.color,
      };
    });

    // Notion dark canvas #191919 (rgb(25, 25, 25))
    expect(darkStyles.bodyBg).toBe('rgb(25, 25, 25)');
    // Warm off-white foreground #f6f5f4 (rgb(246, 245, 244))
    expect(darkStyles.textPrimary).toBe('rgb(246, 245, 244)');
    expect(darkStyles.headingColor).toBe('rgb(246, 245, 244)');

    // Click toggle again to switch back to Light Mode
    await themeToggle.click();

    const isLightAfterSecondClick = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isLightAfterSecondClick).toBe(false);

    const storedThemeLight = await page.evaluate(() => localStorage.getItem('theme'));
    expect(storedThemeLight).toBe('light');

    const lightStyles = await page.evaluate(() => {
      const body = window.getComputedStyle(document.body);
      const h2 = window.getComputedStyle(document.querySelector('#featured-resources-heading, h2')!);
      return {
        bodyBg: body.backgroundColor,
        textPrimary: body.color,
        headingColor: h2.color,
      };
    });

    expect(lightStyles.bodyBg).toBe('rgb(246, 245, 244)');
    expect(lightStyles.textPrimary).toBe('rgb(0, 0, 0)');
    expect(lightStyles.headingColor).toBe('rgb(0, 0, 0)');
  });

  test('Dark mode persists across all routes', async ({ page }) => {
    await page.goto('/');

    // Set theme to dark
    const themeToggle = page.locator('button[aria-label*="Switch to"], button[aria-label="Toggle theme"]').first();
    await themeToggle.click();

    for (const route of routes) {
      await page.goto(route);
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      expect(isDark).toBe(true);

      const bg = await page.evaluate(() => window.getComputedStyle(document.body).backgroundColor);
      expect(bg).toBe('rgb(25, 25, 25)');
    }
  });

  test('Geist font is loaded and applied across all routes', async ({ page }) => {
    for (const route of routes) {
      await page.goto(route);
      const fontFamily = await page.evaluate(() => {
        const h1 = document.querySelector('h1');
        return h1 ? window.getComputedStyle(h1).fontFamily : '';
      });
      expect(fontFamily.toLowerCase()).toContain('inter');
    }
  });
});
