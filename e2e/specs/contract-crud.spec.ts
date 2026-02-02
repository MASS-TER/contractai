import { test, expect } from '@playwright/test';

test.describe('Contract CRUD', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Test1234!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test('should navigate to projects', async ({ page }) => {
    await page.click('text=Projects');
    await expect(page).toHaveURL(/\/projects/);
  });

  test('should create a new project', async ({ page }) => {
    await page.click('text=Projects');
    await page.click('text=New Project');
    await page.fill('input[placeholder*="name" i]', 'Test Project E2E');
    await page.click('button:has-text("Create")');
    await expect(page.locator('text=Test Project E2E')).toBeVisible({ timeout: 10000 });
  });

  test('should navigate to contracts', async ({ page }) => {
    await page.click('text=Contracts');
    await expect(page).toHaveURL(/\/contracts/);
  });

  test('should create a new contract', async ({ page }) => {
    await page.click('text=Contracts');
    await page.click('text=New Contract');
    await page.fill('input[placeholder*="title" i]', 'Test Contract E2E');
    await page.click('button:has-text("Create")');
    await expect(page.locator('text=Test Contract E2E')).toBeVisible({ timeout: 10000 });
  });

  test('should upload a PDF to a contract', async ({ page }) => {
    await page.click('text=Contracts');
    await page.click('text=Test Contract E2E');

    // Upload file
    const fileInput = page.locator('input[type="file"]');
    if (await fileInput.isVisible()) {
      await fileInput.setInputFiles({
        name: 'test-contract.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('PDF test content'),
      });
      await expect(page.locator('text=Upload')).toBeVisible();
    }
  });

  test('should filter contracts by status', async ({ page }) => {
    await page.click('text=Contracts');
    const statusFilter = page.locator('select, [role="combobox"]').first();
    if (await statusFilter.isVisible()) {
      await statusFilter.selectOption('draft');
      await page.waitForTimeout(1000);
    }
    await expect(page).toHaveURL(/\/contracts/);
  });
});
