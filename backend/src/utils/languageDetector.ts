import { franc } from 'franc-min';

export interface DetectedLanguage {
  code: string;
  name: string;
  confidence: number;
}

const SUPPORTED_LANGUAGES = {
  eng: { code: 'en', name: 'English' },
  ara: { code: 'ar', name: 'Arabic' },
  urd: { code: 'ur', name: 'Urdu' },
  fra: { code: 'fr', name: 'French' },
  spa: { code: 'es', name: 'Spanish' },
};

export const detectLanguage = (text: string): DetectedLanguage => {
  // Remove emojis and special characters for better detection
  const cleanText = text.replace(/[^\p{L}\p{N}\s]/gu, '');

  if (cleanText.length < 3) {
    return { code: 'en', name: 'English', confidence: 0.5 };
  }

  // Use franc for language detection
  const detected = franc(cleanText, { minLength: 3 });

  // Map to supported languages
  const language = SUPPORTED_LANGUAGES[detected as keyof typeof SUPPORTED_LANGUAGES];

  if (language) {
    return { ...language, confidence: 0.9 };
  }

  // Default to English
  return { code: 'en', name: 'English', confidence: 0.5 };
};

export const getSupportedLanguages = () => {
  return Object.values(SUPPORTED_LANGUAGES);
};