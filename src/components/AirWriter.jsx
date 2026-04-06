import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { initOCR, extractText } from '../libs/ocr';

const PINCH_THRESHOLD = 0.05;

export default function AirWriter() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [caption, setCaption] = useState("Loading AI Engine...");
  const [spokenText, setSpokenText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const landmarkerRef = useRef(null);
  const pointsRef = useRef([]); // All completed strokes
  const currentStrokeRef = useRef([]); // Current active stroke
  const isDrawingRef = useRef(false);
  const ocrTimeoutRef = useRef(null);
  const lastEraseTimeRef = useRef(0);

  const initCameraAndModel = async () => {
    try {
      // 1. Init OCR
      await initOCR();
      
      // 2. Load MediaPipe Handlandmarker
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );
      
      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      landmarkerRef.current = handLandmarker;

      // 3. Init Camera
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 1280, height: 720 } 
      });
      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener("loadeddata", () => {
        setIsLoaded(true);
        setCaption("Point your index finger to write. Open hand to erase.");
        processVideo();
      });

    } catch (err) {
      console.error(err);
      setCaption("Error accessing camera or loading models. Please allow camera permissions.");
    }
  };

  useEffect(() => {
    initCameraAndModel();
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
         videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const processOCR = async () => {
    if (pointsRef.current.length === 0 && currentStrokeRef.current.length === 0) return;
    
    setIsProcessing(true);
    setCaption("Reading your handwriting...");
    
    const w = canvasRef.current.width;
    const h = canvasRef.current.height;
    
    const allStrokes = [...pointsRef.current];
    if (currentStrokeRef.current.length > 0) {
      allStrokes.push(currentStrokeRef.current);
    }

    // Step 1: Calculate bounding box of the strokes to crop the image
    let minX = w, maxX = 0, minY = h, maxY = 0;
    allStrokes.forEach(stroke => {
      stroke.forEach(pt => {
        const vx = (1 - pt.x) * w; // User's visual X coordinates
        const vy = pt.y * h;
        if (vx < minX) minX = vx;
        if (vx > maxX) maxX = vx;
        if (vy < minY) minY = vy;
        if (vy > maxY) maxY = vy;
      });
    });

    if (maxX <= minX || maxY <= minY) return;

    // Step 2: Create tightly cropped and padded canvas
    const padding = 50; // Tesseract needs some whitespace
    const cropW = (maxX - minX) + padding * 2;
    const cropH = (maxY - minY) + padding * 2;
    
    const offcanvas = document.createElement('canvas');
    offcanvas.width = cropW;
    offcanvas.height = cropH;
    const ctx = offcanvas.getContext('2d');
    
    // Fill white background for OCR
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0, cropW, cropH);
    
    // Step 3: Draw strokes accurately relative to the bounding box
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 15; // Thick lines increase OCR reliability
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    allStrokes.forEach(stroke => {
      if(stroke.length < 2) return;
      ctx.beginPath();
      const stVx = (1 - stroke[0].x) * w - minX + padding;
      const stVy = stroke[0].y * h - minY + padding;
      ctx.moveTo(stVx, stVy);
      for(let i=1; i<stroke.length; i++) {
        const vx = (1 - stroke[i].x) * w - minX + padding;
        const vy = stroke[i].y * h - minY + padding;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    });

    const dataUrl = offcanvas.toDataURL('image/png');
    
    try {
      const text = await extractText(dataUrl);
      setIsProcessing(false);
      if (text && text.trim()) {
        setCaption(`"${text}"`);
        setSpokenText(text);
        speakText(text);
      } else {
         setCaption("Hmm... couldn't quite read that. Try writing slower or bigger!");
      }
    } catch(err) {
      setIsProcessing(false);
      console.error(err);
      if (err.message && err.message.includes("429")) {
        setCaption("Rate limit exceeded! Please wait a few seconds.");
      } else {
        setCaption("Error analyzing text. Please try again.");
      }
    }
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9; // Slightly slower for clarity
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const drawOnCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    
    ctx.clearRect(0,0,w,h);
    
    ctx.strokeStyle = '#4ECDC4';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#4ECDC4';

    const allStrokes = [...pointsRef.current];
    if (currentStrokeRef.current.length > 0) {
      allStrokes.push(currentStrokeRef.current);
    }

    allStrokes.forEach(stroke => {
      if(stroke.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * w, stroke[0].y * h);
      for(let i=1; i<stroke.length; i++) {
        ctx.lineTo(stroke[i].x * w, stroke[i].y * h);
      }
      ctx.stroke();
    });
  };

  const processVideo = async () => {
    if (!videoRef.current || !landmarkerRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      canvasRef.current.width = video.videoWidth;
      canvasRef.current.height = video.videoHeight;
      
      const startTimeMs = performance.now();
      const results = landmarkerRef.current.detectForVideo(video, startTimeMs);
      
      if (results.landmarks && results.landmarks.length > 0) {
        // Hand is in frame! Don't process OCR yet.
        if (ocrTimeoutRef.current) {
           clearTimeout(ocrTimeoutRef.current);
           ocrTimeoutRef.current = null;
        }

        const hand = results.landmarks[0];
        const indexTip = hand[8];
        
        const getDist = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
        
        // A finger is extended if its tip is further from the wrist than its PIP joint 
        const isExtended = (tipIdx, pipIdx) => getDist(hand[tipIdx], hand[0]) > getDist(hand[pipIdx], hand[0]);
        
        const indexExt = isExtended(8, 6);
        const middleExt = isExtended(12, 10);
        const ringExt = isExtended(16, 14);
        const pinkyExt = isExtended(20, 18);
        
        const isOpenPalm = indexExt && middleExt && ringExt && pinkyExt;
        const isPointing = indexExt && !middleExt && !ringExt && !pinkyExt;

        if (isOpenPalm && (performance.now() - lastEraseTimeRef.current > 1000)) {
           // ERASE TRIGGERED
           pointsRef.current = [];
           currentStrokeRef.current = [];
           isDrawingRef.current = false;
           setCaption("Canvas Cleared!");
           lastEraseTimeRef.current = performance.now();
        } else if (isPointing) {
           // DRAWING - Pointing with index finger
           isDrawingRef.current = true;
           currentStrokeRef.current.push({ x: indexTip.x, y: indexTip.y });
        } else {
           // LIFT PEN (e.g. pinching to stop writing, moving to new letter)
           if (isDrawingRef.current) {
              isDrawingRef.current = false;
              if (currentStrokeRef.current.length > 0) {
                pointsRef.current.push(currentStrokeRef.current);
                currentStrokeRef.current = [];
              }
           }
        }
      } else {
        // HAND NOT DETECTED
        if (isDrawingRef.current) {
           isDrawingRef.current = false;
           if (currentStrokeRef.current.length > 0) {
             pointsRef.current.push(currentStrokeRef.current);
             currentStrokeRef.current = [];
           }
        }
        // Removed automatic OCR trigger on hand drop! 
        // User will manually trigger translation when ready.
      }
    }
    
    drawOnCanvas();
    requestAnimationFrame(processVideo);
  };

  return (
    <div className="air-writer-wrapper" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      {!isLoaded && <div className="loading-indicator">Initializing Cameras & AI...</div>}
      
      {isLoaded && caption && (
        <div className="glass-caption">
          {caption}
        </div>
      )}

      <div className="video-container clay-card" style={{ padding: 0 }}>
        <video 
           ref={videoRef} 
           autoPlay 
           playsInline
        ></video>
        <canvas ref={canvasRef}></canvas>
      </div>
      
      {isLoaded && (
        <div className="controls" style={{ display: 'flex', gap: '15px' }}>
          <button 
            className="clay-button" 
            onClick={processOCR}
            disabled={isProcessing}
            style={{ backgroundColor: '#2196F3', color: 'white', fontWeight: 'bold' }}
          >
            {isProcessing ? "Translating..." : "🔊 Translate & Speak"}
          </button>
          
          {spokenText && (
            <button 
              className="clay-button" 
              onClick={() => speakText(spokenText)}
              style={{ backgroundColor: '#FFB300', color: 'white' }}
            >
              🔁 Repeat
            </button>
          )}

          <button className="clay-button" onClick={() => {
            pointsRef.current = [];
            currentStrokeRef.current = [];
            setSpokenText("");
            setCaption("Canvas Cleared. Ready to write!");
          }}>Clear</button>
        </div>
      )}
    </div>
  );
}
