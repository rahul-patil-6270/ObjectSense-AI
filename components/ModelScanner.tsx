import React, { useRef, useState, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { Compound3DResult } from '../types';
import { ThreeViewer } from './ThreeViewer';

interface ModelScannerProps {
}

export const ModelScanner: React.FC<ModelScannerProps> = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const [images, setImages] = useState<{ front: string | null; left: string | null; right: string | null }>({
    front: null,
    left: null,
    right: null
  });

  const [activeStep, setActiveStep] = useState<'front' | 'left' | 'right'>('front');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<Compound3DResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        videoRef.current.play();
      }
    } catch (e) {
      console.error("Camera error", e);
      setError("Camera access needed for modeling.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
  };

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        const data = canvasRef.current.toDataURL('image/jpeg', 0.8);
        
        setImages(prev => ({ ...prev, [activeStep]: data }));
        
        // Auto advance
        if (activeStep === 'front') setActiveStep('left');
        else if (activeStep === 'left') setActiveStep('right');
      }
    }
  };

  const handleGenerate = async () => {
    if (!images.front || !images.left || !images.right) return;
    
    setGenerating(true);
    setError(null);
    try {
        const res = await geminiService.generate3DModel({
            front: images.front,
            left: images.left,
            right: images.right
        });
        setResult(res);
    } catch (e) {
        console.error(e);
        setError("Failed to generate model. Try clearer images.");
    } finally {
        setGenerating(false);
    }
  };

  const reset = () => {
      setImages({ front: null, left: null, right: null });
      setActiveStep('front');
      setResult(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-[700px] animate-fade-in-up">
      {/* Instructions & Controls */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        <div className="bg-card p-6 rounded-2xl border border-white/5 shadow-xl">
            <h2 className="font-serif text-2xl mb-4">3D Modeler</h2>
            <p className="text-muted text-sm mb-6">
                Create an interactive 3D construction by scanning an object from three angles.
            </p>

            <div className="space-y-4">
                {[
                    { key: 'front', label: '1. Front View' },
                    { key: 'left', label: '2. Left View' },
                    { key: 'right', label: '3. Right View' }
                ].map((step) => (
                    <div 
                        key={step.key}
                        onClick={() => !result && setActiveStep(step.key as any)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                            activeStep === step.key && !result
                             ? 'bg-accent/10 border-accent text-accent'
                             : 'bg-white/5 border-white/5 text-muted hover:bg-white/10'
                        } ${images[step.key as keyof typeof images] ? 'border-green-500/50 bg-green-500/5' : ''}`}
                    >
                        <span className="font-medium">{step.label}</span>
                        {images[step.key as keyof typeof images] ? (
                            <svg className="text-green-400 w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                        ) : (
                            <div className={`w-4 h-4 rounded-full border-2 ${activeStep === step.key ? 'border-accent' : 'border-muted'}`} />
                        )}
                    </div>
                ))}
            </div>

            {images.front && images.left && images.right && !result && (
                <button 
                    onClick={handleGenerate}
                    disabled={generating}
                    className="w-full mt-6 bg-gradient-to-r from-accent to-[#b5922e] text-background font-bold py-4 rounded-xl shadow-lg hover:shadow-accent/20 transition-all disabled:opacity-50"
                >
                    {generating ? (
                        <span className="flex items-center justify-center gap-2">
                             <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                             Constructing Model...
                        </span>
                    ) : "Generate 3D Model"}
                </button>
            )}

            {result && (
                <button onClick={reset} className="w-full mt-6 bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-xl transition-all">
                    New Scan
                </button>
            )}
            
            {error && <p className="text-red-400 text-sm mt-4 text-center">{error}</p>}
        </div>

        {/* Thumbnail Preview Grid */}
        <div className="grid grid-cols-3 gap-2">
            {(['front', 'left', 'right'] as const).map(angle => (
                <div key={angle} className="aspect-square bg-black/50 rounded-lg overflow-hidden border border-white/10 relative">
                    {images[angle] ? (
                        <img src={images[angle]!} className="w-full h-full object-cover" />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-muted uppercase">{angle}</div>
                    )}
                </div>
            ))}
        </div>
      </div>

      {/* Main View Area */}
      <div className="lg:col-span-8 bg-card rounded-2xl border border-white/5 overflow-hidden relative shadow-2xl flex flex-col">
          {!result ? (
              <div className="relative flex-1 bg-black">
                  <video 
                    ref={videoRef} 
                    className="w-full h-full object-cover" 
                    autoPlay 
                    playsInline 
                    muted 
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  {/* Overlay Guides */}
                  <div className="absolute inset-0 pointer-events-none border-[20px] border-black/30"></div>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-64 h-64 border-2 border-white/30 rounded-lg flex items-center justify-center">
                          <div className="w-2 h-2 bg-accent rounded-full opacity-50"></div>
                      </div>
                  </div>

                  <div className="absolute bottom-8 left-0 right-0 flex justify-center z-10">
                      <button 
                        onClick={capture}
                        className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:bg-white/10 transition-colors"
                      >
                          <div className="w-12 h-12 bg-white rounded-full"></div>
                      </button>
                  </div>
                  
                  <div className="absolute top-4 left-0 right-0 text-center pointer-events-none">
                      <span className="bg-black/60 px-4 py-2 rounded-full text-white font-medium backdrop-blur-md">
                          Capture {activeStep.toUpperCase()} View
                      </span>
                  </div>
              </div>
          ) : (
              <div className="flex-1 flex flex-col">
                  <div className="absolute top-4 right-4 z-10 bg-black/60 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10">
                      <h3 className="text-accent font-bold">{result.object_name}</h3>
                      <p className="text-xs text-gray-300">{result.description}</p>
                  </div>
                  <ThreeViewer compoundData={result} />
              </div>
          )}
      </div>
    </div>
  );
};