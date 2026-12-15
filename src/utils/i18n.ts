import { SupportedLanguage } from '../types';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  status: 'active' | 'planned';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', status: 'active' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', status: 'planned' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', status: 'planned' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', status: 'planned' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', status: 'planned' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', status: 'planned' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', status: 'planned' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', status: 'planned' },
];

/**
 * Lightweight dictionary foundation for future Indian language packs.
 * Defaults to English while keeping keys structured for clean localization expansion.
 */
const EN_STRINGS = {
  tagline: 'One Book. Many Readers. Endless Possibilities.',
  centralMessage: "Don't let a good book sit unused. Pass the knowledge forward.",
  heroTitle: 'Every Book Deserves Another Reader.',
  heroSubtitle:
    'Discover, borrow, donate, and exchange books with readers across your community. Share knowledge and make learning accessible to everyone.',
} as const;

export function t(key: keyof typeof EN_STRINGS): string {
  return EN_STRINGS[key];
}
