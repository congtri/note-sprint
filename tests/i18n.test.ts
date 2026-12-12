import { describe, expect, it } from 'vitest';
import { isLanguage } from '../src/i18n/language';
import { MESSAGES, translate, translatePlural } from '../src/i18n/messages';

describe('language selection', () => {
  it('accepts supported languages only', () => {
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('vi')).toBe(true);
    expect(isLanguage('fr')).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
  });
});

describe('message catalogue', () => {
  it('has a Vietnamese translation for every English key', () => {
    const englishKeys = Object.keys(MESSAGES.en).sort();
    const vietnameseKeys = Object.keys(MESSAGES.vi).sort();
    expect(vietnameseKeys).toEqual(englishKeys);
    for (const key of vietnameseKeys) {
      expect(MESSAGES.vi[key as keyof typeof MESSAGES.vi].trim().length).toBeGreaterThan(0);
    }
  });

  it('interpolates variables', () => {
    expect(translate('en', 'summary.clefYouAnswered', { clef: 'Treble clef', answer: 'E' })).toBe(
      'Treble clef · you answered E',
    );
    expect(translate('vi', 'session.correctAnswer', { note: 'E4' })).toBe('Đáp án đúng: E4.');
  });

  it('selects singular and plural forms', () => {
    expect(translatePlural('en', 'practice.sessions', 1)).toBe('1 session');
    expect(translatePlural('en', 'practice.sessions', 3)).toBe('3 sessions');
    expect(translatePlural('vi', 'practice.sessions', 3)).toBe('3 phiên');
    expect(translatePlural('en', 'practice.todaySummary', 3, { accuracy: 80 })).toBe(
      '3 questions · 80% correct',
    );
  });
});
