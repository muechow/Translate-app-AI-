import { GoogleGenAI, Type, Modality } from "@google/genai";
import { DictionaryEntry, Language } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

/**
 * Generates the dictionary entry text data (Definition, Examples, Usage).
 */
export const lookupWord = async (
  text: string,
  nativeLang: Language,
  targetLang: Language
): Promise<Partial<DictionaryEntry>> => {
  
  const prompt = `
    Analyze the text "${text}". The user's native language is ${nativeLang.name} and target language is ${targetLang.name}.
    Provide a JSON response with:
    1. "definition": A clear explanation in ${nativeLang.name}.
    2. "examples": An array of 2 objects, each having "target" (sentence in ${targetLang.name}) and "native" (translation in ${nativeLang.name}).
    3. "usageNote": A fun, chatty, short paragraph (max 60 words) in ${nativeLang.name} explaining the vibe, cultural context, or common confusion. NOT textbook style. Talk like a friend.
    4. "pronunciation": IPA or simple phonetic guide if applicable.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            definition: { type: Type.STRING },
            examples: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  target: { type: Type.STRING },
                  native: { type: Type.STRING },
                }
              }
            },
            usageNote: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No data returned");
  } catch (error) {
    console.error("Lookup failed", error);
    throw error;
  }
};

/**
 * Generates an illustrative image for the word.
 */
export const generateWordImage = async (word: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Using flash-image as per instructions for general tasks
      contents: {
        parts: [{ text: `A vibrant, simple, colorful, flat-design vector illustration representing the concept of: "${word}". Minimalist background.` }]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return undefined;
  } catch (error) {
    console.error("Image gen failed", error);
    return undefined;
  }
};

/**
 * Audio decoding and playback helper.
 */
let audioContext: AudioContext | null = null;

const decodeAudio = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

export const playTTS = async (text: string, voiceName: string = 'Kore') => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  // Resume context if suspended (browser autoplay policy)
  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return;

    const audioBytes = decodeAudio(base64Audio);
    
    // Decode Audio Data
    // Note: The API returns raw PCM in a wrapper that standard decodeAudioData handles or raw.
    // The instructions say "raw PCM". However, the example uses decodeAudioData on the *decoded base64*.
    // Let's follow the standard Web Audio API flow from the prompt example.
    
    const audioBuffer = await audioContext.decodeAudioData(audioBytes.buffer);
    
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();

  } catch (error) {
    console.error("TTS failed", error);
  }
};

/**
 * Generates a story from a list of words.
 */
export const generateStoryFromWords = async (words: string[], nativeLang: Language, targetLang: Language): Promise<{ title: string, story: string, translation: string }> => {
  const wordList = words.join(', ');
  const prompt = `
    Write a short, funny, and creative story (max 150 words) in ${targetLang.name} using strictly the following words/phrases: [${wordList}].
    Then provide a translation in ${nativeLang.name}.
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          story: { type: Type.STRING },
          translation: { type: Type.STRING }
        }
      }
    }
  });

  if (response.text) return JSON.parse(response.text);
  throw new Error("Story generation failed");
};

/**
 * Chat with the context of a word.
 */
export const createChatSession = (word: string, context: string, targetLang: string) => {
   return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: `You are a helpful language tutor. The user is asking about the word/phrase "${word}" in ${targetLang}. 
      The dictionary definition provided was: "${context}".
      Answer specific questions about this word. Keep answers concise, helpful, and friendly.`
    }
  });
};
