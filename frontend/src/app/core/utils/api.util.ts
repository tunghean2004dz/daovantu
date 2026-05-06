import { HttpErrorResponse } from '@angular/common/http';

interface ErrorContainer {
  message?: unknown;
  error?: unknown;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const candidate = extractMessage(error.error) ?? extractMessage(error) ?? error.message;
    return candidate?.trim() ? candidate : fallback;
  }

  if (error instanceof Error) {
    return error.message.trim() ? error.message : fallback;
  }

  const candidate = extractMessage(error);
  return candidate?.trim() ? candidate : fallback;
}

export function toNullableString(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function toArrayValue(value: string[] | string | null | undefined): string[] {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    return [value];
  }

  return [];
}

export function toIsoDateTimeValue(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  if (!normalized) {
    return null;
  }

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString();
}

export function toDateTimeLocalValue(value: string | null | undefined): string {
  if (!value) {
    return '';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return parsed.toISOString().slice(0, 16);
}

function extractMessage(value: unknown): string | null {
  if (typeof value === 'string') {
    return value;
  }

  if (!value || typeof value !== 'object') {
    return null;
  }

  const container = value as ErrorContainer;
  if (typeof container.message === 'string') {
    return container.message;
  }

  return extractMessage(container.error);
}
