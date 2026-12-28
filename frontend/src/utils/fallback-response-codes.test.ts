import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FALLBACK_RESPONSE_CODE_CLASSES,
  isValidFallbackResponseCode,
  normalizeFallbackResponseCode,
  normalizeFallbackResponseCodes,
} from './fallback-response-codes.ts';

test('normalizes whitespace around an exact code', () => {
  assert.equal(normalizeFallbackResponseCode(' 404 '), '404');
});

test('normalizes the case of a category code', () => {
  assert.equal(normalizeFallbackResponseCode('4XX'), '4xx');
});

test('leaves an exact code unchanged', () => {
  assert.equal(normalizeFallbackResponseCode('404'), '404');
});

test('treats a missing value as an empty code', () => {
  assert.equal(normalizeFallbackResponseCode(null), '');
  assert.equal(normalizeFallbackResponseCode(undefined), '');
});

test('accepts both categories', () => {
  assert.equal(isValidFallbackResponseCode('4xx'), true);
  assert.equal(isValidFallbackResponseCode('5xx'), true);
});

test('accepts the exact code boundaries', () => {
  assert.equal(isValidFallbackResponseCode('400'), true);
  assert.equal(isValidFallbackResponseCode('599'), true);
});

test('rejects codes outside the exact range', () => {
  assert.equal(isValidFallbackResponseCode('600'), false);
  assert.equal(isValidFallbackResponseCode('399'), false);
});

test('rejects malformed codes', () => {
  assert.equal(isValidFallbackResponseCode('abc'), false);
  assert.equal(isValidFallbackResponseCode('40x'), false);
  assert.equal(isValidFallbackResponseCode('4'), false);
  assert.equal(isValidFallbackResponseCode('99'), false);
  assert.equal(isValidFallbackResponseCode('3xx'), false);
  assert.equal(isValidFallbackResponseCode(''), false);
});

test('deduplicates after normalization', () => {
  assert.deepEqual(normalizeFallbackResponseCodes(['4xx', '4XX', ' 404 ', '404']), ['4xx', '404']);
});

test('keeps invalid values so the form can report them', () => {
  assert.deepEqual(normalizeFallbackResponseCodes(['4xx', '600']), ['4xx', '600']);
});

test('exposes the two supported categories', () => {
  assert.deepEqual(FALLBACK_RESPONSE_CODE_CLASSES, ['4xx', '5xx']);
});
