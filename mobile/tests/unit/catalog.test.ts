import { describe, expect, test } from '@jest/globals';
import { parseResources } from '../../src/lib/catalog';

test('повторний id відхиляється', () => {
  const data = [
    { id: 1, title: 'Перший', minutes: 10 },
    { id: 1, title: 'Другий', minutes: 20 },
  ];
  expect(() => parseResources(data)).toThrow('Повторний id');
});

test('назва очищується від крайніх пробілів', () => {
  const result = parseResources([{ id: 5, title: '  Цикли  ', minutes: 15 }]);
  expect(result[0].title).toBe('Цикли');
});
