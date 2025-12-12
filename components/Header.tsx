import React from 'react';

interface HeaderProps {
  currentView: 'home' | 'scanner' | 'chat' | 'modeler';
  onNavigate: (view: 'home' | 'scanner' | 'chat' | 'modeler') => void;
  userEmail: string | null;
  onLoginClick: () => void;
  onLogoutClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  currentView, 
  onNavigate, 
  userEmail, 
  onLoginClick,
  onLogoutClick 
}) => {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate('home')}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#071428] to-[#0b2b3d] flex items-center justify-center shadow-lg shadow-black/50 border border-white/5">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-accent">
            <circle cx="12" cy="12" r="8" strokeWidth="2"/>
            <path d="M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" fill="currentColor" opacity="0.5"/>
          </svg>
        </div>
        <h1 className="font-serif text-xl tracking-wide font-semibold text-text">ObjectSense</h1>
      </div>

      <nav className="hidden md:flex items-center gap-2">
        {(['home', 'scanner', 'modeler', 'chat'] as const).map((view) => (
          <button
            key={view}
            onClick={() => onNavigate(view)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              currentView === view 
                ? 'bg-white/5 text-white' 
                : 'text-muted hover:text-white hover:bg-white/5'
            }`}
          >
            {view.charAt(0).toUpperCase() + view.slice(1)}
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-4">
        {userEmail ? (
          <div 
            onClick={onLogoutClick}
            className="h-10 w-10 rounded-xl bg-gradient-to-r from-card to-[#1a2332] border border-white/10 flex items-center justify-center text-accent font-serif font-bold cursor-pointer hover:border-accent/50 transition-colors"
            title="Click to Logout"
          >
            {userEmail.substring(0, 2).toUpperCase()}
          </div>
        ) : (
          <button 
            onClick={onLoginClick}
            className="text-sm font-medium text-muted hover:text-accent transition-colors"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};