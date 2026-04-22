import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { 
  CheckCircle2, XCircle, ArrowLeft, RotateCcw, 
  Home, Trophy, Star, ChevronRight, Award, FileText, Search,
  Check, Plus, Sparkles
} from 'lucide-react';
import api from '../api/axios';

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

  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    const fetchRecs = async () => {
      setLoadingRecs(true);
      try {
        const [courseRes, recRes] = await Promise.all([
          api.get('/courses'),
          api.get('/ai/recommendations')
        ]);

        if (recRes.data && recRes.data.recommended_ids) {
          const recommendedIds = recRes.data.recommended_ids;
          const fullRecs = courseRes.data
            .filter(c => recommendedIds.includes(c.id))
            .map(c => ({
              ...c,
              aiReason: recRes.data.reason || "Phù hợp với mục tiêu thăng tiến của bạn"
            }));
          setRecommendations(fullRecs);
        }
      } catch (err) {
        console.error('Failed to fetch recommendations', err);
      } finally {
        setLoadingRecs(false);
      }
    };

    fetchRecs();
  }, []);

  const handleRegisterCourse = async (courseId) => {
    try {
      await api.post(`/enrollments/register/${courseId}`);
      alert('Đăng ký thành công! Hãy bắt đầu học ngay.');
      navigate(`/quiz/${courseId}`);
    } catch (err) {
      alert(err.response?.data?.thongBao || 'Có lỗi khi đăng ký!');
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f6] font-sans text-[14px] flex flex-col items-center py-12 px-4">
      
      <div className="w-full max-w-[900px] bg-white border border-[#e0e0e0] shadow-sm flex flex-col animate-in fade-in duration-700">
        
        {/* Header Section with Trophy */}
        <div className="py-12 border-b border-[#eeeeee] flex flex-col items-center">
          <div className="mb-6 text-[#008080]">
            <Trophy size={80} strokeWidth={1.5} />
          </div>
          
          <h2 className="text-[22px] font-bold text-[#333] uppercase tracking-[0.1em] mb-8">
             {isPassed ? 'BẠN ĐÃ HOÀN THÀNH KHÓA HỌC XUẤT SẮC' : 'KẾT QUẢ BÀI THI CỦA BẠN'}
          </h2>

          <div className="flex flex-col items-center gap-2">
            <h1 className={`text-[24px] font-bold uppercase ${isPassed ? 'text-[#008080]' : 'text-[#ff4d4f]'}`}>
              {isPassed ? 'BẠN ĐÃ ĐẠT MÔN HỌC' : 'BẠN CHƯA ĐẠT MÔN HỌC'}
            </h1>
            <div className="flex items-center gap-2 text-[20px] font-medium text-[#333]">
              ĐIỂM CỦA BẠN: <span className="font-bold text-[28px]">{score}/100</span>
            </div>
          </div>
        </div>

        {/* Course Overview Table - NA NA THEO ANH */}
        <div className="p-8 md:p-12">
          <div className="mb-10">
            <h3 className="text-[14px] font-bold text-[#333] mb-4">Tổng quan điểm khóa học</h3>
            <div className="border border-[#d9d9d9]">
              <div className="flex bg-[#f0f9f9]">
                <div className="w-1/3 px-4 py-3 border-r border-[#d9d9d9] font-medium text-[#595959] text-[13px]">Điểm</div>
                <div className="flex-1 px-4 py-3 text-[13px] font-bold text-[#333]">{score}/100</div>
              </div>
            </div>
          </div>

          <div className="mb-10">
            <h3 className="text-[14px] font-bold text-[#333] mb-4">Chi tiết kết quả</h3>
            <div className="w-full border border-[#d9d9d9] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f0f9f9] text-[#595959] text-[12px] uppercase">
                    <th className="px-4 py-3 font-bold border-r border-[#d9d9d9]">Nội dung đánh giá</th>
                    <th className="px-4 py-3 font-bold border-r border-[#d9d9d9] text-center w-24">Điểm</th>
                    <th className="px-4 py-3 font-bold text-center w-24">Kết quả</th>
                  </tr>
                </thead>
                <tbody className="text-[13px] text-[#333]">
                  <tr className="border-t border-[#d9d9d9]">
                    <td className="px-4 py-4 border-r border-[#d9d9d9] font-medium">BÀI THI CUỐI KHÓA: {courseTitle}</td>
                    <td className="px-4 py-4 border-r border-[#d9d9d9] text-center font-bold">{score}</td>
                    <td className="px-4 py-4 flex justify-center items-center">
                      {isPassed ? (
                        <Check size={18} className="text-[#008080] font-bold" strokeWidth={4} />
                      ) : (
                        <XCircle size={18} className="text-[#ff4d4f]" />
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* AI RECOMMENDATIONS SECTION */}
          {recommendations.length > 0 && (
            <div className="mb-12 animate-in slide-in-from-bottom-4 duration-1200 delay-300">
              <div className="flex items-center gap-2 mb-6 border-b pb-2 border-dashed border-[#008080]">
                <Sparkles className="text-[#008080]" size={20} />
                <h3 className="text-[16px] font-black text-[#008080] uppercase">Gợi ý khóa học tiếp theo cho bạn</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {recommendations.map((course, idx) => (
                  <div key={course.id || idx} className="border border-[#e0e0e0] p-4 flex flex-col hover:border-[#008080] transition-colors rounded-lg bg-[#f9fbfb]">
                    <div className="flex items-start gap-4 mb-3">
                      <div className="w-20 h-20 bg-gray-100 shrink-0 rounded overflow-hidden shadow-inner">
                        <img src={course.imageUrl || 'https://via.placeholder.com/80'} alt={course.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-[14px] font-bold text-[#333] mb-1 line-clamp-2">{course.title}</h4>
                        <div className="bg-[#e6f7ff] text-[#0050b3] px-2 py-0.5 text-[10px] font-bold inline-block rounded uppercase">
                          {course.category?.name || 'Kỹ năng số'}
                        </div>
                      </div>
                    </div>
                    <p className="text-[12px] text-[#008080] font-medium italic mb-4">
                      " {course.aiReason} "
                    </p>
                    <button 
                      onClick={() => handleRegisterCourse(course.id)}
                      className="mt-auto w-full py-2 bg-[#008080] text-white font-bold text-[13px] rounded hover:bg-[#006666] flex items-center justify-center gap-2 transition-all shadow-sm"
                    >
                      <Plus size={14} /> ĐĂNG KÝ HỌC NGAY
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-4 pt-6 border-t border-[#f0f0f0]">
            <button 
              onClick={() => navigate(`/quiz/${id}`, { 
                state: { 
                  mode: 'review', 
                  answers, 
                  shuffledQuestions,
                  score: score
                } 
              })}
              className="px-6 py-3 border border-[#d9d9d9] text-[#595959] font-bold text-[13px] hover:border-[#008080] hover:text-[#008080] transition-all flex items-center gap-2 bg-white"
            >
              <Search size={16} /> XEM LẠI BÀI
            </button>
            
            {!isPassed && (
              <button 
                onClick={() => navigate(`/quiz/${id}`)}
                className="px-6 py-3 bg-[#008080] text-white font-bold text-[13px] hover:bg-[#006666] transition-all flex items-center gap-2 shadow-md"
              >
                <RotateCcw size={16} /> LÀM LẠI BÀI THI
              </button>
            )}

            <button 
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-[#595959] text-white font-bold text-[13px] hover:bg-[#333] transition-all flex items-center gap-2 shadow-md"
            >
              <Home size={16} /> VỀ TRANG CHỦ
            </button>
          </div>
        </div>

        {/* Subdued Footer */}
        <div className="py-4 bg-[#f9f9f9] text-center border-t border-[#eeeeee]">
           <p className="text-[11px] text-[#999] uppercase tracking-wider font-medium">
              KẾT QUẢ ĐÃ ĐƯỢC GHI NHẬN VÀO HỆ THỐNG ĐÀO TẠO • {new Date().toLocaleDateString('vi-VN')}
           </p>
        </div>
      </div>
    </div>
  );
};

export default QuizResult;
