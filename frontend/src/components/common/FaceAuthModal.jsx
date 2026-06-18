import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, CheckCircle2, AlertCircle, ScanLine } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';

const FaceAuthModal = ({ isOpen, onClose, onVerified, mode = 'verify' }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, capturing, verifying, success, error
  const [message, setMessage] = useState('');
  const [score, setScore] = useState(null);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
  }, [isOpen]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480, facingMode: 'user' } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStatus('idle');
    } catch (err) {
      console.error("Camera access denied", err);
      setStatus('error');
      setMessage("Không thể truy cập camera. Vui lòng cấp quyền.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const context = canvasRef.current.getContext('2d');
    context.drawImage(videoRef.current, 0, 0, 640, 480);
    const base64Image = canvasRef.current.toDataURL('image/jpeg', 0.8);
    handleAction(base64Image);
  };

  const handleAction = async (image) => {
    setLoading(true);
    setStatus('verifying');
    setScore(null);
    setMessage(mode === 'register' ? "Đang lưu trữ khuôn mặt..." : "Đang xác thực danh tính...");

    try {
      const endpoint = mode === 'register' ? '/face/register' : '/face/verify';
      const res = await api.post(endpoint, { image });

      if (mode === 'register') {
        setStatus('success');
        setMessage("Đăng ký thành công!");
        setTimeout(() => onClose(), 2000);
      } else {
        if (res.data.verified) {
          // Tính % độ khớp: (1 - distance) * 100 (tương đối)
          const matchPercent = Math.round((1 - res.data.distance) * 100);
          setScore(matchPercent);
          setStatus('success');
          setMessage(`Xác thực thành công! (Độ khớp: ${matchPercent}%)`);
          setTimeout(() => {
            onVerified(true);
            onClose();
          }, 2000);
        } else {
          setStatus('error');
          setMessage(res.data.message || "Khuôn mặt không khớp!");
        }
      }
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data || "Lỗi kết nối hệ thống.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full relative"
        >
          {/* Header */}
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#003a8c] text-white">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              <h2 className="text-lg font-bold">
                {mode === 'register' ? 'Đăng ký khuôn mặt' : 'Xác thực khuôn mặt'}
              </h2>
            </div>
            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Camera View */}
          <div className="relative aspect-video bg-gray-900 overflow-hidden">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover mirror"
              style={{ transform: 'scaleX(-1)' }}
            />
            <canvas ref={canvasRef} width="640" height="480" className="hidden" />

            {/* Scan Animation */}
            {status === 'verifying' && (
              <motion.div 
                animate={{ top: ['0%', '100%', '0%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute left-0 right-0 h-1 bg-blue-400 shadow-[0_0_15px_rgba(96,165,250,0.8)] z-10"
              />
            )}

            {/* Overlays */}
            <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none">
                <div className="w-full h-full border-2 border-white/30 rounded-2xl relative">
                    {/* Corners */}
                    <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-blue-500" />
                    <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-blue-500" />
                    <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-blue-500" />
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-blue-500" />
                </div>
            </div>
          </div>

          {/* Footer & Status */}
          <div className="p-8 text-center">
            {status === 'success' ? (
              <div className="flex flex-col items-center gap-2 text-green-600">
                <CheckCircle2 className="w-12 h-12" />
                <p className="font-bold">{message}</p>
              </div>
            ) : status === 'error' ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 text-red-500">
                  <AlertCircle className="w-6 h-6" />
                  <p className="font-medium">{message}</p>
                </div>
                <button 
                  onClick={startCamera}
                  className="px-6 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-bold transition-all"
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-6">
                <div className="text-gray-500 text-sm">
                  {status === 'verifying' ? message : "Vui lòng nhìn thẳng vào camera và giữ yên khuôn mặt."}
                </div>
                <button 
                  onClick={captureImage}
                  disabled={loading || status === 'error'}
                  className={`
                    w-20 h-20 rounded-full border-4 border-gray-200 flex items-center justify-center
                    transition-all active:scale-90
                    ${loading ? 'bg-gray-100' : 'bg-[#003a8c] shadow-lg shadow-blue-200 hover:scale-105'}
                  `}
                >
                  <div className="w-12 h-12 rounded-full border-2 border-white/50 flex items-center justify-center">
                    <div className="w-8 h-8 bg-white rounded-full" />
                  </div>
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default FaceAuthModal;
