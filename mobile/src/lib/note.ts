export const MAX_NOTE_LENGTH = 120;

// Єдине правило примітки: trim, довжина 1–120.
// Кидає Error зі зрозумілим текстом, інакше повертає очищений рядок.
export function validateNote(text: string): string {
  const cleaned = text.trim();
  if (cleaned.length === 0) {
    throw new Error('Введіть текст примітки.');
  }
  if (cleaned.length > MAX_NOTE_LENGTH) {
    throw new Error(
      'Примітка задовга: скоротіть текст до ' + MAX_NOTE_LENGTH + ' символів.'
    );
  }
  return cleaned;
}
