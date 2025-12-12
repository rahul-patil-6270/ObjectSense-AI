import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { ScanResult, ChatMessage } from '../types';

interface ChatWidgetProps {
  isFullPage: boolean;
  lastResult: ScanResult | null;
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({ isFullPage, lastResult }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize with a welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: 'init',
        role: 'model',
        text: 'Hello! I am your scientific assistant. Scan an object, then ask me detailed questions about its composition, safety, or uses.',
        timestamp: Date.now()
      }]);
    }
  }, []);

  // Scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, selectedImage]);

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || loading) return;
    
    const userMsg: ChatMessage = { 
        id: Date.now().toString(), 
        role: 'user', 
        text: input, 
        image: selectedImage || undefined,
        timestamp: Date.now() 
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    const imageToSend = selectedImage;
    setSelectedImage(null); // Clear preview immediately
    setLoading(true);

    try {
      // Pass history EXCLUDING the message we just added locally, as we want to send it now as the "new" message
      // The wrapper expects `history` to be the past context. 
      const historyForService = messages; // Previous messages (current state before update)
      const responseText = await geminiService.chatWithAssistant(userMsg.text, imageToSend, lastResult || undefined, historyForService);
      
      const aiMsg: ChatMessage = { 
        id: (Date.now() + 1).toString(), 
        role: 'model', 
        text: responseText, 
        timestamp: Date.now() 
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { 
          id: Date.now().toString(), 
          role: 'model', 
          text: "Sorry, I encountered an error. Please try again.", 
          timestamp: Date.now() 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSend();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
              if (ev.target?.result) {
                  setSelectedImage(ev.target.result as string);
              }
          };
          reader.readAsDataURL(file);
      }
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Render content logic helper
  const renderContent = () => (
     <div className="flex flex-col h-full relative">
         <div ref={scrollRef} className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar pb-4 relative z-10">
            {messages.map(msg => (
               <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                     msg.role === 'user' 
                     ? 'bg-gradient-to-br from-[#0b2b3d] to-[#071428] text-white rounded-tr-none border border-white/5' 
                     : 'bg-white/5 text-gray-200 rounded-tl-none border border-white/5'
                  }`}>
                     {msg.image && (
                         <div className="mb-3 rounded-lg overflow-hidden border border-white/10">
                             <img src={msg.image} alt="User upload" className="max-w-full h-auto max-h-[200px] object-cover" />
                         </div>
                     )}
                     <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
               </div>
            ))}
            {loading && (
               <div className="flex justify-start">
                  <div className="bg-white/5 rounded-2xl rounded-tl-none p-4 flex gap-2">
                     <div className="w-2 h-2 bg-muted rounded-full animate-bounce" />
                     <div className="w-2 h-2 bg-muted rounded-full animate-bounce delay-100" />
                     <div className="w-2 h-2 bg-muted rounded-full animate-bounce delay-200" />
                  </div>
               </div>
            )}
         </div>
         
         {/* Input Area */}
         <div className="mt-4 flex flex-col gap-2 shrink-0 relative z-30">
            {selectedImage && (
                <div className="relative inline-block w-20 h-20 rounded-lg overflow-hidden border border-accent/50 animate-fade-in-up bg-black">
                    <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                        onClick={() => setSelectedImage(null)}
                        className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-red-500/80 transition-colors"
                    >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
                    </button>
                </div>
            )}
            
            <div className="flex gap-2 items-center">
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileSelect}
                />
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 rounded-xl bg-white/5 text-muted hover:text-accent hover:bg-white/10 transition-colors border border-white/5"
                    title="Upload image"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                    </svg>
                </button>
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder={lastResult ? `Ask about the ${lastResult.object_identified}...` : "Ask a question..."}
                    className="flex-1 bg-background border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-accent outline-none text-text"
                />
                <button 
                    onClick={handleSend}
                    disabled={loading || (!input.trim() && !selectedImage)}
                    className="bg-accent text-background font-bold px-6 py-3 rounded-xl hover:bg-[#b5922e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Send
                </button>
            </div>
         </div>
     </div>
  );

  // If full page, render directly
  if (isFullPage) {
    return renderContent();
  }

  // Floating Widget Mode
  return (
    <>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all transform hover:scale-105 ${isOpen ? 'bg-card text-white border border-white/10' : 'bg-gradient-to-br from-accent to-[#e6b95b] text-background'}`}
      >
        {isOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
        )}
      </button>

      {isOpen && (
        <div className="absolute bottom-20 right-0 w-[90vw] md:w-[400px] h-[550px] bg-card border border-white/10 rounded-2xl shadow-2xl flex flex-col p-4 animate-fade-in-up origin-bottom-right">
           <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/5 shrink-0">
              <h3 className="font-serif font-bold">Assistant</h3>
              {lastResult && <span className="text-[10px] bg-accent/10 text-accent px-2 py-1 rounded-full truncate max-w-[150px]">Context: {lastResult.object_identified}</span>}
           </div>
           
           <div className="flex-1 overflow-hidden relative">
              {renderContent()}
           </div>
        </div>
      )}
    </>
  );
};