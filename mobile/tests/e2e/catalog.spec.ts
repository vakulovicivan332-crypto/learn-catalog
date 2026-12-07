import { test, expect } from '@playwright/test';

const APP_URL = 'http://127.0.0.1:8098';

function getAccessCode(): string {
  const code = process.env.CATALOG_ACCESS_CODE;
  if (!code) {
    throw new Error('Налаштуйте CATALOG_ACCESS_CODE');
  }
  return code;
}

async function openResourceDetails(
  targetPage: Parameters<typeof test>[0] extends never
    ? never
    : import('@playwright/test').Page,
  resourceTitle: string
) {
  await targetPage.getByLabel('Пошук за назвою').fill(resourceTitle);
  const card = targetPage
    .locator('div')
    .filter({ hasText: resourceTitle })
    .filter({
      has: targetPage.getByRole('button', { name: 'Відкрити деталі' }),
    });
  await card.last().getByRole('button', { name: 'Відкрити деталі' }).click();
}

test('позитивний сценарій: збереження примітки та відновлення в чистому контексті', async ({
  page,
  browser,
}) => {
  const accessCode = getAccessCode();
  await page.goto(APP_URL);

  await page.getByLabel('Індивідуальний код').fill(accessCode);
  await page.getByRole('button', { name: 'Оновити каталог' }).click();

  const resourceTitleA = 'Функції';
  const targetNoteA = 'Готово для Е2E';

  await openResourceDetails(page, resourceTitleA);
  await page.getByLabel('Власна примітка').fill(targetNoteA);
  await page.getByRole('button', { name: 'Зберегти примітку' }).click();
  await expect(page.getByText('Збережено на пристрої')).toBeVisible();
  await expect(page.getByTestId('saved-note')).toHaveText(targetNoteA);

  await page.reload();

  const storageState = await page.context().storageState();
  const freshContext = await browser.newContext({ storageState });
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(APP_URL);

    await freshPage.getByLabel('Індивідуальний код').fill(accessCode);
    await freshPage.getByRole('button', { name: 'Оновити каталог' }).click();

    await openResourceDetails(freshPage, resourceTitleA);
    await expect(freshPage.getByTestId('saved-note')).toHaveText(targetNoteA);
  } finally {
    await freshContext.close();
  }
});

test('негативний сценарій: відхилення некоректного введення без збереження нового запису', async ({
  page,
  browser,
}) => {
  const accessCode = getAccessCode();
  await page.goto(APP_URL);

  await page.getByLabel('Індивідуальний код').fill(accessCode);
  await page.getByRole('button', { name: 'Оновити каталог' }).click();

  const resourceTitleB = 'Масиви JavaScript';
  const previousNoteB = 'Попередня примітка В';
  const invalidLongNote = 'а'.repeat(150);

  await openResourceDetails(page, resourceTitleB);

  // Зберігаємо коректну попередню примітку для перевірки збереження старого значення
  await page.getByLabel('Власна примітка').fill(previousNoteB);
  await page.getByRole('button', { name: 'Зберегти примітку' }).click();
  await expect(page.getByTestId('saved-note')).toHaveText(previousNoteB);

  // Пробуємо зберегти занадто довгу примітку (> 120 символів)
  await page.getByLabel('Власна примітка').fill(invalidLongNote);
  await page.getByRole('button', { name: 'Зберегти примітку' }).click();
 await expect(
  page.getByText(/примітка задовга|некорект|порожн/i)
).toBeVisible();

  const storageState = await page.context().storageState();
  const freshContext = await browser.newContext({ storageState });
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(APP_URL);

    await freshPage.getByLabel('Індивідуальний код').fill(accessCode);
    await freshPage.getByRole('button', { name: 'Оновити каталог' }).click();

    await openResourceDetails(freshPage, resourceTitleB);
    await expect(freshPage.getByTestId('saved-note')).toHaveText(previousNoteB);
  } finally {
    await freshContext.close();
  }
});