import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { translateSignLanguage } from '../services/geminiService';
import { cn } from '../lib/utils';

interface CameraViewProps {
  onTranslation: (text: string) => void;
  dialect: string;
  isTranslating: boolean;
}

export default function CameraView({ onTranslation, dialect, isTranslating }: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('CAMERA_ACCESS_DENIED: CHECK_PERMISSIONS');
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return null;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTranslating && stream) {
      setIsScanning(true);
      interval = setInterval(async () => {
        const base64Image = captureFrame();
        if (base64Image) {
          const result = await translateSignLanguage(base64Image, dialect);
          if (result && result !== 'NO_SIGN_DETECTED' && result !== 'ERROR') {
            onTranslation(result);
          }
        }
      }, 3000); // Translate every 3 seconds to avoid rate limits and flickering
    } else {
      setIsScanning(false);
    }
    return () => clearInterval(interval);
  }, [isTranslating, stream, dialect, onTranslation, captureFrame]);

  return (
    <div className="relative w-full aspect-video bg-black pixel-border overflow-hidden group">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover grayscale contrast-125 brightness-110"
      />
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Glitch Overlays */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="scanline" />
        <AnimatePresence>
          {isScanning && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 border-2 border-magenta/30 animate-pulse"
            />
          )}
        </AnimatePresence>
      </div>

      {/* UI Elements */}
      <div className="absolute top-4 left-4 flex flex-col gap-2">
        <div className="bg-bg/80 px-2 py-1 text-[10px] border border-cyan flex items-center gap-2">
          <div className={cn("w-2 h-2 rounded-full", stream ? "bg-cyan animate-pulse" : "bg-red-500")} />
          {stream ? "FEED_ACTIVE" : "FEED_OFFLINE"}
        </div>
        <div className="bg-bg/80 px-2 py-1 text-[10px] border border-magenta">
          DIALECT: {dialect}
        </div>
      </div>

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg/90 p-6 text-center">
          <div className="flex flex-col items-center gap-4 text-magenta">
            <AlertCircle size={48} />
            <p className="glitch-text font-bold">{error}</p>
            <button onClick={startCamera} className="pixel-button">
              RETRY_CONNECTION
            </button>
          </div>
        </div>
      )}

      {!stream && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <RefreshCw className="text-cyan" size={32} />
          </motion.div>
        </div>
      )}
    </div>
  );
}
