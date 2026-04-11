import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, Bell, Settings, ChevronDown, User as UserIcon, Sparkles, Plus, CheckCircle, XCircle } from 'lucide-react';

const Home = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [isRegistering, setIsRegistering] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    const fetchProgressData = async () => {
      setLoading(true);
      try {
        const progressRes = await api.get('/progress/my-enrollments');
        setQuizzes(progressRes.data);
      } catch (err) {
        console.error('Failed to fetch progress data', err);
      } finally {
        setLoading(false);
      }
    };

    const fetchRecommendations = async () => {
      setLoadingRecs(true);
      try {
        const recRes = await api.get('/courses/recommendations');
        setRecommendations(recRes.data);
      } catch (err) {
        console.error('Failed to fetch recommendations', err);
      } finally {
        setLoadingRecs(false);
      }
    };

    const fetchAllCourses = async () => {
      setLoadingCourses(true);
      try {
        const courseRes = await api.get('/courses');
        setAllCourses(courseRes.data);
      } catch (err) {
        console.error('Failed to fetch courses', err);
      } finally {
        setLoadingCourses(false);
      }
    };

    fetchProgressData();
    fetchRecommendations();
    fetchAllCourses();
  }, []);

  const handleRegisterCourse = async (courseId) => {
    setIsRegistering(true);
    try {
      await api.post(`/enrollments/register/${courseId}`);
      // Refresh dashboard after successful registration
      const progressRes = await api.get('/progress/my-enrollments');
      setQuizzes(progressRes.data);
      // Remove from recommendations list
      setRecommendations(prev => prev.filter(r => r.id !== courseId));
    } catch (err) {
      console.error('Failed to register course', err);
      alert(err.response?.data?.thongBao || 'Có lỗi xảy ra khi đăng ký!');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleCreateTestProfile = async () => {
    try {
      await api.post('/courses/test-profile');
      alert('Đã cập nhật profile mẫu! Đang tải lại gợi ý cho bạn...');
      // Refresh recommendations
      const recRes = await api.get('/courses/recommendations');
      setRecommendations(recRes.data);
    } catch (err) {
      console.error('Failed to update test profile', err);
    }
  };

  const [activeHomeTab, setActiveHomeTab] = useState('learning'); // 'learning', 'failed', 'catalog'

  const handleStartQuiz = (id) => {
    navigate(`/quiz/${id}`);
  };

  const filteredEnrollments = quizzes.filter(q => {
    const matchesSearch = q.courseTitle?.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeHomeTab === 'failed') {
      // Chỉ hiện bài thi chưa đạt (điểm < 80 hoặc chưa có điểm)
      return q.maxScore === null || q.maxScore < 80;
    }
    // Mặc định hiện tất cả đang học
    return true;
  });

  // SVG representation of the ETEP Cover
  const EtepCover = () => (
    <div className="w-full h-full bg-[#69c0ff] relative flex flex-col items-center justify-center overflow-hidden font-sans">
      <div className="absolute top-4 left-4 text-white font-bold text-2xl tracking-widest opacity-80">PRO</div>
      <div className="w-[120px] h-[90px] relative mt-2">
        <div className="absolute inset-x-0 bottom-4 top-0 bg-[#003a8c] border-4 border-white rounded-[4px] z-10 flex">
           {/* Monitor Screen Elements */}
           <div className="w-1/3 border-r border-[#40a9ff] h-full flex flex-col p-1 gap-1">
             <div className="bg-[#40a9ff] w-full h-2 rounded-sm"></div>
             <div className="bg-[#40a9ff] w-full h-2 rounded-sm"></div>
             <div className="bg-[#40a9ff] w-full h-2 rounded-sm opacity-50"></div>
           </div>
           <div className="w-2/3 h-full bg-white flex flex-col p-2 gap-1.5 justify-center items-start overflow-hidden">
              <div className="flex items-center gap-1 w-full"><div className="w-2 h-2 rounded-sm bg-[#52c41a]"></div><div className="w-3/4 h-1.5 rounded-full bg-gray-200"></div></div>
              <div className="flex items-center gap-1 w-full"><div className="w-2 h-2 rounded-sm bg-[#52c41a]"></div><div className="w-3/4 h-1.5 rounded-full bg-gray-200"></div></div>
              <div className="flex items-center gap-1 w-full"><div className="w-2 h-2 rounded-sm bg-gray-300"></div><div className="w-1/2 h-1.5 rounded-full bg-gray-200"></div></div>
           </div>
        </div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-4 bg-white z-0"></div>
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-16 h-1 bg-white rounded-t-sm z-0"></div>
      </div>
      <div className="mt-auto mb-3 text-[#003a8c] font-black text-xl tracking-wider">KỸ NĂNG SỐ</div>
      {/* Decorative circles */}
      <div className="absolute bottom-2 left-2 w-8 h-8 rounded-full bg-white/20"></div>
      <div className="absolute bottom-10 left-8 w-4 h-4 rounded-full bg-white/20"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50/50 font-sans text-[14px] text-gray-900">
      
      {/* Banner Top (Bộ Giáo Dục) */}
      <div className="bg-white border-b border-gray-200 relative shadow-sm">
        <div className="max-w-[1240px] mx-auto py-4 md:py-0 md:h-[100px] px-4 flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-blue-50/50"></div>
          <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4 z-10 w-full">
             <div className="w-10 h-10 md:w-12 md:h-12 bg-red-600 rounded-full flex items-center justify-center text-yellow-500 font-bold text-lg md:text-xl relative shrink-0 shadow-sm border border-red-700/50">
               <span className="absolute transform -translate-y-[1px] md:-translate-y-[2px]">★</span>
             </div>
             <div className="flex flex-col items-center md:items-start text-center md:text-left">
               <div className="text-[13px] md:text-[15px] font-bold text-red-700 uppercase tracking-wide">Nền tảng Học tập Suốt đời</div>
               <div className="text-[16px] md:text-[24px] font-black text-[#0050b3] uppercase tracking-tight mt-0.5 leading-snug">
                 Dành cho công nhân khu công nghiệp & chuyển đổi số
               </div>
             </div>
          </div>
        </div>
        <div className="w-full bg-red-50 text-red-800 text-center px-4 py-2 text-[13px] md:text-[14px] font-medium border-y border-red-100">
          Chương trình rèn luyện <strong>Kỹ năng sống & Số hóa</strong>. Nếu cần trợ giúp, vui lòng <a href="#" className="underline font-semibold hover:text-red-900 transition-colors">bấm vào đây</a>.
        </div>
      </div>

      {/* Nav 1 (White Nav) */}
      <nav className="bg-white px-4 md:px-6 h-[56px] flex items-center justify-between border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="hidden md:flex items-center gap-6 text-gray-600 text-[14px] font-medium">
           <a href="#" className="hover:text-black transition-colors">Trang chủ</a>
           <a href="#" className="text-[#0050b3] font-semibold">Khóa học</a>
           <a href="#" className="hover:text-black transition-colors">Thư viện Số</a>
           <a href="#" className="hover:text-black transition-colors">Khảo sát</a>
           <a href="#" className="hover:text-black transition-colors">Cộng đồng</a>
           <a href="#" className="hover:text-black transition-colors">Hỗ trợ</a>
        </div>

        {/* Mobile menu title */}
        <div className="md:hidden font-bold text-gray-900 border border-gray-200 px-3 py-1.5 rounded-md text-xs shadow-sm bg-gray-50 flex items-center gap-2">
            Danh mục
        </div>
        
        <div className="flex items-center gap-3">
          <div className="text-gray-500 text-[13px] hidden md:flex items-center gap-2 font-medium">
            Giai đoạn <select className="border border-gray-200 rounded-md px-2 py-1 outline-none bg-transparent hover:bg-gray-50 focus:ring-1 focus:ring-gray-300 transition-all font-medium text-gray-700 shadow-sm"><option>2025 - 2030</option></select>
          </div>
          <button className="text-gray-500 hover:text-gray-900 p-1.5 rounded-md hover:bg-gray-100 transition-colors">
             <Bell size={18} strokeWidth={2.5} />
          </button>
          
          {/* User Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 hover:bg-gray-50 py-1 px-1 md:pr-2 md:pl-1 rounded-full border border-transparent md:border-gray-200 transition-colors md:shadow-sm"
            >
              <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 text-gray-700 flex items-center justify-center font-bold text-sm">
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
              <span className="hidden md:block text-[14px] text-gray-700 font-semibold max-w-[100px] truncate">
                {user?.username}
              </span>
              <ChevronDown size={14} className="text-gray-500 hidden md:block" strokeWidth={2.5} />
            </button>
            
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-2.5 border-b border-gray-100 mb-1 bg-gray-50/50 rounded-t-lg">
                  <div className="font-semibold text-gray-900">{user?.username}</div>
                  <div className="text-[12px] text-gray-500 font-medium">{user?.roles?.includes('ROLE_ADMIN') ? 'Quản trị viên' : 'Học viên'}</div>
                </div>
                {user?.roles?.includes('ROLE_ADMIN') && (
                  <button onClick={() => navigate('/admin')} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 text-[14px] flex items-center gap-2 font-medium transition-colors">
                    <Settings size={16} className="text-gray-500" /> Trang quản trị
                  </button>
                )}
                <button onClick={logout} className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 text-[14px] flex items-center gap-2 font-medium transition-colors">
                  <LogOut size={16} className="text-red-500" /> Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Nav 2 (Green Nav) */}
      <div className="bg-[#0050b3] px-0 md:px-6 relative shadow-md">
        <div className="flex items-center text-white text-[14px] font-medium overflow-x-auto no-scrollbar px-4 md:px-0 scroll-smooth border-b border-[#003a8c]">
          <button 
            onClick={() => setActiveHomeTab('learning')}
            className={`py-3.5 px-4 md:px-5 whitespace-nowrap transition-colors relative font-semibold hover:text-white ${activeHomeTab === 'learning' ? 'text-white' : 'text-blue-200'}`}
          >
            Đang Học
            {activeHomeTab === 'learning' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-yellow-400 shadow-sm rounded-t-md"></div>}
          </button>
          
          <button 
            onClick={() => setActiveHomeTab('failed')}
            className={`py-3.5 px-4 md:px-5 whitespace-nowrap transition-colors relative font-semibold hover:text-white ${activeHomeTab === 'failed' ? 'text-white' : 'text-blue-200'}`}
          >
            Chưa Đạt
            {activeHomeTab === 'failed' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-yellow-400 shadow-sm rounded-t-md"></div>}
          </button>

          <button 
            onClick={() => setActiveHomeTab('catalog')}
            className={`py-3.5 px-4 md:px-5 whitespace-nowrap transition-colors relative font-semibold hover:text-white ${activeHomeTab === 'catalog' ? 'text-white' : 'text-blue-200'}`}
          >
            Đăng ký Khóa học
            {activeHomeTab === 'catalog' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-yellow-400 shadow-sm rounded-t-md"></div>}
          </button>
          <a href="#" className="py-3.5 px-4 md:px-5 text-blue-200 hover:text-white whitespace-nowrap transition-colors font-semibold">Lộ trình Thăng tiến</a>
          <a href="#" className="py-3.5 px-4 md:px-5 text-blue-200 hover:text-white whitespace-nowrap transition-colors font-semibold">Chương trình Kỹ năng</a>
        </div>
      </div>

      <main className="max-w-[1100px] mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h2 className="text-[24px] font-bold tracking-tight text-gray-900">
             {activeHomeTab === 'failed' ? 'Bài thi chưa đạt' : 
              activeHomeTab === 'catalog' ? 'Khám phá tất cả khóa học' : 'Bài đang học'}
          </h2>
          {activeHomeTab !== 'catalog' && (
            <button 
              onClick={() => setActiveHomeTab('catalog')}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0050b3] disabled:pointer-events-none disabled:opacity-50 bg-[#0050b3] text-white shadow-sm hover:bg-[#0050b3]/90 h-9 px-4 py-2 w-full sm:w-auto"
            >
              Đăng ký học khóa mới
            </button>
          )}
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-full">
            <input 
              type="text" 
              placeholder="Tìm kiếm tên khóa học..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex h-11 w-full rounded-md border border-gray-200 bg-white px-4 py-2 text-[14px] shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0050b3] disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </div>

        {/* Course List Wrapper */}
        <div className="space-y-6">
          {loading || loadingCourses ? (
             <div className="py-20 text-center text-gray-500 font-medium">Đang tải dữ liệu...</div>
          ) : activeHomeTab === 'catalog' ? (
            /* VIEW: CATALOG (KHÁM PHÁ) */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {allCourses
                .filter(course => !quizzes.some(en => en.courseId === course.id))
                .filter(course => course.title?.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((course, idx) => (
                  <div key={course.id || idx} className="bg-white border border-gray-200 shadow-sm rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-col group">
                    <div className="h-[180px] bg-gray-100 relative overflow-hidden">
                      {course.imageUrl ? (
                        <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <EtepCover />
                      )}
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="bg-[#52c41a] text-white px-2 py-0.5 text-[10px] font-bold uppercase rounded-md shadow-sm border border-[#389e0d]/30">Mới</span>
                        <span className="bg-white text-gray-700 px-2 py-0.5 text-[10px] font-bold uppercase rounded-md shadow-sm border border-gray-200">{course.level || 'Cơ bản'}</span>
                      </div>
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col bg-white">
                      <h4 className="text-[17px] font-bold text-gray-900 mb-2 line-clamp-2 h-12 group-hover:text-[#0050b3] transition-colors leading-snug">
                        {course.title}
                      </h4>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-yellow-500"></div>
                        <span className="text-[12px] font-semibold text-gray-500 uppercase tracking-wider">{course.category?.name || 'Kỹ năng số'}</span>
                      </div>
                      <p className="text-[13px] text-gray-500 line-clamp-2 mb-6 flex-1 italic leading-relaxed">
                        {course.description || 'Chương trình chuẩn hóa kỹ năng dành cho công nhân trong kỳ nguyên số.'}
                      </p>
                      
                      <button 
                        onClick={() => handleRegisterCourse(course.id)}
                        disabled={isRegistering}
                        className="inline-flex items-center justify-center rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0050b3] disabled:pointer-events-none disabled:opacity-50 bg-[#0050b3] text-white shadow-sm hover:bg-[#0050b3]/90 w-full h-10 px-4 py-2"
                      >
                        {isRegistering ? 'ĐANG ĐĂNG KÝ...' : 'ĐĂNG KÝ NGAY'}
                      </button>
                    </div>
                  </div>
                ))
              }
              {allCourses.filter(course => !quizzes.some(en => en.courseId === course.id)).length === 0 && (
                <div className="col-span-full py-16 text-center bg-gray-50/50 border border-dashed border-gray-300 rounded-xl shadow-sm">
                    <p className="text-gray-500 font-medium">Bạn đã đăng ký tất cả khóa học hiện có! Chúc mừng bạn.</p>
                </div>
              )}
            </div>
          ) : filteredEnrollments.length > 0 ? (
            <div className="flex flex-col gap-4">
              {filteredEnrollments.map((en, index) => {
                const progress = en.progressPercent || 0;
                const score = en.maxScore !== null ? en.maxScore : '--';
                const enrollDate = en.enrolledAt ? new Date(en.enrolledAt) : new Date();
                const deadline = `${enrollDate.getDate()} Tháng ${enrollDate.getMonth() + 1}, ${enrollDate.getFullYear()}`;

                return (
                  <div key={en.courseId} className="flex flex-col sm:flex-row gap-5 p-4 sm:p-5 border border-gray-200 rounded-xl bg-white shadow-sm hover:shadow-md transition-all">
                    <div 
                      className="w-full sm:w-[260px] h-[160px] shrink-0 cursor-pointer rounded-lg overflow-hidden border border-gray-100"
                      onClick={() => handleStartQuiz(en.courseId)}
                    >
                      {en.courseImageUrl ? (
                        <img src={en.courseImageUrl} alt={en.courseTitle} className="w-full h-full object-cover transition-transform hover:scale-105 duration-300" />
                      ) : (
                        <EtepCover />
                      )}
                    </div>
                    
                    <div className="flex-1 flex flex-col">
                      <div className="flex flex-wrap justify-between items-start mb-2 gap-2">
                        <span className="text-[12px] font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">Bắt đầu: {deadline}</span>
                        <div className="flex items-center gap-2">
                          {score !== '--' && Number(score) >= 80 ? (
                            <span className="text-[12px] font-bold text-green-700 flex items-center gap-1 bg-green-50 px-2.5 py-1 rounded-md border border-green-200 shadow-sm">
                              <CheckCircle className="w-3.5 h-3.5" />
                              Đạt
                            </span>
                          ) : (
                            <span className="text-[12px] font-bold text-gray-600 flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-md border border-gray-200 shadow-sm">
                              <XCircle className="w-3.5 h-3.5" />
                              Chưa đạt
                            </span>
                          )}
                          <span className="text-[12px] font-semibold text-gray-600 border border-gray-200 bg-white shadow-sm px-2.5 py-1 rounded-md">
                             Điểm: <strong className={score !== '--' ? (Number(score) >= 80 ? "text-green-600" : "text-red-500") : ""}>{score}/100</strong>
                          </span>
                        </div>
                      </div>
                      
                      <h3 className="text-[18px] font-bold text-gray-900 mt-1 mb-2 hover:text-[#0050b3] cursor-pointer transition-colors leading-snug" onClick={() => handleStartQuiz(en.courseId)}>
                         {en.courseTitle}
                      </h3>
                      
                      <div className="mb-auto">
                        <span className="bg-blue-50 text-[#0050b3] px-2.5 py-1 text-[11px] font-bold border border-blue-200 rounded-md uppercase tracking-wide">
                          {en.categoryName || 'Kỹ năng'}
                        </span>
                      </div>
                      
                      <div className="mt-5 w-full bg-gray-100 rounded-xl p-3 border border-gray-200/60">
                        <div className="flex justify-between items-center mb-1.5">
                           <span className="text-[12px] font-semibold text-gray-600">Tiến độ khóa học</span>
                           <span className="text-[12px] font-bold text-gray-900">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 h-[6px] rounded-full overflow-hidden">
                          <div 
                            className="bg-[#0050b3] h-full rounded-full transition-all duration-1000 ease-out"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 border border-dashed border-gray-300 rounded-xl text-center bg-gray-50/50 shadow-sm">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-gray-100">
                <Sparkles className="w-8 h-8 text-yellow-500" />
              </div>
              <h3 className="text-[18px] font-semibold text-gray-900 mb-2 tracking-tight">Sẵn sàng để bắt đầu chưa?</h3>
              <p className="text-gray-500 text-[14px] mb-6 max-w-[320px] mx-auto">
                Bạn chưa đăng ký khóa học nào. Hãy xem các gợi ý bên dưới để bắt đầu lộ trình học tập của mình.
              </p>
            </div>
          )}

          {/* Recommendations Section */}
          {(loadingRecs || recommendations.length > 0) && (
            <div className="mt-12">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-7 bg-[#1677ff] rounded-full shadow-sm"></div>
                  <div>
                    <h2 className="text-[20px] font-bold text-gray-900 tracking-tight flex items-center gap-2">
                      Gợi ý lộ trình thăng tiến <Sparkles className="w-5 h-5 text-yellow-500" />
                    </h2>
                    <p className="text-[13px] font-medium text-gray-500">Dựa trên sở thích & trình độ của bạn</p>
                  </div>
                </div>
                
                {!loadingRecs && (
                  <button 
                    onClick={handleCreateTestProfile}
                    className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gray-300 bg-white border border-gray-200 shadow-sm hover:bg-gray-50 hover:text-gray-900 h-9 px-4 py-2 w-full sm:w-auto text-gray-600"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Thử Profile ảo (test AI)
                  </button>
                )}
              </div>
              
              {loadingRecs ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 opacity-60">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="bg-gray-100 border border-gray-200 h-[300px] animate-pulse rounded-xl shadow-sm"></div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recommendations.map((item, idx) => {
                    const course = item.course;
                    const reason = item.aiReason;
                    
                    return (
                      <div key={course.id || idx} className="bg-white border border-gray-200 shadow-sm rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-col group">
                        <div className="h-[160px] bg-gray-100 relative group-hover:opacity-95 transition-opacity overflow-hidden">
                          {course.imageUrl ? (
                            <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                               <EtepCover />
                            </div>
                          )}
                          <div className="absolute top-3 left-3">
                             <span className="bg-white text-gray-900 px-2 py-1 text-[10px] font-bold uppercase rounded-md shadow-sm border border-gray-200">
                               {course.level || 'Cơ bản'}
                             </span>
                          </div>
                        </div>
                        
                        <div className="p-5 flex-1 flex flex-col">
                          <h4 className="text-[16px] font-bold text-gray-900 mb-2 line-clamp-2 h-12 group-hover:text-[#0050b3] transition-colors leading-snug">
                            {course.title}
                          </h4>
                          
                          <div className="mb-4">
                             <p className="text-[12px] text-yellow-700 font-medium bg-yellow-50 border border-yellow-200/60 p-2.5 rounded-lg leading-relaxed shadow-sm">
                               <span className="font-bold">✨ AI Gợi ý:</span> {reason}
                             </p>
                          </div>
                          
                          <p className="text-[13px] text-gray-500 line-clamp-2 mb-6 flex-1 font-medium leading-relaxed">
                            {course.description || 'Học kỹ năng này để cải thiện hiệu suất công việc và thăng tiến trong sự nghiệp.'}
                          </p>
                          
                          <button 
                            onClick={() => handleRegisterCourse(course.id)}
                            disabled={isRegistering}
                            className="inline-flex items-center justify-center rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0050b3] disabled:pointer-events-none disabled:opacity-50 bg-[#0050b3] text-white shadow-sm hover:bg-[#0050b3]/90 w-full h-10 px-4 py-2"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Đăng ký ngay
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
export default Home;
