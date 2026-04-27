import React from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { 
  CheckCircle2, XCircle, ArrowLeft, RotateCcw, 
  Home, Trophy, Star, ChevronRight, Award, FileText, Search,
  Check
} from 'lucide-react';

const QuizResult = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  const score = location.state?.score || 0;
  const courseTitle = location.state?.courseTitle || 'Khóa học';
  const answers = location.state?.answers || {};
  const shuffledQuestions = location.state?.shuffledQuestions || [];
  
  const PASS_THRESHOLD = 80;
  const isPassed = score >= PASS_THRESHOLD;

  return (
    <div className="min-h-screen bg-gray-50 font-inter text-[14px] flex flex-col items-center py-12 px-4">
      
      <div className="w-full max-w-[900px] bg-surface border border-gray-100 shadow-sm flex flex-col animate-in fade-in duration-700 soft-shadow rounded-md">
        
        {/* Header Section with Trophy */}
        <div className="py-12 border-b border-gray-100 flex flex-col items-center">
          <div className={`mb-6 ${isPassed ? 'text-success' : 'text-danger'}`}>
            <Trophy size={80} strokeWidth={1.5} />
          </div>
          
          <h2 className="text-[22px] font-bold text-text uppercase tracking-widest mb-8">
             CHÚC MỪNG BẠN ĐÃ ĐẾN CUỐI KHÓA HỌC
          </h2>

          <div className="flex flex-col items-center gap-2">
            <h1 className={`text-[24px] font-black uppercase ${isPassed ? 'text-success' : 'text-danger'}`}>
              {isPassed ? 'BẠN ĐÃ ĐẠT MÔN HỌC' : 'BẠN CHƯA ĐẠT MÔN HỌC'}
            </h1>
            <div className="flex items-center gap-2 text-[20px] font-bold text-text">
              ĐIỂM CỦA BẠN: <span className="font-black text-[28px]">{score}/100</span>
            </div>
          </div>
        </div>

        {/* Course Overview Table - NA NA THEO ANH */}
        <div className="p-8 md:p-12">
          <div className="mb-10">
            <h3 className="text-[14px] font-bold text-text mb-4">Tổng quan điểm khóa học</h3>
            <div className="border border-gray-200 rounded-md overflow-hidden">
              <div className="flex bg-primary/5">
                <div className="w-1/3 px-4 py-3 border-r border-gray-200 font-bold text-gray-500 text-[13px]">Điểm</div>
                <div className="flex-1 px-4 py-3 text-[13px] font-bold text-text">{score}/100</div>
              </div>
            </div>
          </div>

          <div className="mb-10">
            <h3 className="text-[14px] font-bold text-text mb-4">Chi tiết kết quả</h3>
            <div className="w-full border border-gray-200 overflow-hidden rounded-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-primary/5 text-gray-500 text-[12px] uppercase">
                    <th className="px-4 py-3 font-bold border-r border-gray-200">Tên tiêu chí</th>
                    <th className="px-4 py-3 font-bold border-r border-gray-200 text-center w-24">Điểm (/100)</th>
                    <th className="px-4 py-3 font-bold text-center w-24">Đạt</th>
                  </tr>
                </thead>
                <tbody className="text-[13px] text-text">
                  <tr className="border-t border-gray-200">
                    <td className="px-4 py-4 border-r border-gray-200 font-bold">BÀI TẬP TRẮC NGHIỆM CUỐI KHÓA</td>
                    <td className="px-4 py-4 border-r border-gray-200 text-center font-bold">{score}</td>
                    <td className="px-4 py-4 flex justify-center items-center">
                      {isPassed ? (
                        <Check size={18} className="text-success font-bold" strokeWidth={3} />
                      ) : (
                        <XCircle size={18} className="text-danger" />
                      )}
                    </td>
                  </tr>
                  <tr className="border-t border-gray-200 bg-gray-50/50">
                    <td className="px-4 py-4 border-r border-gray-200 font-bold">TỔNG KẾT KHÓA HỌC: {courseTitle}</td>
                    <td className="px-4 py-4 border-r border-gray-200 text-center font-bold">{score}</td>
                    <td className="px-4 py-4 flex justify-center items-center">
                      {isPassed ? (
                        <Check size={18} className="text-success" strokeWidth={3} />
                      ) : (
                        <XCircle size={18} className="text-danger" />
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-6 pt-6">
            <button 
              onClick={() => navigate(`/quiz/${id}`, { 
                state: { 
                  mode: 'review', 
                  answers, 
                  shuffledQuestions,
                  score: score
                } 
              })}
              className="px-8 py-3.5 border-2 border-primary text-primary font-bold text-[14px] hover:bg-primary hover:text-white transition-all flex items-center gap-2 rounded-md interactive-button"
            >
              <Search size={18} />
              XEM LẠI BÀI LÀM
            </button>
            
            <button 
              onClick={() => navigate(`/quiz/${id}`)}
              className="px-8 py-3.5 bg-primary text-white font-bold text-[14px] hover:bg-secondary transition-all flex items-center gap-2 rounded-md interactive-button"
            >
              <RotateCcw size={18} />
              LÀM LẠI BÀI THI
            </button>

            <button 
              onClick={() => navigate('/')}
              className="px-8 py-3.5 bg-gray-200 text-text font-bold text-[14px] hover:bg-gray-300 transition-all flex items-center gap-2 rounded-md interactive-button"
            >
              <Home size={18} />
              TRANG CHỦ
            </button>
          </div>
        </div>

        {/* Subdued Footer */}
        <div className="py-4 bg-gray-50 text-center border-t border-gray-100 rounded-b-md">
           <p className="text-[11px] text-gray-400 uppercase tracking-widest font-bold">
              KẾT QUẢ ĐÃ ĐƯỢC GHI NHẬN VÀO HỆ THỐNG ĐÀO TẠO • {new Date().toLocaleDateString('vi-VN')}
           </p>
        </div>
      </div>
    </div>
  );
};

export default QuizResult;
