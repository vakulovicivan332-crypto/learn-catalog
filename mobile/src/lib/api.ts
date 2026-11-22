import { parseResources } from './catalog';
import type { Resource } from '../types';

export async function loadCatalog(
  url: string,
  studentCode: string,
  timeoutMs = 8000
): Promise<Resource[]> {
  if (!studentCode.trim()) {
    throw new Error('Введіть індивідуальний код.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'X-Student-Code': studentCode.trim() },
    });
    if (response.status === 401) {
      throw new Error('HTTP 401: код неправильний або недійсний');
    }
    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }
    const value: unknown = await response.json();
    return parseResources(value);
  } catch (cause) {
    if (controller.signal.aborted) {
      throw new Error('Тайм-аут: сервер не відповів за ' + timeoutMs + ' мс');
    }
    throw cause;
  } finally {
    clearTimeout(timer);
  }
}