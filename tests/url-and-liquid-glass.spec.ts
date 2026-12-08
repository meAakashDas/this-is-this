import { test, expect } from '@playwright/test';

test.describe('Premium URL Architecture & Universal LiquidGlass Consistency', () => {
  test('1. All public routes use short, lowercase, predictable URLs without res-* IDs', async ({ page }) => {
    const publicRoutes = [
      '/',
      '/about',
      '/resources',
      '/resources/01',
      '/journal',
      '/journal/01',
      '/journal/02',
      '/journal/03',
      '/journal/04',
    ];

    for (const route of publicRoutes) {
      const resp = await page.goto(route, { waitUntil: 'load' });
      expect(resp?.status(), `${route} must return HTTP 200`).toBe(200);

      const badHrefs = await page.evaluate(() =>
        Array.from(document.querySelectorAll('a[href]'))
          .map((el) => el.getAttribute('href') || '')
          .filter((href) => /\/resources\/res-/i.test(href))
      );
      expect(badHrefs, `No /resources/res-* URLs allowed on ${route}`).toEqual([]);
    }
  });

  test('2. SSR and dynamically synced/new resources share identical LiquidGlass v3.2 components', async ({ page }) => {
    // 1. Pre-built Resource /resources/01 uses LiquidGlass cards, toolbars, accordion, and PDF preview bar
    await page.goto('/resources/01', { waitUntil: 'load' });
    await expect(page.locator('.resource-article[data-hydrated="true"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.resource-top-actions [role="toolbar"]')).toBeVisible();
    await expect(page.locator('.pdf-preview-section [role="toolbar"]')).toBeVisible();
    await expect(page.locator('.generated-doc-card.flat-glass-card').first()).toBeVisible();

    // 2. Simulate a live-updated/newly created resource #02 dispatched via LiveSync onto SSR/dynamic page
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('risepaisa:resource-detail-updated', {
          detail: {
            id: 'res-new-002',
            resourceNumber: '002',
            title: 'Dynamic Newly Created Resource',
            shortDescription: 'Clean automated guide verifying unified LiquidGlass rendering.',
            fullDescription: 'Full description card should render inside GlassSurfaceCard.',
            publishedAt: '2026-12-08',
            permanentUrl: 'https://aakashdas.live/resources/02',
            detailActionLabel: 'Download Resources',
            attachments: [
              {
                id: 'att-1',
                name: 'Dynamic Checklist Sheet',
                format: 'XLSX',
                url: '/downloads/starter-budget-template-001.pdf',
              },
            ],
            externalLinks: [
              {
                label: 'RisePaisa Portal',
                url: 'https://risepaisa.com',
                description: 'External link inside GlassSurfaceCard',
              },
            ],
            effectivePdfUrl: '/downloads/resource-001-creator-growth-roadmap.pdf',
            effectiveDocxUrl: '/downloads/resource-001-creator-growth-roadmap.docx',
            pdfDownloadFilename: 'resource-002-dynamic.pdf',
            docxDownloadFilename: 'resource-002-dynamic.docx',
            generatedPdfSize: '42 KB',
            generatedDocxSize: '18 KB',
            checklistItems: ['Step one completed', 'Step two verified'],
            writtenContentHtml: '<p class="type-body-md text-[var(--ink-secondary)]">Dynamic editorial body paragraph.</p>',
            adjacent: {
              prev: { id: 'res-mwz5o5gj-7i0gn', resourceNumber: '001', title: 'Creator Growth Roadmap' },
              next: { id: 'res-new-003', resourceNumber: '003', title: 'Resource Three' },
            },
          },
        })
      );
    });

    await expect(page.locator('h1.resource-detail-title')).toHaveText('Dynamic Newly Created Resource');
    await expect(page.locator('.resource-top-actions [role="toolbar"]')).toBeVisible();
    await expect(page.locator('.attachment-item-card.flat-glass-card')).toBeVisible();
    await expect(page.locator('.generated-doc-card.flat-glass-card')).toHaveCount(2);
    await expect(page.locator('.pdf-preview-section.flat-glass-card')).toBeVisible();
    await expect(page.locator('.pdf-preview-section [role="toolbar"]')).toBeVisible();
    await expect(page.locator('.resource-checklist-card.flat-glass-card')).toBeVisible();
    await expect(page.locator('a.adjacent-prev')).toHaveAttribute('href', '/resources/01');
    await expect(page.locator('a.adjacent-next')).toHaveAttribute('href', '/resources/03');
  });

  test('3. Dynamic updates on /resources and / preserve LiquidGlass cards and clean /resources/XX URLs', async ({
    page,
  }) => {
    await page.goto('/resources', { waitUntil: 'load' });
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('risepaisa:resources-updated', {
          detail: [
            {
              id: 'res-mwz5o5gj-7i0gn',
              resourceNumber: '001',
              title: 'Creator Growth Roadmap',
              descriptionText: 'First resource guide.',
              category: 'Creator',
            },
            {
              id: 'res-dyn-two',
              resourceNumber: '002',
              title: 'Dynamic Resource Two',
              descriptionText: 'Second resource added live.',
              category: 'Finance',
            },
          ],
        })
      );
    });

    const cards = page.locator('.resource-row-card.flat-glass-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0).locator('a.resource-card-link')).toHaveAttribute('href', '/resources/01');
    await expect(cards.nth(1).locator('a.resource-card-link')).toHaveAttribute('href', '/resources/02');
    await expect(cards.nth(1).locator('a.resource-open-action')).toHaveAttribute('href', '/resources/02');
  });
});
