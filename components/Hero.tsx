import React from 'react';

interface HeroProps {
  onStart: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onStart }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-10 fade-in">
      <div className="bg-gradient-to-b from-white/[0.02] to-transparent p-8 md:p-12 rounded-3xl border border-white/5 shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-accent/5 blur-3xl rounded-full transform -translate-x-1/2 -translate-y-1/2 pointer-events-none group-hover:bg-accent/10 transition-all duration-1000"></div>
        
        <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
          Decode the World <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-[#f0d588]">Atom by Atom</span>
        </h2>
        
        <p className="text-muted text-lg leading-relaxed mb-8 max-w-lg">
          Point your camera at any object to instantly receive scientific breakdowns, material analysis, and engineering roadmaps.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <button 
            onClick={onStart}
            className="bg-gradient-to-r from-accent to-[#b5922e] text-background font-bold py-3 px-8 rounded-xl shadow-lg shadow-accent/20 hover:shadow-accent/40 transform hover:-translate-y-0.5 transition-all"
          >
            Start Scanner
          </button>
          <button className="bg-transparent border border-white/10 text-text py-3 px-8 rounded-xl hover:bg-white/5 transition-all">
            View Documentation
          </button>
        </div>

        <div className="mt-12 grid grid-cols-3 gap-4 border-t border-white/5 pt-8">
          {[
            { label: 'Multimodal', sub: 'Vision + Logic' },
            { label: 'Precision', sub: 'Scientific Data' },
            { label: 'Safety', sub: 'Hazard Check' }
          ].map((item, idx) => (
            <div key={idx} className="text-center sm:text-left">
              <div className="text-white font-semibold">{item.label}</div>
              <div className="text-muted text-xs mt-1">{item.sub}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative h-[400px] lg:h-[500px] bg-[#071428] rounded-3xl border border-white/5 flex items-center justify-center overflow-hidden">
         {/* Abstract visualization or placeholder */}
         <div className="absolute inset-0 bg-[url('https://picsum.photos/800/800')] bg-cover bg-center opacity-40 mix-blend-overlay"></div>
         <div className="relative z-10 text-center p-6 bg-background/80 backdrop-blur-sm rounded-2xl border border-white/10 max-w-xs">
            <div className="w-12 h-12 bg-accent rounded-full mx-auto mb-4 flex items-center justify-center text-background">
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path d="M12 4v1M12 19v1M4 12H3m16 0h1" />
               </svg>
            </div>
            <h3 className="font-serif text-xl mb-2">Live Analysis</h3>
            <p className="text-sm text-muted">Real-time object detection and composition breakdown available now.</p>
         </div>
      </div>
    </div>
  );
};
