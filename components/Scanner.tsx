import React, { useRef, useState, useCallback, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { ScanResult } from '../types';
import { ThreeViewer } from './ThreeViewer';

interface ScannerProps {
  onResultFound: (result: ScanResult) => void;
}

export const Scanner: React.FC<ScannerProps> = ({ onResultFound }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [userNote, setUserNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [activeTab, setActiveTab] = useState<'data' | '3d'>('data');

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported (requires HTTPS or localhost).");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Ensure video plays even if autoPlay fails
        try {
            await videoRef.current.play();
        } catch (e) {
            console.warn("Video play failed", e);
        }
        setIsCameraActive(true);
      }
    } catch (err: any) {
      console.warn("Camera access denied or unavailable", err);
      setIsCameraActive(false);
      
      let msg = "Camera unavailable.";
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = "Permission denied. Please allow camera access.";
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = "No camera device found.";
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        msg = "Camera is in use by another app.";
      } else if (err.message) {
        msg = err.message;
      }
      setCameraError(msg);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
        handleAnalysis(dataUrl);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          handleAnalysis(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalysis = async (imageData: string) => {
    setAnalyzing(true);
    setError(null);
    try {
      const data = await geminiService.analyzeObject(imageData, userNote);
      setResult(data);
      onResultFound(data);
      setActiveTab('data'); // Reset to data tab on new scan
    } catch (err) {
      setError("Failed to analyze object. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-[600px]">
      {/* Left Column: Camera / Input */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="bg-card rounded-2xl border border-white/5 overflow-hidden shadow-2xl relative aspect-[3/4] lg:aspect-video flex items-center justify-center bg-black">
          {/* Always render video to ensure ref is attached, hide if not active */}
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted
            className={`w-full h-full object-cover ${isCameraActive ? 'block' : 'hidden'}`}
          />
          
          {!isCameraActive && (
             <div className="text-center p-6 absolute inset-0 flex flex-col items-center justify-center z-10">
                <p className="text-red-400 mb-4 font-medium px-4">{cameraError || "Initializing camera..."}</p>
                {cameraError && (
                    <button onClick={startCamera} className="text-accent underline hover:text-white transition-colors">
                        Retry Camera
                    </button>
                )}
             </div>
          )}
          
          <canvas ref={canvasRef} className="hidden" />
          
          {analyzing && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-20">
              <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-accent font-serif text-xl animate-pulse">Analyzing Structure...</p>
            </div>
          )}
        </div>

        <div className="bg-card p-4 rounded-xl border border-white/5">
           <input 
              type="text" 
              placeholder="Add specific question or task (optional)..." 
              className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-sm text-text focus:border-accent outline-none mb-3"
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
           />
           <div className="flex gap-3">
              <button 
                onClick={captureImage}
                disabled={analyzing || !isCameraActive}
                className="flex-1 bg-accent hover:bg-[#b5922e] text-background font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Capture Analysis
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={analyzing}
                className="px-6 border border-white/10 hover:bg-white/5 rounded-lg text-muted transition-colors"
              >
                Upload
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileUpload}
              />
           </div>
           {error && <p className="text-red-400 text-sm mt-2 text-center">{error}</p>}
        </div>
      </div>

      {/* Right Column: Results */}
      <div className="lg:col-span-7 bg-white/[0.02] rounded-2xl border border-white/5 p-6 md:p-8 overflow-y-auto max-h-[80vh] custom-scrollbar flex flex-col">
        {!result ? (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="mb-4">
               <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            <p className="font-serif text-xl">Ready to Scan</p>
            <p className="text-sm mt-2 max-w-xs">Capture an object to reveal its scientific properties and uses.</p>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex gap-6 border-b border-white/10 mb-6 shrink-0">
               <button 
                  onClick={() => setActiveTab('data')}
                  className={`pb-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'data' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-white'}`}
               >
                  Scientific Data
               </button>
               <button 
                  onClick={() => setActiveTab('3d')}
                  className={`pb-3 text-sm font-medium transition-colors border-b-2 ${activeTab === '3d' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-white'}`}
               >
                  3D Model View
               </button>
            </div>

            {activeTab === 'data' && (
              <div className="space-y-8 animate-fade-in-up">
                <div className="flex justify-between items-start border-b border-white/10 pb-4">
                  <div>
                    <h2 className="text-3xl font-serif font-bold text-white mb-1">{result.object_identified}</h2>
                    <p className="text-muted text-sm italic">{result.what_is_it}</p>
                  </div>
                  <div className="bg-accent/10 px-3 py-1 rounded-full border border-accent/20">
                    <span className="text-xs font-semibold text-accent">Confidence: {result.material_composition.confidence}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-card p-5 rounded-xl border border-white/5">
                    <h3 className="text-accent font-medium mb-3 text-sm uppercase tracking-wider">Composition</h3>
                    <p className="font-semibold text-lg">{result.material_composition.estimate}</p>
                    <p className="text-sm text-muted mt-2">{result.material_composition.reasoning}</p>
                  </div>
                  
                  <div className="bg-card p-5 rounded-xl border border-white/5">
                    <h3 className="text-accent font-medium mb-3 text-sm uppercase tracking-wider">Scientific Context</h3>
                    <p className="text-sm leading-relaxed text-gray-300">{result.scientific_background}</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-accent font-medium mb-3 text-sm uppercase tracking-wider">Known Purposes</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.all_purposes.map((p, i) => (
                      <span key={i} className="px-3 py-1 bg-white/5 rounded-md text-sm border border-white/5">{p}</span>
                    ))}
                  </div>
                </div>

                {/* Verification Tests */}
                <div className="bg-blue-900/10 border border-blue-500/20 p-5 rounded-xl">
                   <h3 className="text-blue-400 font-medium mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
                     🔬 Confirmation Tests
                   </h3>
                   <ul className="list-disc pl-5 space-y-2 text-sm text-gray-300">
                     {result.how_to_confirm_material.map((test, i) => (
                       <li key={i}>{test}</li>
                     ))}
                   </ul>
                </div>

                {/* Safety */}
                {result.safety_precautions.length > 0 && (
                  <div className="bg-red-900/10 border border-red-500/20 p-5 rounded-xl">
                     <h3 className="text-red-400 font-medium mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
                       ⚠️ Safety Precautions
                     </h3>
                     <ul className="list-disc pl-5 space-y-2 text-sm text-gray-300">
                       {result.safety_precautions.map((safe, i) => (
                         <li key={i}>{safe}</li>
                       ))}
                     </ul>
                  </div>
                )}

                {/* Summaries */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                      <h3 className="text-white font-serif mb-2">Student Summary</h3>
                      <p className="text-sm text-muted bg-white/5 p-4 rounded-lg">{result.student_summary}</p>
                   </div>
                   <div>
                      <h3 className="text-white font-serif mb-2">Engineering Detail</h3>
                      <p className="text-sm text-muted bg-white/5 p-4 rounded-lg">{result.engineering_detailed_explanation}</p>
                   </div>
                </div>

                {/* Roadmap - Optional */}
                {result.roadmap_for_user_task && (
                   <div className="border-t border-white/10 pt-6">
                      <h3 className="text-accent font-serif text-xl mb-4">Implementation Roadmap</h3>
                      <div className="bg-card p-5 rounded-xl border border-white/5 text-sm space-y-2">
                         {Array.isArray(result.roadmap_for_user_task) 
                            ? result.roadmap_for_user_task.map((step, i) => <div key={i} className="flex gap-2"><span className="text-accent font-bold">{i+1}.</span><span>{step}</span></div>)
                            : <p className="whitespace-pre-line">{result.roadmap_for_user_task}</p>
                         }
                      </div>
                   </div>
                )}
              </div>
            )}

            {activeTab === '3d' && (
              <div className="flex-1 flex flex-col animate-fade-in-up h-full min-h-[500px]">
                 <div className="mb-4">
                    <h3 className="text-xl font-serif font-bold text-white">Interactive 3D Structure</h3>
                    <p className="text-sm text-muted">
                        AI-generated geometric approximation based on {result.object_identified}.
                    </p>
                 </div>
                 <div className="flex-1 bg-card rounded-xl border border-white/5 overflow-hidden shadow-inner relative">
                    {result.approximate_3d_shape ? (
                        <ThreeViewer shapeData={result.approximate_3d_shape} />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-muted">
                            <p>3D data not available for this scan.</p>
                        </div>
                    )}
                 </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};