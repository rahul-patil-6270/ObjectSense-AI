import React, { useState } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Scanner } from './components/Scanner';
import { ChatWidget } from './components/ChatWidget';
import { ModelScanner } from './components/ModelScanner'; // New Import
import { LoginModal } from './components/LoginModal';
import { ScanResult } from './types';

export default function App() {
  const [currentView, setCurrentView] = useState<'home' | 'scanner' | 'chat' | 'modeler'>('home');
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);

  // Restore user from local storage on load (mock)
  React.useEffect(() => {
    const saved = localStorage.getItem('os_user_email');
    if (saved) setUserEmail(saved);
  }, []);

  const handleLogin = (email: string) => {
    setUserEmail(email);
    localStorage.setItem('os_user_email', email);
    setIsLoginOpen(false);
  };

  const handleLogout = () => {
    setUserEmail(null);
    localStorage.removeItem('os_user_email');
    setCurrentView('home');
  };

  const navigateTo = (view: 'home' | 'scanner' | 'chat' | 'modeler') => {
    setCurrentView(view);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-text">
      <Header 
        currentView={currentView} 
        onNavigate={navigateTo} 
        userEmail={userEmail}
        onLoginClick={() => setIsLoginOpen(true)}
        onLogoutClick={handleLogout}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 relative">
        {currentView === 'home' && (
          <Hero onStart={() => navigateTo('scanner')} />
        )}
        
        {currentView === 'scanner' && (
          <Scanner 
            onResultFound={(res) => {
              setLastResult(res);
            }} 
          />
        )}

        {currentView === 'modeler' && (
           <ModelScanner />
        )}

        {currentView === 'chat' && (
          <div className="max-w-3xl mx-auto h-[75vh]">
             {/* Re-using chat widget logic but displayed as full page content */}
             <div className="bg-card border border-white/5 rounded-2xl h-full p-6 shadow-2xl relative overflow-hidden flex flex-col">
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                <h2 className="text-2xl font-serif text-accent mb-2 relative z-10 shrink-0">AI Assistant</h2>
                <p className="text-muted mb-4 relative z-10 shrink-0">
                  Ask detailed questions about your scanned objects or general scientific inquiries.
                </p>
                {/* We render a "full mode" version of the chat widget here */}
                <div className="flex-1 min-h-0 relative z-20">
                  <ChatWidget isFullPage={true} lastResult={lastResult} />
                </div>
             </div>
          </div>
        )}
      </main>

      {/* Floating Chat Widget (Always available unless on chat page) */}
      {currentView !== 'chat' && (
        <div className="fixed bottom-6 right-6 z-40">
           <ChatWidget isFullPage={false} lastResult={lastResult} />
        </div>
      )}

      {isLoginOpen && (
        <LoginModal 
          onClose={() => setIsLoginOpen(false)} 
          onLogin={handleLogin} 
        />
      )}
    </div>
  );
}