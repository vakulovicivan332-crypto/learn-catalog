import { test, expect } from '@playwright/test';

const API_PATH = '/me/state';

function getAccessCode(): string {
  const code = process.env.CATALOG_ACCESS_CODE;
  if (!code) {
    throw new Error('Налаштуйте CATALOG_ACCESS_CODE');
  }
  return code;
}

test('позитивний сценарій: збереження примітки та відновлення в чистому контексті', async ({ page, browser }) => {
  const accessCode = getAccessCode();
  const initialNote = 'Чернетка для E2E';
  const targetNote = 'Готово для E2E';

  await page.goto('/');

  // 1. Вхід (за потреби підставте точні назви поля та кнопки зі свого інтерфейсу)
  const getInitialState = page.waitForResponse(
    (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
  );
  await page.getByLabel('Код доступу').fill(accessCode);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await getInitialState;

  // 2. Вибір ресурсу A (підставте назву ресурсу А зі свого каталогу)
  await page.getByRole('button', { name: /Назва ресурсу А/i }).click();

  // 3. Підготовка відмінного початкового тексту
  const savedNote = page.getByTestId('saved-note');
  const currentText = (await savedNote.textContent())?.trim() ?? '';
  if (currentText !== initialNote) {
    const putInit = page.waitForResponse(
      (res) => res.url().includes(API_PATH) && res.request().method() === 'PUT' && res.status() === 200
    );
    await page.getByLabel('Примітка').fill(initialNote);
    await page.getByRole('button', { name: 'Зберегти' }).click();
    await putInit;
    await expect(page.getByText('Синхронізовано')).toBeVisible();
  }

  // 4. Запис цільової примітки
  const putTarget = page.waitForResponse(
    (res) => res.url().includes(API_PATH) && res.request().method() === 'PUT' && res.status() === 200
  );
  await page.getByLabel('Примітка').fill(targetNote);
  await page.getByRole('button', { name: 'Зберегти' }).click();
  await putTarget;
  await expect(page.getByText('Синхронізовано')).toBeVisible();

  // 5. Reload у поточному контексті
  await page.reload();
  await page.getByRole('button', { name: /Назва ресурсу А/i }).click();
  await expect(page.getByTestId('saved-note')).toHaveText(targetNote);

  // 6. Окремий чистий контекст без storageState
  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto('http://127.0.0.1:8098');

    const freshGet = freshPage.waitForResponse(
      (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
    );
    await freshPage.getByLabel('Код доступу').fill(accessCode);
    await freshPage.getByRole('button', { name: 'Увійти' }).click();
    await freshGet;

    await freshPage.getByRole('button', { name: /Назва ресурсу А/i }).click();
    await expect(freshPage.getByTestId('saved-note')).toHaveText(targetNote);
  } finally {
    await freshContext.close();
  }
});

test('негативний сценарій: відхилення некоректного введення без PUT та збереження попереднього запису', async ({ page, browser }) => {
  const accessCode = getAccessCode();
  const validNote = 'Попередня примітка E2E';

  await page.goto('/');

  // 1. Вхід
  const getInitialState = page.waitForResponse(
    (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
  );
  await page.getByLabel('Код доступу').fill(accessCode);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await getInitialState;

  // 2. Вибір ресурсу B і підготовка валідної попередньої примітки
  await page.getByRole('button', { name: /Назва ресурсу B/i }).click();

  const savedNote = page.getByTestId('saved-note');
  const currentText = (await savedNote.textContent())?.trim() ?? '';
  if (currentText !== validNote) {
    const putSetup = page.waitForResponse(
      (res) => res.url().includes(API_PATH) && res.request().method() === 'PUT' && res.status() === 200
    );
    await page.getByLabel('Примітка').fill(validNote);
    await page.getByRole('button', { name: 'Зберегти' }).click();
    await putSetup;
    await expect(page.getByText('Синхронізовано')).toBeVisible();
  }

  // 3. Лічильник PUT-запитів перед некоректним введенням
  let putRequestsCount = 0;
  page.on('request', (req) => {
    if (req.url().includes(API_PATH) && req.method() === 'PUT') {
      putRequestsCount += 1;
    }
  });

  // 4. Спроба зберегти некоректний (порожній/пробільний) текст
  await page.getByLabel('Примітка').fill('   ');
  await page.getByRole('button', { name: 'Зберегти' }).click();
  await expect(page.getByText(/порожн|символ|помилк/i)).toBeVisible();

  // 5. Перевірка в чистому контексті
  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto('http://127.0.0.1:8098');

    const freshGet = freshPage.waitForResponse(
      (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
    );
    await freshPage.getByLabel('Код доступу').fill(accessCode);
    await freshPage.getByRole('button', { name: 'Увійти' }).click();
    await freshGet;

    await freshPage.getByRole('button', { name: /Назва ресурсу B/i }).click();
    await expect(freshPage.getByTestId('saved-note')).toHaveText(validNote);
    expect(putRequestsCount).toBe(0);
  } finally {
    await freshContext.close();
  }
});
