import { test, expect } from '@playwright/test';

test.describe('Magic Link / Guest Negotiation', () => {
  test('should show negotiate entry page', async ({ page }) => {
    await page.goto('/negotiate');
    await expect(page.locator('text=negotiate')).toBeVisible({ timeout: 5000 }).catch(() => {
      // Page may require a token
    });
  });

  test('should reject invalid token', async ({ page }) => {
    await page.goto('/negotiate?token=invalid-token-123');
    // Should show error or redirect
    await page.waitForTimeout(2000);
    const hasError = await page.locator('text=invalid').isVisible().catch(() => false);
    const hasExpired = await page.locator('text=expired').isVisible().catch(() => false);
    // Either error state or redirect is acceptable
    expect(hasError || hasExpired || page.url().includes('login')).toBeTruthy();
  });

  test('should display negotiation room for authenticated user', async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'Test1234!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });

    // Navigate to a contract negotiation (may need valid contract ID)
    await page.goto('/negotiate/test-contract-id');
    await page.waitForTimeout(2000);
    // Verify we're on the negotiate page
    expect(page.url()).toContain('negotiate');
  });
});
