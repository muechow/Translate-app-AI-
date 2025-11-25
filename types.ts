export interface Language {
  code: string;
  name: string;
  flag: string;
  voiceName: string; // Internal mapping for TTS
}

export interface Example {
  target: string;
  native: string;
}

export interface DictionaryEntry {
  id: string; // Unique ID for notebook
  word: string;
  definition: string;
  pronunciation?: string; // Phonetic if available
  examples: Example[];
  usageNote: string; // The "chatty" explanation
  imageUrl?: string; // Generated image URL (base64)
  timestamp: number;
}

export interface Flashcard {
  front: {
    word: string;
    imageUrl?: string;
  };
  back: {
    definition: string;
    example: string;
  };
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export enum AppState {
  ONBOARDING = 'ONBOARDING',
  SEARCH = 'SEARCH',
  RESULT = 'RESULT',
  NOTEBOOK = 'NOTEBOOK',
  FLASHCARDS = 'FLASHCARDS',
  STORY_MODE = 'STORY_MODE'
}

export interface UserSettings {
  nativeLang: Language;
  targetLang: Language;
}
