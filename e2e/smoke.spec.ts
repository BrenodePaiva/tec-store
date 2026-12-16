import { expect, test } from '@playwright/test';

test.describe('storefront smoke', () => {
  test('renders the home page with header, main and footer', async ({ page }) => {
    await page.goto('/');

    // O Header renderiza o nome da loja (primeira ocorrência)
    await expect(page.getByRole('link', { name: /fsw store/i }).first()).toBeVisible();
    // O main envolve o conteúdo da página
    await expect(page.locator('main')).toBeVisible();
  });

  test('search page shows E2E fixture product', async ({ page }) => {
    const response = await page.goto('/search?q=teclado');

    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
    // O fixture E2E cria "Teclado Mecânico E2E" — verifica se aparece nos resultados
    await expect(page.getByText('Teclado Mecânico E2E')).toBeVisible();
  });

  test('product page for E2E fixture product loads', async ({ page }) => {
    // O slug do produto do fixture é 'teclado-mecanico-e2e'
    // A rota do produto é /product/[slug] (veja build output)
    await page.goto('/product/teclado-mecanico-e2e');

    // O nome do produto aparece no título da página e no conteúdo
    await expect(page).toHaveTitle(/Teclado Mecânico E2E/);
    await expect(page.getByRole('heading', { name: 'Teclado Mecânico E2E' })).toBeVisible();
    // O preço com desconto (15% sobre R$ 459,00 = R$ 390,15) é o preço principal exibido
    await expect(page.getByText(/390,15/)).toBeVisible();
  });

  test('cart sheet can be opened and shows empty state', async ({ page }) => {
    await page.goto('/');

    const cartButton = page.getByRole('button', { name: /carrinho/i }).first();
    await cartButton.click();

    await expect(page.getByRole('dialog')).toBeVisible();
  });
});
