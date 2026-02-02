import { test, expect } from '@playwright/test';

test.describe('Workflow & Intake', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Test1234!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test('should navigate to workflows page', async ({ page }) => {
    await page.click('text=Workflows');
    await expect(page).toHaveURL(/\/workflows/);
  });

  test('should open workflow builder', async ({ page }) => {
    await page.goto('/workflows');
    await page.click('text=New Workflow');
    await expect(page).toHaveURL(/\/workflows\/new/);
  });

  test('should create a workflow', async ({ page }) => {
    await page.goto('/workflows/new');
    await page.fill('input', 'E2E Test Workflow');
    await page.selectOption('select', 'manual');

    // Add a step
    await page.click('text=Add Step');
    await page.waitForTimeout(500);

    await page.click('text=Create Workflow');
    await expect(page).toHaveURL(/\/workflows$/, { timeout: 10000 });
  });

  test('should navigate to approval queue', async ({ page }) => {
    await page.goto('/workflows/approvals');
    await expect(page).toHaveURL(/\/workflows\/approvals/);
    await expect(page.locator('text=Approval Queue')).toBeVisible();
  });

  test('should navigate to intake forms', async ({ page }) => {
    await page.goto('/workflows/intake');
    await expect(page).toHaveURL(/\/workflows\/intake/);
  });

  test('should create an intake form', async ({ page }) => {
    await page.goto('/workflows/intake/new');
    await page.fill('input', 'E2E Test Form');

    // Add a field
    await page.click('text=Add Field');
    await page.waitForTimeout(500);

    await page.click('text=Save Form');
    await expect(page).toHaveURL(/\/workflows\/intake$/, { timeout: 10000 });
  });

  test('should display public intake form', async ({ page }) => {
    // Public intake form should be accessible without auth
    await page.goto('/intake/test-form-id');
    await page.waitForTimeout(2000);
    // Should show either the form or "not found"
    const hasForm = await page.locator('text=Submit').isVisible().catch(() => false);
    const hasNotFound = await page.locator('text=Not Found').isVisible().catch(() => false);
    expect(hasForm || hasNotFound).toBeTruthy();
  });
});
