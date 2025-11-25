import { Language } from './types';

export const LANGUAGES: Language[] = [
  { code: 'en', name: 'English', flag: '🇺🇸', voiceName: 'Puck' },
  { code: 'zh', name: '中文 (Chinese)', flag: '🇨🇳', voiceName: 'Kore' }, // Fallback voice
  { code: 'es', name: 'Español', flag: '🇪🇸', voiceName: 'Kore' },
  { code: 'fr', name: 'Français', flag: '🇫🇷', voiceName: 'Kore' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪', voiceName: 'Kore' },
  { code: 'ja', name: '日本語 (Japanese)', flag: '🇯🇵', voiceName: 'Kore' },
  { code: 'ko', name: '한국어 (Korean)', flag: '🇰🇷', voiceName: 'Kore' },
  { code: 'pt', name: 'Português', flag: '🇧🇷', voiceName: 'Kore' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺', voiceName: 'Kore' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹', voiceName: 'Kore' },
];

export const MOCK_IMAGE_PLACEHOLDER = "https://picsum.photos/400/400";
