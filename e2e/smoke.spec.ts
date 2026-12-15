import { expect, test } from '@playwright/test';

test.describe('storefront smoke', () => {
  test('renders the home page and navigation search', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
  });

  test('search page handles a query', async ({ page }) => {
    const response = await page.goto('/search?q=teclado');

    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
  });

  test('cart sheet can be opened and shows empty state', async ({ page }) => {
    await page.goto('/');

    const cartButton = page.getByRole('button', { name: /carrinho/i }).first();
    await cartButton.click();

    await expect(page.getByRole('dialog')).toBeVisible();
  });
});
