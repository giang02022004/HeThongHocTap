import React from 'react';
import { HeartPulse, ShieldCheck, Wallet, PlayCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const microLessons = [
// ... (rest of the content remains)
  {
    id: 1,
    title: "Hiểu rõ bảng lương của bạn",
    description: "Cách đọc các khoản phụ cấp, bảo hiểm và tiền tăng ca trên phiếu lương.",
    duration: "3 phút",
    icon: <Wallet className="w-6 h-6 text-emerald-500" />,
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-100"
  },
  {
    id: 2,
    title: "Kỹ năng sơ cấp cứu tại xưởng",
    description: "Các bước xử lý nhanh khi gặp tai nạn lao động phổ biến.",
    duration: "5 phút",
    icon: <HeartPulse className="w-6 h-6 text-red-500" />,
    bgColor: "bg-red-50",
    borderColor: "border-red-100"
  },
  {
    id: 3,
    title: "An toàn điện trong sản xuất",
    description: "Những quy tắc vàng để bảo vệ bản thân khi làm việc với máy móc.",
    duration: "4 phút",
    icon: <ShieldCheck className="w-6 h-6 text-blue-500" />,
    bgColor: "bg-blue-50",
    borderColor: "border-blue-100"
  }
];

const MicroLearningShelf = () => {
  const navigate = useNavigate();

  return (
    <div className="my-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Thư viện Kỹ năng sống</h2>
          <p className="text-sm text-gray-500 italic">Học nhanh 2-5 phút mỗi ngày</p>
        </div>
        <button 
          onClick={() => navigate('/life-skills')}
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Xem tất cả
        </button>
      </div>

      <div className="flex overflow-x-auto pb-4 gap-4 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        {microLessons.map((lesson) => (
          <div 
            key={lesson.id}
            className={`flex-none w-72 p-5 rounded-2xl border ${lesson.borderColor} ${lesson.bgColor} hover:shadow-md transition-all cursor-pointer group`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-white rounded-xl shadow-sm">
                {lesson.icon}
              </div>
              <div className="flex items-center gap-1 px-3 py-1 bg-white/80 rounded-full text-xs font-semibold text-gray-600">
                <Clock className="w-3 h-3" />
                {lesson.duration}
              </div>
            </div>
            
            <h3 className="font-bold text-gray-800 mb-2 group-hover:text-blue-600 transition-colors">
              {lesson.title}
            </h3>
            <p className="text-sm text-gray-600 line-clamp-2 mb-4">
              {lesson.description}
            </p>
            
            <button className="flex items-center gap-2 text-sm font-bold text-gray-700 bg-white px-4 py-2 rounded-lg shadow-sm hover:bg-gray-50 active:scale-95 transition-all">
              <PlayCircle className="w-4 h-4 text-blue-600" />
              Học ngay
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MicroLearningShelf;
