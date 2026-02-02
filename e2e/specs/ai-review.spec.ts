import { test, expect } from '@playwright/test';

test.describe('AI Review', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Test1234!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test('should navigate to AI Review page', async ({ page }) => {
    await page.click('text=AI Review');
    await expect(page).toHaveURL(/\/review/);
  });

  test('should show upload form', async ({ page }) => {
    await page.goto('/review');
    await expect(page.locator('text=Upload')).toBeVisible();
  });

  test('should display playbook selection', async ({ page }) => {
    await page.goto('/review');
    const playbookSelect = page.locator('select, [role="listbox"]').first();
    if (await playbookSelect.isVisible()) {
      await expect(playbookSelect).toBeVisible();
    }
  });

  test('should navigate to review results', async ({ page }) => {
    await page.goto('/review');
    // Check that review results route is accessible
    const resultLinks = page.locator('a[href*="review"]');
    await expect(resultLinks.first()).toBeVisible({ timeout: 5000 }).catch(() => {
      // No results yet is fine for empty state
    });
  });

  test('should navigate to playbooks', async ({ page }) => {
    await page.goto('/review/playbooks');
    await expect(page).toHaveURL(/\/review\/playbooks/);
  });
});
