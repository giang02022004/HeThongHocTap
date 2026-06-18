import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { 
  MessageSquare, 
  X, 
  Send, 
  Bot, 
  User, 
  Loader2, 
  Sparkles,
  RefreshCw,
  Minimize2
} from 'lucide-react';
import { useMatch, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '../api/axios';

const AIChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef(null);
  const dragControls = useDragControls();
  const navigate = useNavigate();

  // Tự động lấy lessonId từ URL (dạng /quiz/:id)
  const match = useMatch('/quiz/:id');
  const location = useLocation();
  const currentLessonId = match?.params?.id;

  // Ẩn ChatBot tại các trang Đăng nhập/Đăng ký
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';


  // Reset messages on initialization to provide a fresh start (history is kept in backend only)
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
      setMessages([
        { role: 'assistant', content: 'Xin chào! Tôi là SmartBuddy — người bạn đồng hành AI của bạn. Hãy đăng nhập để tôi có thể hỗ trợ bạn tốt nhất nhé! 🚀' }
      ]);
      return;
    }

    // Always start with a fresh greeting, don't load history into UI
    setMessages([
      { role: 'assistant', content: 'Xin chào! Tôi là SmartBuddy — người bạn đồng hành AI của bạn. Hãy để tôi giúp bạn bứt phá trong lộ trình thăng tiến nhé! 🚀' }
    ]);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, isLoading]);

  const handleSend = async (customPrompt) => {
    const textToSend = customPrompt || input;
    if (!textToSend.trim() || isLoading) return;

    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Bạn cần đăng nhập để chat cùng trợ lý!' }]);
      return;
    }

    const userMessage = { role: 'user', content: textToSend };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Gọi thông qua Java Backend thay vì gọi thẳng Python
      const res = await api.post('/ai/chat', { 
        message: textToSend,
        lessonId: currentLessonId 
      });
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: res.data.response,
        suggestedCourses: res.data.suggestedCourses 
      }]);
    } catch (_) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Rất tiếc, SmartBuddy gặp một chút trục trặc kết nối. Bạn hãy kiểm tra xem AI Service đã chạy chưa nhé!' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthPage) return null;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            drag
            dragControls={dragControls}
            dragListener={false}
            dragMomentum={false}
            initial={{ opacity: 0, scale: 0.9, y: 40, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.9, y: 40, filter: 'blur(10px)' }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[9999] font-sans w-[280px] xs:w-[320px] sm:w-[380px] h-[450px] sm:h-[600px] max-h-[70vh] sm:max-h-[80vh] bg-white/95 backdrop-blur-3xl rounded-[28px] sm:rounded-[36px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col border border-white/50 origin-bottom-right"
          >
            {/* Mesh Gradient Background Decor */}
            <div className="absolute inset-0 -z-10 overflow-hidden opacity-30 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-400/30 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-400/30 rounded-full blur-[100px]" />
            </div>

            {/* Premium Header */}
            <div 
              className="bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-700 p-5 sm:p-6 text-white relative cursor-grab active:cursor-grabbing touch-none select-none"
              onPointerDown={(e) => {
                // Ignore minimizing button clicks
                if (e.target.closest('button')) return;
                dragControls.start(e);
              }}
            >
              <div className="flex items-center justify-between relative z-10 pointer-events-none">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center relative border border-white/20">
                      <Bot size={24} className="text-white" />
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-indigo-600 rounded-full" />
                  </div>
                  <div>
                    <h3 className="font-black text-[18px] sm:text-[20px] leading-tight tracking-tight">SmartBuddy AI</h3>
                    <p className="text-[10px] sm:text-[12px] font-bold text-blue-100 uppercase tracking-widest opacity-80 mt-1">Trợ lý đặc quyền</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full transition-all active:scale-90 pointer-events-auto"
                >
                  <Minimize2 size={20} />
                </button>
              </div>
              {/* Header glass shine */}
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
            </div>

            {/* Messages Area */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth"
            >
              {messages.map((msg, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] ${msg.role === 'user' ? 'flex flex-col items-end' : 'flex gap-4'}`}>
                    {msg.role === 'assistant' && (
                       <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg border-2 border-white">
                          <Bot size={20} />
                       </div>
                    )}
                    <div className={`p-5 rounded-[24px] text-[15px] leading-relaxed shadow-[0_4px_12px_rgba(0,0,0,0.05)] ${
                      msg.role === 'user' 
                      ? 'bg-gradient-to-tr from-indigo-600 to-blue-500 text-white rounded-tr-none' 
                      : 'bg-white text-[#2b3674] rounded-tl-none border border-gray-100/50'
                    }`}>
                      {msg.content}
                      {msg.suggestedCourses && msg.suggestedCourses.length > 0 && (
                        <div className="mt-4 flex flex-col gap-3">
                          {msg.suggestedCourses.map(c => (
                            <div key={c.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 shadow-sm">
                               {c.imageUrl && (
                                  <img 
                                      src={c.imageUrl.startsWith('http') ? c.imageUrl : `http://localhost:8080/api/files/${c.imageUrl}`} 
                                      alt={c.title} 
                                      className="w-16 h-16 object-cover rounded-lg shrink-0 border border-gray-100" 
                                  />
                               )}
                               <div className="flex-1 min-w-0">
                                 <h4 className="font-semibold text-[14px] text-[#2b3674] line-clamp-2 leading-tight">{c.title}</h4>
                                 <p className="text-[12px] text-gray-500 truncate mt-1">{c.category}</p>
                                 <button onClick={() => navigate(`/?highlight_course=${c.id}`)} className="text-[12px] text-blue-600 font-medium hover:underline mt-1 inline-block text-left">Xem chi tiết</button>
                               </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
              

              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex gap-4 items-center">
                    <div className="w-10 h-10 rounded-2xl bg-white shadow-md text-[#0050b3] flex items-center justify-center border border-gray-100">
                      <RefreshCw size={18} className="animate-spin" />
                    </div>
                    <div className="bg-white/80 p-5 rounded-[24px] rounded-tl-none border border-gray-100 flex gap-2">
                      <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" />
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Premium Input Area */}
            <div className="p-4 sm:p-8 pt-4 bg-white/50 backdrop-blur-xl border-t border-gray-100/30">
              <div className="relative group">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Viết tin nhắn..."
                  className="w-full pl-5 pr-12 py-4 sm:py-5 bg-white border border-gray-100 rounded-[24px] sm:rounded-[28px] text-[14px] sm:text-[15px] font-medium shadow-inner focus:ring-4 focus:ring-blue-500/10 transition-all outline-none placeholder:text-gray-400"
                />
                <button 
                  onClick={() => handleSend()}
                  disabled={isLoading || !input.trim()}
                  className={`absolute right-2 top-2 bottom-2 w-10 sm:w-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${
                    input.trim() 
                    ? 'bg-gradient-to-tr from-indigo-600 to-blue-500 text-white shadow-xl shadow-blue-500/30 active:scale-90 cursor-pointer' 
                    : 'text-gray-300 bg-gray-50 cursor-not-allowed'
                  }`}
                >
                  <Send size={18} />
                </button>
              </div>
              <div className="flex items-center justify-center gap-2 mt-4 opacity-40">
                <Sparkles size={10} className="text-yellow-600" />
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#2b3674]">
                  Powered by Llama 3 Advanced AI
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimal shadcn-like Toggle Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            key="chat-toggle"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[9999] w-14 h-14 rounded-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white shadow-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
             <Bot size={26} />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIChatBot;
