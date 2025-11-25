import React, { useState, useEffect, useRef } from 'react';
import { Book, ChevronRight, Volume2, Mic, Sparkles, Save, RotateCcw, MessageCircle, X, Layers, ArrowRight } from 'lucide-react';
import { LANGUAGES } from './constants';
import { DictionaryEntry, AppState, UserSettings, ChatMessage, Flashcard } from './types';
import * as GeminiService from './services/geminiService';

// --- Sub-Components ---

const Loader = ({ text }: { text: string }) => (
  <div className="flex flex-col items-center justify-center p-8 space-y-4">
    <div className="w-12 h-12 border-4 border-pop-yellow border-t-pop-orange rounded-full animate-spin"></div>
    <p className="text-pop-dark font-medium animate-pulse">{text}</p>
  </div>
);

// --- Main App Component ---

const App = () => {
  // State
  const [appState, setAppState] = useState<AppState>(AppState.ONBOARDING);
  const [settings, setSettings] = useState<UserSettings>({ nativeLang: LANGUAGES[1], targetLang: LANGUAGES[0] });
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentEntry, setCurrentEntry] = useState<DictionaryEntry | null>(null);
  const [notebook, setNotebook] = useState<DictionaryEntry[]>([]);
  
  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatSessionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Story State
  const [storyData, setStoryData] = useState<{ title: string, story: string, translation: string } | null>(null);
  const [isStoryLoading, setIsStoryLoading] = useState(false);

  // Flashcard State
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // --- Actions ---

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setAppState(AppState.RESULT);
    setIsChatOpen(false);
    setStoryData(null);
    setCurrentEntry(null);

    try {
      // Parallel execution for speed
      const [textData, imageUrl] = await Promise.all([
        GeminiService.lookupWord(query, settings.nativeLang, settings.targetLang),
        GeminiService.generateWordImage(query)
      ]);

      const newEntry: DictionaryEntry = {
        id: Date.now().toString(),
        word: query,
        definition: textData.definition || '',
        examples: textData.examples || [],
        usageNote: textData.usageNote || '',
        pronunciation: textData.pronunciation,
        imageUrl: imageUrl, // might be undefined
        timestamp: Date.now()
      };

      setCurrentEntry(newEntry);
      
      // Initialize Chat Session
      chatSessionRef.current = GeminiService.createChatSession(
        newEntry.word, 
        newEntry.definition, 
        settings.targetLang.name
      );
      setChatMessages([{ role: 'model', text: `Hi! I'm ready to answer any questions about "${newEntry.word}".` }]);

    } catch (error) {
      alert("Oops! Something went wrong. Please try again.");
      setAppState(AppState.SEARCH);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAudio = (text: string) => {
    GeminiService.playTTS(text, settings.targetLang.voiceName);
  };

  const saveToNotebook = () => {
    if (currentEntry && !notebook.find(n => n.word === currentEntry.word)) {
      setNotebook([currentEntry, ...notebook]);
    }
  };

  const handleChatSend = async () => {
    if (!chatInput.trim() || !chatSessionRef.current) return;
    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const result = await chatSessionRef.current.sendMessage({ message: userMsg });
      setChatMessages(prev => [...prev, { role: 'model', text: result.text }]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsChatLoading(false);
    }
  };

  const generateStory = async () => {
    if (notebook.length < 2) {
      alert("Save at least 2 words to generate a story!");
      return;
    }
    setIsStoryLoading(true);
    try {
      const words = notebook.map(n => n.word).slice(0, 5); // Limit to last 5 words for relevance
      const data = await GeminiService.generateStoryFromWords(words, settings.nativeLang, settings.targetLang);
      setStoryData(data);
    } catch (e) {
      alert("Failed to create story.");
    } finally {
      setIsStoryLoading(false);
    }
  };

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatOpen]);


  // --- Render Views ---

  if (appState === AppState.ONBOARDING) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-10 left-10 text-6xl">🌍</div>
          <div className="absolute bottom-20 right-10 text-6xl">📚</div>
          <div className="absolute top-1/2 left-1/4 text-6xl">✨</div>
        </div>
        
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pop-orange to-pop-yellow mb-2">
          LingoPop
        </h1>
        <p className="text-gray-500 mb-10 text-lg">Your AI Language Bestie</p>

        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 p-8 space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">My Native Language</label>
            <select 
              className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-pop-teal outline-none appearance-none"
              value={settings.nativeLang.code}
              onChange={(e) => setSettings({...settings, nativeLang: LANGUAGES.find(l => l.code === e.target.value)!})}
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.flag} {l.name}</option>)}
            </select>
          </div>

          <div className="flex justify-center">
            <div className="bg-gray-100 p-2 rounded-full">
              <ArrowRight className="text-gray-400" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">I Want To Learn</label>
            <select 
              className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-pop-orange outline-none appearance-none"
              value={settings.targetLang.code}
              onChange={(e) => setSettings({...settings, targetLang: LANGUAGES.find(l => l.code === e.target.value)!})}
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.flag} {l.name}</option>)}
            </select>
          </div>

          <button 
            onClick={() => setAppState(AppState.SEARCH)}
            className="w-full bg-pop-dark text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transition-transform transform hover:-translate-y-1 active:translate-y-0 mt-4"
          >
            Start Exploring
          </button>
        </div>
      </div>
    );
  }

  const Header = () => (
    <div className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md z-40 px-4 py-3 flex justify-between items-center shadow-sm max-w-lg mx-auto w-full">
      <div className="font-extrabold text-xl text-pop-orange flex items-center gap-1 cursor-pointer" onClick={() => setAppState(AppState.SEARCH)}>
        <Sparkles size={20} className="text-pop-yellow" fill="currentColor"/> LingoPop
      </div>
      <div className="flex gap-3">
        <button onClick={() => setAppState(AppState.SEARCH)} className={`p-2 rounded-full ${appState === AppState.SEARCH || appState === AppState.RESULT ? 'bg-gray-100 text-pop-dark' : 'text-gray-400'}`}>
          <Mic size={20} />
        </button>
        <button onClick={() => setAppState(AppState.NOTEBOOK)} className={`p-2 rounded-full ${appState === AppState.NOTEBOOK ? 'bg-gray-100 text-pop-dark' : 'text-gray-400'}`}>
          <Book size={20} />
        </button>
        <button onClick={() => setAppState(AppState.FLASHCARDS)} className={`p-2 rounded-full ${appState === AppState.FLASHCARDS ? 'bg-gray-100 text-pop-dark' : 'text-gray-400'}`}>
          <Layers size={20} />
        </button>
      </div>
    </div>
  );

  const Container = ({ children, className = "" }: { children?: React.ReactNode, className?: string }) => (
    <div className={`max-w-lg mx-auto min-h-screen bg-gray-50 pt-20 pb-24 ${className}`}>
      {children}
    </div>
  );

  // --- Search View ---
  if (appState === AppState.SEARCH) {
    return (
      <>
        <Header />
        <Container className="flex flex-col justify-center px-6">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-pop-dark mb-2">What's on your mind?</h2>
            <p className="text-gray-500">Translate words, phrases, or whole sentences.</p>
          </div>
          
          <div className="relative">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Type in ${settings.targetLang.name} or ${settings.nativeLang.name}...`}
              className="w-full p-6 h-40 rounded-3xl border-2 border-gray-100 shadow-sm focus:border-pop-teal focus:ring-0 text-xl resize-none outline-none"
            />
            <button 
              onClick={handleSearch}
              className="absolute bottom-4 right-4 bg-pop-teal text-white p-3 rounded-full shadow-lg hover:bg-blue-500 transition-colors"
            >
              <ArrowRight size={24} />
            </button>
          </div>
          
          <div className="mt-8 flex flex-wrap gap-2 justify-center">
            {['Apple', 'Serendipity', 'How are you?', 'Delicious'].map(tag => (
              <span key={tag} onClick={() => { setQuery(tag); }} className="px-4 py-2 bg-white rounded-full text-sm text-gray-600 border border-gray-100 shadow-sm cursor-pointer hover:bg-gray-50">
                {tag}
              </span>
            ))}
          </div>
        </Container>
      </>
    );
  }

  // --- Result View ---
  if (appState === AppState.RESULT) {
    return (
      <>
        <Header />
        <Container className="px-4">
          {isLoading ? (
            <Loader text="Cooking up explanations..." />
          ) : currentEntry ? (
            <div className="space-y-6 pb-20">
              {/* Main Card */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative">
                <button 
                  onClick={saveToNotebook} 
                  className={`absolute top-4 right-4 z-10 p-2 rounded-full backdrop-blur-md ${notebook.find(n => n.word === currentEntry.word) ? 'bg-pop-yellow text-white' : 'bg-black/5 text-gray-500'}`}
                >
                  <Save size={20} fill={notebook.find(n => n.word === currentEntry.word) ? "currentColor" : "none"} />
                </button>

                {currentEntry.imageUrl && (
                  <div className="w-full h-56 bg-gray-100 relative">
                    <img src={currentEntry.imageUrl} alt={currentEntry.word} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  </div>
                )}
                
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-4xl font-extrabold text-pop-dark">{currentEntry.word}</h1>
                    <button onClick={() => handlePlayAudio(currentEntry.word)} className="p-2 bg-pop-teal/10 text-pop-teal rounded-full hover:bg-pop-teal/20">
                      <Volume2 size={20} />
                    </button>
                  </div>
                  {currentEntry.pronunciation && (
                    <p className="text-gray-400 text-sm font-mono mb-4">{currentEntry.pronunciation}</p>
                  )}
                  <p className="text-xl text-gray-700 font-medium leading-relaxed">
                    {currentEntry.definition}
                  </p>
                </div>
              </div>

              {/* Chatty Usage Note */}
              <div className="bg-gradient-to-br from-pop-yellow to-orange-300 p-6 rounded-3xl shadow-sm text-pop-dark relative overflow-hidden">
                <div className="absolute top-0 right-0 opacity-10 transform translate-x-4 -translate-y-4">
                  <MessageCircle size={100} />
                </div>
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                  <span className="text-2xl">💡</span> Quick Vibe Check
                </h3>
                <p className="font-medium text-gray-900/80 leading-snug">
                  {currentEntry.usageNote}
                </p>
              </div>

              {/* Examples */}
              <div className="space-y-3">
                <h3 className="font-bold text-gray-400 text-sm uppercase tracking-wider px-2">Examples</h3>
                {currentEntry.examples.map((ex, i) => (
                  <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex gap-4 items-start">
                    <div className="flex-1">
                      <p className="text-pop-dark text-lg font-medium mb-1">{ex.target}</p>
                      <p className="text-gray-500 text-sm">{ex.native}</p>
                    </div>
                    <button onClick={() => handlePlayAudio(ex.target)} className="text-gray-400 hover:text-pop-teal mt-1">
                      <Volume2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
             <div className="text-center mt-20 text-gray-400">Nothing found.</div>
          )}

          {/* Floating Chat Button */}
          {!isChatOpen && currentEntry && (
            <button 
              onClick={() => setIsChatOpen(true)}
              className="fixed bottom-6 right-6 bg-pop-dark text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2 font-bold animate-bounce z-50"
            >
              <MessageCircle size={20} /> Ask AI
            </button>
          )}

          {/* Chat Sheet */}
          {isChatOpen && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center pointer-events-none">
              <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={() => setIsChatOpen(false)} />
              <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl h-[80vh] sm:h-[600px] flex flex-col pointer-events-auto shadow-2xl transform transition-transform duration-300">
                 <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-3xl">
                    <h3 className="font-bold text-pop-dark">Chat about "{currentEntry?.word}"</h3>
                    <button onClick={() => setIsChatOpen(false)} className="p-2 bg-gray-200 rounded-full text-gray-600"><X size={18}/></button>
                 </div>
                 <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 no-scrollbar">
                    {chatMessages.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-pop-teal text-white rounded-br-none' : 'bg-white border border-gray-200 text-gray-700 rounded-bl-none'}`}>
                          {msg.text}
                        </div>
                      </div>
                    ))}
                    {isChatLoading && (
                      <div className="flex justify-start">
                         <div className="bg-white border border-gray-200 p-3 rounded-2xl rounded-bl-none text-gray-400 text-xs">AI is typing...</div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                 </div>
                 <div className="p-4 border-t bg-white">
                    <div className="flex gap-2">
                      <input 
                        value={chatInput} 
                        onChange={(e) => setChatInput(e.target.value)} 
                        onKeyDown={(e) => e.key === 'Enter' && handleChatSend()}
                        placeholder="Ask a question..." 
                        className="flex-1 bg-gray-100 rounded-full px-4 py-3 outline-none focus:ring-2 focus:ring-pop-teal"
                      />
                      <button onClick={handleChatSend} className="bg-pop-dark text-white p-3 rounded-full"><ArrowRight size={20}/></button>
                    </div>
                 </div>
              </div>
            </div>
          )}
        </Container>
      </>
    );
  }

  // --- Notebook View ---
  if (appState === AppState.NOTEBOOK) {
    return (
      <>
        <Header />
        <Container className="px-4">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-pop-dark">My Words</h2>
            <button 
              onClick={generateStory} 
              disabled={isStoryLoading}
              className="px-4 py-2 bg-gradient-to-r from-pop-purple to-teal-400 text-white font-bold rounded-full text-sm shadow-md flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              {isStoryLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/> : <Sparkles size={16}/>}
              Weave Story
            </button>
          </div>

          {/* Story Result */}
          {storyData && (
            <div className="mb-8 bg-white rounded-3xl p-6 border-2 border-pop-purple/20 shadow-lg relative overflow-hidden">
               <button onClick={() => setStoryData(null)} className="absolute top-2 right-2 p-1 bg-gray-100 rounded-full text-gray-400"><X size={16}/></button>
               <h3 className="font-bold text-xl text-pop-purple mb-2">{storyData.title}</h3>
               <p className="text-gray-800 text-lg leading-relaxed mb-4">{storyData.story}</p>
               <div className="border-t border-gray-100 pt-3">
                 <p className="text-gray-500 text-sm italic">{storyData.translation}</p>
               </div>
               <button onClick={() => handlePlayAudio(storyData.story)} className="mt-3 text-pop-purple font-bold flex items-center gap-2 text-sm"><Volume2 size={16}/> Listen</button>
            </div>
          )}

          {notebook.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <Book size={48} className="mx-auto mb-4 opacity-20" />
              <p>Your notebook is empty.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {notebook.map((entry) => (
                <div key={entry.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group">
                  <div onClick={() => { setCurrentEntry(entry); setAppState(AppState.RESULT); }} className="cursor-pointer">
                    <p className="font-bold text-lg text-pop-dark">{entry.word}</p>
                    <p className="text-gray-500 text-sm truncate max-w-[200px]">{entry.definition}</p>
                  </div>
                  <button onClick={() => handlePlayAudio(entry.word)} className="p-2 text-gray-300 hover:text-pop-teal">
                    <Volume2 size={20} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Container>
      </>
    );
  }

  // --- Flashcard View ---
  if (appState === AppState.FLASHCARDS) {
    if (notebook.length === 0) {
       return (
         <>
           <Header />
           <Container className="flex items-center justify-center">
             <div className="text-center text-gray-400">Save words to start learning!</div>
           </Container>
         </>
       );
    }
    
    const card = notebook[flashcardIndex];

    return (
      <>
        <Header />
        <Container className="flex flex-col items-center justify-center px-6">
           <div className="w-full max-w-sm h-96 relative perspective-1000 cursor-pointer group" onClick={() => setIsFlipped(!isFlipped)}>
              <div className={`w-full h-full relative transform-style-3d transition-transform duration-500 shadow-2xl rounded-3xl ${isFlipped ? 'rotate-y-180' : ''}`}>
                 
                 {/* Front */}
                 <div className="absolute w-full h-full bg-white rounded-3xl p-8 flex flex-col items-center justify-center backface-hidden border-2 border-gray-100">
                    {card.imageUrl && (
                      <div className="w-32 h-32 mb-6 rounded-full overflow-hidden border-4 border-pop-yellow">
                        <img src={card.imageUrl} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <h2 className="text-4xl font-extrabold text-pop-dark">{card.word}</h2>
                    <p className="text-gray-400 mt-4 text-sm font-semibold uppercase tracking-widest">Tap to flip</p>
                 </div>

                 {/* Back */}
                 <div className="absolute w-full h-full bg-gradient-to-br from-pop-teal to-blue-600 rounded-3xl p-8 flex flex-col items-center justify-center backface-hidden rotate-y-180 text-white">
                    <h3 className="text-xl font-bold mb-4 text-center">{card.definition}</h3>
                    <p className="text-center text-white/80 italic">"{card.examples[0]?.target}"</p>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handlePlayAudio(card.word); }} 
                      className="mt-8 p-3 bg-white/20 rounded-full hover:bg-white/30 backdrop-blur-sm"
                    >
                      <Volume2 size={24} />
                    </button>
                 </div>
              </div>
           </div>

           {/* Controls */}
           <div className="mt-10 flex gap-6 items-center">
              <button 
                onClick={() => { setIsFlipped(false); setFlashcardIndex((i) => (i - 1 + notebook.length) % notebook.length); }} 
                className="p-4 bg-white text-gray-400 rounded-full shadow-md hover:bg-gray-50"
              >
                 <RotateCcw size={24} className="transform -scale-x-100" />
              </button>
              <div className="font-bold text-gray-400">{flashcardIndex + 1} / {notebook.length}</div>
              <button 
                onClick={() => { setIsFlipped(false); setFlashcardIndex((i) => (i + 1) % notebook.length); }} 
                className="p-4 bg-pop-dark text-white rounded-full shadow-xl hover:bg-gray-800"
              >
                 <ChevronRight size={28} />
              </button>
           </div>
        </Container>
      </>
    );
  }

  return null;
}

export default App;