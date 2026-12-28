import { afterEach, beforeEach, vi } from "vitest";

// Loan changes schedule a delivery. With fake timers it only runs when a test asks for it.
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
