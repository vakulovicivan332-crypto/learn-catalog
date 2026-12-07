# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: catalog.spec.ts >> негативний сценарій: відхилення некоректного введення без PUT та збереження попереднього запису
- Location: tests\e2e\catalog.spec.ts:78:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForResponse: Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e6]:
  - generic [ref=e8]:
    - generic [ref=e9]:
      - generic "Навчальний ресурс" [ref=e10]:
        - img "Навчальний ресурс" [ref=e12]
      - generic [ref=e13]: Мій каталог навчання
    - generic [ref=e14]:
      - button "Каталог" [ref=e15] [cursor=pointer]
      - button "Обране (0)" [ref=e17] [cursor=pointer]
    - generic [ref=e19]: Індивідуальний код
    - textbox "Індивідуальний код" [ref=e20]
    - generic [ref=e21]: Щоб оновити каталог, введіть індивідуальний код, який видав викладач.
    - generic [ref=e22]:
      - button "Оновити каталог" [disabled]
      - button "Вийти" [ref=e24] [cursor=pointer]
    - generic [ref=e26]: "Дані: локальні запасні (ще не оновлено з сервера)"
    - button "Показати діагностику" [ref=e27] [cursor=pointer]
    - generic [ref=e29]: Пошук за назвою
    - textbox "Пошук за назвою" [ref=e30]
    - generic [ref=e31]:
      - generic [ref=e32]: "Знайдено: 10"
      - button "Очистити пошук" [ref=e33] [cursor=pointer]
  - generic [ref=e36]:
    - generic [ref=e37]: Функції
    - generic [ref=e38]: "ID: 1 · 25 хв"
    - generic [ref=e39]: Не в обраному
    - button "Додати в обране" [ref=e40] [cursor=pointer]
    - button "Відкрити деталі" [ref=e42] [cursor=pointer]
  - generic [ref=e45]:
    - generic [ref=e46]: Масиви JavaScript
    - generic [ref=e47]: "ID: 2 · 20 хв"
    - generic [ref=e48]: Не в обраному
    - button "Додати в обране" [ref=e49] [cursor=pointer]
    - button "Відкрити деталі" [ref=e51] [cursor=pointer]
  - generic [ref=e54]:
    - generic [ref=e55]: Об’єкти JavaScript
    - generic [ref=e56]: "ID: 3 · 30 хв"
    - generic [ref=e57]: Не в обраному
    - button "Додати в обране" [ref=e58] [cursor=pointer]
    - button "Відкрити деталі" [ref=e60] [cursor=pointer]
  - generic [ref=e63]:
    - generic [ref=e64]: Практика роботи з об’єктами та масивами у TypeScript
    - generic [ref=e65]: "ID: 4 · 45 хв"
    - generic [ref=e66]: Не в обраному
    - button "Додати в обране" [ref=e67] [cursor=pointer]
    - button "Відкрити деталі" [ref=e69] [cursor=pointer]
  - generic [ref=e72]:
    - generic [ref=e73]: Цикли та умови
    - generic [ref=e74]: "ID: 5 · 15 хв"
    - generic [ref=e75]: Не в обраному
    - button "Додати в обране" [ref=e76] [cursor=pointer]
    - button "Відкрити деталі" [ref=e78] [cursor=pointer]
  - generic [ref=e81]:
    - generic [ref=e82]: Основи Git і GitHub
    - generic [ref=e83]: "ID: 6 · 35 хв"
    - generic [ref=e84]: Не в обраному
    - button "Додати в обране" [ref=e85] [cursor=pointer]
    - button "Відкрити деталі" [ref=e87] [cursor=pointer]
  - generic [ref=e90]:
    - generic [ref=e91]: Асинхронність і Promise
    - generic [ref=e92]: "ID: 7 · 40 хв"
    - generic [ref=e93]: Не в обраному
    - button "Додати в обране" [ref=e94] [cursor=pointer]
    - button "Відкрити деталі" [ref=e96] [cursor=pointer]
  - generic [ref=e99]:
    - generic [ref=e100]: Робота з JSON
    - generic [ref=e101]: "ID: 8 · 20 хв"
    - generic [ref=e102]: Не в обраному
    - button "Додати в обране" [ref=e103] [cursor=pointer]
    - button "Відкрити деталі" [ref=e105] [cursor=pointer]
  - generic [ref=e108]:
    - generic [ref=e109]: Основи React Native
    - generic [ref=e110]: "ID: 9 · 35 хв"
    - generic [ref=e111]: Не в обраному
    - button "Додати в обране" [ref=e112] [cursor=pointer]
    - button "Відкрити деталі" [ref=e114] [cursor=pointer]
  - generic [ref=e117]:
    - generic [ref=e118]: Стан і події в React
    - generic [ref=e119]: "ID: 10 · 30 хв"
    - generic [ref=e120]: Не в обраному
    - button "Додати в обране" [ref=e121] [cursor=pointer]
    - button "Відкрити деталі" [ref=e123] [cursor=pointer]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | const API_PATH = '/me/state';
  4   | 
  5   | function getAccessCode(): string {
  6   |   const code = process.env.CATALOG_ACCESS_CODE;
  7   |   if (!code) {
  8   |     throw new Error('Налаштуйте CATALOG_ACCESS_CODE');
  9   |   }
  10  |   return code;
  11  | }
  12  | 
  13  | test('позитивний сценарій: збереження примітки та відновлення в чистому контексті', async ({ page, browser }) => {
  14  |   const accessCode = getAccessCode();
  15  |   const initialNote = 'Чернетка для E2E';
  16  |   const targetNote = 'Готово для E2E';
  17  | 
  18  |   await page.goto('/');
  19  | 
  20  |   // 1. Вхід (за потреби підставте точні назви поля та кнопки зі свого інтерфейсу)
  21  |   const getInitialState = page.waitForResponse(
  22  |     (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
  23  |   );
  24  |   await page.getByLabel('Код доступу').fill(accessCode);
  25  |   await page.getByRole('button', { name: 'Увійти' }).click();
  26  |   await getInitialState;
  27  | 
  28  |   // 2. Вибір ресурсу A (підставте назву ресурсу А зі свого каталогу)
  29  |   await page.getByRole('button', { name: /Назва ресурсу А/i }).click();
  30  | 
  31  |   // 3. Підготовка відмінного початкового тексту
  32  |   const savedNote = page.getByTestId('saved-note');
  33  |   const currentText = (await savedNote.textContent())?.trim() ?? '';
  34  |   if (currentText !== initialNote) {
  35  |     const putInit = page.waitForResponse(
  36  |       (res) => res.url().includes(API_PATH) && res.request().method() === 'PUT' && res.status() === 200
  37  |     );
  38  |     await page.getByLabel('Примітка').fill(initialNote);
  39  |     await page.getByRole('button', { name: 'Зберегти' }).click();
  40  |     await putInit;
  41  |     await expect(page.getByText('Синхронізовано')).toBeVisible();
  42  |   }
  43  | 
  44  |   // 4. Запис цільової примітки
  45  |   const putTarget = page.waitForResponse(
  46  |     (res) => res.url().includes(API_PATH) && res.request().method() === 'PUT' && res.status() === 200
  47  |   );
  48  |   await page.getByLabel('Примітка').fill(targetNote);
  49  |   await page.getByRole('button', { name: 'Зберегти' }).click();
  50  |   await putTarget;
  51  |   await expect(page.getByText('Синхронізовано')).toBeVisible();
  52  | 
  53  |   // 5. Reload у поточному контексті
  54  |   await page.reload();
  55  |   await page.getByRole('button', { name: /Назва ресурсу А/i }).click();
  56  |   await expect(page.getByTestId('saved-note')).toHaveText(targetNote);
  57  | 
  58  |   // 6. Окремий чистий контекст без storageState
  59  |   const freshContext = await browser.newContext();
  60  |   try {
  61  |     const freshPage = await freshContext.newPage();
  62  |     await freshPage.goto('http://127.0.0.1:8098');
  63  | 
  64  |     const freshGet = freshPage.waitForResponse(
  65  |       (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
  66  |     );
  67  |     await freshPage.getByLabel('Код доступу').fill(accessCode);
  68  |     await freshPage.getByRole('button', { name: 'Увійти' }).click();
  69  |     await freshGet;
  70  | 
  71  |     await freshPage.getByRole('button', { name: /Назва ресурсу А/i }).click();
  72  |     await expect(freshPage.getByTestId('saved-note')).toHaveText(targetNote);
  73  |   } finally {
  74  |     await freshContext.close();
  75  |   }
  76  | });
  77  | 
  78  | test('негативний сценарій: відхилення некоректного введення без PUT та збереження попереднього запису', async ({ page, browser }) => {
  79  |   const accessCode = getAccessCode();
  80  |   const validNote = 'Попередня примітка E2E';
  81  | 
  82  |   await page.goto('/');
  83  | 
  84  |   // 1. Вхід
> 85  |   const getInitialState = page.waitForResponse(
      |                                ^ Error: page.waitForResponse: Test timeout of 30000ms exceeded.
  86  |     (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
  87  |   );
  88  |   await page.getByLabel('Код доступу').fill(accessCode);
  89  |   await page.getByRole('button', { name: 'Увійти' }).click();
  90  |   await getInitialState;
  91  | 
  92  |   // 2. Вибір ресурсу B і підготовка валідної попередньої примітки
  93  |   await page.getByRole('button', { name: /Назва ресурсу B/i }).click();
  94  | 
  95  |   const savedNote = page.getByTestId('saved-note');
  96  |   const currentText = (await savedNote.textContent())?.trim() ?? '';
  97  |   if (currentText !== validNote) {
  98  |     const putSetup = page.waitForResponse(
  99  |       (res) => res.url().includes(API_PATH) && res.request().method() === 'PUT' && res.status() === 200
  100 |     );
  101 |     await page.getByLabel('Примітка').fill(validNote);
  102 |     await page.getByRole('button', { name: 'Зберегти' }).click();
  103 |     await putSetup;
  104 |     await expect(page.getByText('Синхронізовано')).toBeVisible();
  105 |   }
  106 | 
  107 |   // 3. Лічильник PUT-запитів перед некоректним введенням
  108 |   let putRequestsCount = 0;
  109 |   page.on('request', (req) => {
  110 |     if (req.url().includes(API_PATH) && req.method() === 'PUT') {
  111 |       putRequestsCount += 1;
  112 |     }
  113 |   });
  114 | 
  115 |   // 4. Спроба зберегти некоректний (порожній/пробільний) текст
  116 |   await page.getByLabel('Примітка').fill('   ');
  117 |   await page.getByRole('button', { name: 'Зберегти' }).click();
  118 |   await expect(page.getByText(/порожн|символ|помилк/i)).toBeVisible();
  119 | 
  120 |   // 5. Перевірка в чистому контексті
  121 |   const freshContext = await browser.newContext();
  122 |   try {
  123 |     const freshPage = await freshContext.newPage();
  124 |     await freshPage.goto('http://127.0.0.1:8098');
  125 | 
  126 |     const freshGet = freshPage.waitForResponse(
  127 |       (res) => res.url().includes(API_PATH) && res.request().method() === 'GET' && res.status() === 200
  128 |     );
  129 |     await freshPage.getByLabel('Код доступу').fill(accessCode);
  130 |     await freshPage.getByRole('button', { name: 'Увійти' }).click();
  131 |     await freshGet;
  132 | 
  133 |     await freshPage.getByRole('button', { name: /Назва ресурсу B/i }).click();
  134 |     await expect(freshPage.getByTestId('saved-note')).toHaveText(validNote);
  135 |     expect(putRequestsCount).toBe(0);
  136 |   } finally {
  137 |     await freshContext.close();
  138 |   }
  139 | });
  140 | 
```