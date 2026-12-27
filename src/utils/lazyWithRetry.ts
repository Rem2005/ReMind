// src/utils/lazyWithRetry.ts
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type LazyPageComponent = ComponentType<Record<string, never>>;

export function lazyWithRetry(
  importer: () => Promise<{ default: LazyPageComponent }>
): LazyExoticComponent<LazyPageComponent> {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstError) {
      try {
        return await importer();
      } catch {
        throw firstError;
      }
    }
  });
}
