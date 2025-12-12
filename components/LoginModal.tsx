import React, { useState } from 'react';

interface LoginModalProps {
  onClose: () => void;
  onLogin: (email: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onClose, onLogin }) => {
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) onLogin(email);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card w-full max-w-md rounded-2xl border border-white/10 p-8 shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-muted hover:text-white"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>

        <h2 className="text-2xl font-serif font-bold text-center mb-2">Welcome Back</h2>
        <p className="text-center text-muted text-sm mb-6">Access your scanning history and saved roadmaps.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wider">Email Address</label>
            <input 
              type="email" 
              required
              className="w-full bg-background border border-white/10 rounded-lg px-4 py-3 text-white focus:border-accent outline-none transition-colors"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
             <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wider">Password</label>
             <input 
               type="password" 
               className="w-full bg-background border border-white/10 rounded-lg px-4 py-3 text-white focus:border-accent outline-none transition-colors"
               placeholder="••••••••"
             />
          </div>

          <button 
            type="submit"
            className="w-full bg-gradient-to-r from-accent to-[#b5922e] text-background font-bold py-3 rounded-lg hover:shadow-lg hover:shadow-accent/20 transition-all mt-2"
          >
            Sign In
          </button>
          
          <p className="text-center text-xs text-muted mt-4">
            This is a demonstration app. Authentication is local only.
          </p>
        </form>
      </div>
    </div>
  );
};
