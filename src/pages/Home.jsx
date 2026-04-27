import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, Bell, Settings, ChevronDown, User as UserIcon, Sparkles, Plus, CheckCircle, XCircle, Award, TrendingUp, GraduationCap } from 'lucide-react';

const Home = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [showCert, setShowCert] = useState(null);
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

    const fetchLeaderboard = async () => {
      try {
        const res = await api.get('/progress/leaderboard');
        setLeaderboard(res.data);
      } catch (err) {
        console.error('Failed to fetch leaderboard', err);
      }
    };

    fetchProgressData();
    fetchRecommendations();
    fetchAllCourses();
    fetchLeaderboard();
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

    const isFailed = q.maxScore !== null && q.maxScore < 80;
    const isCompleted = q.progressPercent === 100 && q.maxScore !== null && q.maxScore >= 80;

    if (activeHomeTab === 'failed') return isFailed;
    if (activeHomeTab === 'completed') return isCompleted;
    if (activeHomeTab === 'learning') return !isFailed && !isCompleted;
    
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
    <div className="min-h-screen bg-gray-50 font-inter text-text">
      
      {/* Top Navigation */}
      <nav className="bg-surface px-4 md:px-8 min-h-[64px] flex items-center justify-between border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center gap-6">
          <div className="font-bold text-lg md:text-xl text-primary tracking-tight">
            Nền tảng Học tập
          </div>
          
          <div className="hidden md:flex items-center gap-1 border-l border-gray-200 pl-6 text-[14px] text-gray-500 font-medium">
            <button 
              onClick={() => { setActiveHomeTab('learning'); window.scrollTo({top: 0, behavior: 'smooth'}); }} 
              className={`px-3 py-1.5 rounded-md transition-colors ${activeHomeTab === 'learning' ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-gray-100 hover:text-gray-900'}`}
            >
              Đang Học
            </button>
            <button 
              onClick={() => { setActiveHomeTab('completed'); window.scrollTo({top: 0, behavior: 'smooth'}); }} 
              className={`px-3 py-1.5 rounded-md transition-colors ${activeHomeTab === 'completed' ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-gray-100 hover:text-gray-900'}`}
            >
              Đã Hoàn Thành
            </button>
            <button 
              onClick={() => { setActiveHomeTab('failed'); window.scrollTo({top: 0, behavior: 'smooth'}); }} 
              className={`px-3 py-1.5 rounded-md transition-colors ${activeHomeTab === 'failed' ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-gray-100 hover:text-gray-900'}`}
            >
              Chưa Đạt
            </button>
            <button 
              onClick={() => { setActiveHomeTab('catalog'); window.scrollTo({top: 0, behavior: 'smooth'}); }} 
              className={`px-3 py-1.5 rounded-md transition-colors ${activeHomeTab === 'catalog' ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-gray-100 hover:text-gray-900'}`}
            >
              Đăng ký Khóa học
            </button>
            <button 
              onClick={() => navigate('/career-pathway')}
              className="px-3 py-1.5 rounded-md transition-colors hover:bg-gray-100 hover:text-gray-900"
            >
              Lộ trình Thăng tiến
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button className="text-gray-500 hover:text-primary transition-colors relative p-2">
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full border border-surface"></span>
          </button>
          
          {/* User Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 hover:bg-gray-100 py-1.5 px-2 rounded-md transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center font-bold text-sm overflow-hidden border border-gray-200">
                {user?.avatar ? (
                  <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.username?.charAt(0).toUpperCase() || 'U'
                )}
              </div>
              <span className="text-[14px] text-gray-700 font-medium max-w-[120px] truncate hidden md:block">
                {user?.username}
              </span>
              <ChevronDown size={16} className="text-gray-400" />
            </button>
            
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-56 bg-surface rounded-md soft-shadow border border-gray-100 py-2 z-50">
                <div className="px-4 py-3 border-b border-gray-100 mb-1">
                  <div className="font-bold text-gray-900">{user?.username}</div>
                  <div className="text-[12px] text-gray-500">{user?.roles?.includes('ROLE_ADMIN') ? 'Quản trị viên' : 'Học viên'}</div>
                </div>
                <button onClick={() => { setMenuOpen(false); navigate('/profile'); }} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50 text-[14px] flex items-center gap-2 transition-colors">
                  <UserIcon size={16} className="text-gray-400" /> Quản lý tài khoản
                </button>
                {user?.roles?.includes('ROLE_ADMIN') && (
                  <button onClick={() => navigate('/admin')} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50 text-[14px] flex items-center gap-2 transition-colors">
                    <Settings size={16} className="text-gray-400" /> Trang quản trị
                  </button>
                )}
                <button onClick={logout} className="w-full text-left px-4 py-2 text-danger hover:bg-red-50 text-[14px] flex items-center gap-2 transition-colors mt-1 border-t border-gray-100 pt-2">
                  <LogOut size={16} className="text-danger" /> Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-[1100px] mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-text mb-4">
           {activeHomeTab === 'failed' ? 'Bài thi chưa đạt' : 
            activeHomeTab === 'completed' ? 'Khóa học đã hoàn thành' :
            activeHomeTab === 'catalog' ? 'Khám phá tất cả khóa học' : 'Bài đang học'}
        </h2>
        
        {activeHomeTab !== 'catalog' && (
          <button 
            onClick={() => setActiveHomeTab('catalog')}
            className="bg-primary hover:bg-secondary text-white px-5 py-2 font-medium transition-colors text-[14px] mb-6 flex-shrink-0 rounded-md soft-shadow"
          >
            Đăng ký học
          </button>
        )}

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-full">
            <input 
              type="text" 
              placeholder="Nhập tên khóa học" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface px-4 py-3 border border-gray-200 text-[14px] focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm placeholder:text-gray-400 rounded-md transition-all"
            />
          </div>
        </div>

        {/* Course List */}
        <div className="modern-card">
          {loading || loadingCourses ? (
             <div className="py-10 text-center text-gray-500">Đang tải...</div>
          ) : activeHomeTab === 'catalog' ? (
            /* VIEW: CATALOG (KHÁM PHÁ) */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {allCourses
                .filter(course => !quizzes.some(en => en.courseId === course.id))
                .filter(course => course.title?.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((course, idx) => (
                  <div key={course.id || idx} className="bg-surface border border-gray-100 overflow-hidden hover:shadow-lg transition-all flex flex-col group rounded-md soft-shadow">
                    <div className="h-[160px] bg-gray-100 relative overflow-hidden">
                      {course.imageUrl ? (
                        <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <EtepCover />
                      )}
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="bg-success text-white px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm shadow-sm">Mới</span>
                        <span className="bg-white/90 text-gray-700 px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm shadow-sm">{course.level || 'Cơ bản'}</span>
                      </div>
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col">
                      <h4 className="text-[17px] font-bold text-text mb-2 line-clamp-2 h-12 group-hover:text-primary transition-colors leading-snug">
                        {course.title}
                      </h4>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-1.5 h-1.5 rounded-full bg-warning"></div>
                        <span className="text-[12px] font-medium text-gray-500 uppercase tracking-wider">{course.category?.name || 'Kỹ năng số'}</span>
                      </div>
                      <p className="text-[13px] text-gray-500 line-clamp-2 mb-6 flex-1 leading-relaxed">
                        {course.description || 'Chương trình chuẩn hóa kỹ năng dành cho công nhân trong kỳ nguyên số.'}
                      </p>
                      
                      <button 
                        onClick={() => handleRegisterCourse(course.id)}
                        disabled={isRegistering}
                        className="w-full bg-primary hover:bg-secondary disabled:bg-gray-300 text-white py-2.5 text-[14px] font-bold transition-all rounded-md shadow-sm flex items-center justify-center gap-2 interactive-button"
                      >
                        {isRegistering ? 'ĐANG ĐĂNG KÝ...' : 'ĐĂNG KÝ NGAY'}
                      </button>
                    </div>
                  </div>
                ))
              }
              {allCourses.filter(course => !quizzes.some(en => en.courseId === course.id)).length === 0 && (
                <div className="col-span-full py-20 text-center bg-gray-50 border border-gray-200 rounded-md">
                    <p className="text-gray-500 font-medium">Bạn đã đăng ký tất cả khóa học hiện có! Chúc mừng bạn.</p>
                </div>
              )}
            </div>
          ) : filteredEnrollments.length > 0 ? (
            <div className="flex flex-col gap-10">
              {filteredEnrollments.map((en, index) => {
                const progress = en.progressPercent || 0;
                const score = en.maxScore !== null ? en.maxScore : '--';
                const enrollDate = en.enrolledAt ? new Date(en.enrolledAt) : new Date();
                const deadline = `${enrollDate.getDate()} Tháng ${enrollDate.getMonth() + 1}, ${enrollDate.getFullYear()}`;

                return (
                  <div key={en.courseId} className="flex flex-col sm:flex-row gap-6 pt-6 border-t border-gray-100 first:border-0 first:pt-0">
                    <div 
                      className="w-full sm:w-[280px] h-[160px] shrink-0 cursor-pointer shadow-sm relative overflow-hidden rounded-md soft-shadow"
                      onClick={() => handleStartQuiz(en.courseId)}
                    >
                      {en.courseImageUrl ? (
                        <img src={en.courseImageUrl} alt={en.courseTitle} className="w-full h-full object-cover" />
                      ) : (
                        <EtepCover />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[12px] text-gray-500">{deadline}</span>
                        <div className="flex items-center gap-3">
                          {score !== '--' && Number(score) >= 80 ? (
                            <span className="text-[12px] font-bold text-success flex items-center gap-1 bg-success/10 px-2 py-0.5 rounded-md border border-success/20">
                              <CheckCircle className="w-3 h-3" />
                              Đạt
                            </span>
                          ) : (
                            <span className="text-[12px] font-bold text-gray-500 flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200">
                              <XCircle className="w-3 h-3" />
                              Chưa đạt
                            </span>
                          )}
                          <span className="text-[12px] text-gray-600">Điểm: <strong className={score !== '--' ? (Number(score) >= 80 ? "text-success" : "text-danger") : ""}>{score}/100</strong></span>
                        </div>
                      </div>
                      
                      <h3 className="text-[16px] font-bold text-text mb-2 hover:text-primary cursor-pointer transition-colors" onClick={() => handleStartQuiz(en.courseId)}>
                         Khóa học kỹ năng: {en.courseTitle} - Dành cho Công nhân
                      </h3>
                      
                      <div className="mb-6 flex justify-between items-center">
                        <span className="bg-primary/10 text-primary px-2 py-1 text-[11px] font-bold border border-primary/20 uppercase tracking-wide rounded-md">
                          {en.categoryName || 'Kỹ năng'}
                        </span>
                        
                        {score !== '--' && Number(score) >= 80 && (
                          <button 
                             onClick={(e) => { e.stopPropagation(); setShowCert(en); }}
                             className="text-[12px] bg-warning text-white font-bold px-3 py-1.5 rounded-md hover:opacity-90 flex items-center gap-1 shadow-sm transition-colors interactive-button"
                          >
                            <Award className="w-3.5 h-3.5" />
                            In Chứng Chỉ
                          </button>
                        )}
                      </div>
                      
                      <div className="mt-4">
                        <div className="w-full bg-gray-100 h-[6px] rounded-full relative overflow-hidden">
                          <div 
                            className="absolute top-0 left-0 bg-primary h-full rounded-full transition-all duration-1000"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-end mt-1">
                           <span className="text-[11px] font-bold text-text">{progress}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 border border-dashed border-gray-200 rounded-md text-center bg-gray-50/50">
              <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mx-auto mb-4 soft-shadow border border-gray-100">
                <Sparkles className="w-8 h-8 text-warning" />
              </div>
              <h3 className="text-[18px] font-bold text-text mb-2">Sẵn sàng để bắt đầu chưa?</h3>
              <p className="text-gray-500 text-[14px] mb-6 max-w-[320px] mx-auto">
                Bạn chưa đăng ký khóa học nào. Hãy xem các gợi ý bên dưới để bắt đầu lộ trình học tập của mình.
              </p>
            </div>
          )}

          {/* Recommendations Section */}
          {(loadingRecs || recommendations.length > 0) && (
            <div id="recommendations-section" className="mt-16 pt-4">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-6 bg-primary rounded-full"></div>
                  <h2 className="text-[20px] font-bold text-text flex items-center gap-2">
                    Khóa học nổi bật
                  </h2>
                </div>
              </div>
              
              {loadingRecs ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-50">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="bg-gray-50 border border-gray-100 h-[280px] animate-pulse rounded-md"></div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recommendations.map((item, idx) => {
                    const course = item.course;
                    const reason = item.aiReason;
                    
                    return (
                      <div key={course.id || idx} className="bg-surface border border-gray-100 overflow-hidden hover:shadow-md transition-all flex flex-col group rounded-md soft-shadow">
                        <div className="h-[140px] bg-gray-100 relative group-hover:opacity-90 transition-opacity overflow-hidden">
                          {course.imageUrl ? (
                            <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                               <EtepCover />
                            </div>
                          )}
                          <div className="absolute top-3 left-3">
                             <span className="bg-warning text-white px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm shadow-sm">
                               {course.level || 'Cơ bản'}
                             </span>
                          </div>
                        </div>
                        
                        <div className="p-4 flex-1 flex flex-col">
                          <h4 className="text-[15px] font-bold text-text mb-1 line-clamp-2 h-10 group-hover:text-primary transition-colors">
                            {course.title}
                          </h4>
                          
                          <div className="mb-3">
                             <p className="text-[11px] text-success font-medium bg-success/10 border border-success/20 px-2 py-0.5 inline-block rounded-md">
                               {reason}
                             </p>
                          </div>
                          
                          <p className="text-[12px] text-gray-500 line-clamp-2 mb-6 flex-1">
                            {course.description || 'Học kỹ năng này để cải thiện hiệu suất công việc và thăng tiến trong sự nghiệp.'}
                          </p>
                          
                          <button 
                            onClick={() => handleRegisterCourse(course.id)}
                            disabled={isRegistering}
                            className="w-full bg-primary hover:bg-secondary disabled:bg-gray-300 text-white py-2 text-[13px] font-bold transition-all flex items-center justify-center gap-2 rounded-md interactive-button"
                          >
                            <Plus className="w-4 h-4" />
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

          {/* Cải tiến: Bảng Xếp Hạng (Giữ lại để tạo động lực) */}
          <div className="mt-16">
            {/* Bảng Vàng Gamification */}
            <div className="bg-surface border border-gray-100 p-8 rounded-[24px] soft-shadow relative overflow-hidden max-w-[800px] mx-auto">
              <div className="absolute bottom-0 right-0 p-8 opacity-5 pointer-events-none text-primary">
                 <Award className="w-48 h-48" />
              </div>
              <div className="flex items-center justify-between mb-8 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-warning p-2 rounded-md text-white shadow-sm">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-[22px] font-bold text-text">Bảng Vàng Thi Đua</h2>
                    <p className="text-gray-500 text-[12px] font-medium uppercase tracking-widest">Kỳ học gần nhất</p>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                   <span className="text-[11px] bg-warning text-white px-3 py-1 rounded-full font-bold shadow-sm tracking-tight">LIVE</span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                {leaderboard && leaderboard.length === 0 ? (
                   <div className="col-span-full text-center py-10">
                      <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100">
                        <TrendingUp className="w-6 h-6 text-gray-300" />
                      </div>
                      <p className="text-gray-500 text-[14px] italic">Đang cập nhật danh sách chiến thần...</p>
                   </div>
                ) : (
                   leaderboard && leaderboard.map((lb, i) => (
                     <div key={i} className={`flex items-center gap-4 p-4 rounded-md hover:bg-surface hover:soft-shadow transition-all border border-transparent hover:border-gray-100 group cursor-default ${i < 3 ? 'bg-primary/5' : 'bg-surface'}`}>
                       <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-[16px] shadow-sm shrink-0 ${
                         i === 0 ? 'bg-warning text-white' : 
                         i === 1 ? 'bg-gray-400 text-white' : 
                         i === 2 ? 'bg-orange-400 text-white' : 
                         'bg-surface text-gray-500 border border-gray-200'
                       }`}>
                         {i + 1}
                       </div>
                       <div className="flex-1 min-w-0">
                          <p className="text-[16px] font-bold text-text truncate group-hover:text-primary transition-colors">{lb.username}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-tight ${
                              lb.badge.includes('Vàng') ? 'bg-warning text-white' : 
                              lb.badge.includes('Bạc') ? 'bg-gray-400 text-white' : 
                              'bg-success text-white'
                            }`}>
                              {lb.badge}
                            </span>
                          </div>
                       </div>
                       <div className="text-right shrink-0">
                          <span className="text-[20px] font-bold text-primary">{lb.score}</span>
                          <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Điểm</p>
                       </div>
                     </div>
                   ))
                )}
              </div>
            </div>
          </div>
        </div>

      </main>

      {/* MODAL IN CHỨNG CHỈ (PRINTABLE) */}
      {showCert && (
        <div className="fixed inset-0 z-[100] bg-text/60 flex items-center justify-center p-4 md:p-8 backdrop-blur-sm">
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              #print-section, #print-section * { visibility: visible !important; }
              #print-section { position: absolute; left: 0; top: 0; width: 100%; height: 100%; margin: 0; padding: 0; box-shadow: none; border: none; transform: scale(1); }
              @page { size: landscape; margin: 0; }
              .no-print { display: none !important; }
            }
          `}</style>
          
          <div className="relative max-w-full overflow-hidden flex flex-col items-center">
            {/* Thanh công cụ */}
            <div className="w-full flex justify-end gap-3 mb-4 no-print pr-4">
              <button onClick={() => window.print()} className="bg-success text-white px-5 py-2 font-bold rounded-md shadow flex items-center gap-2 hover:opacity-90">
                <CheckCircle className="w-4 h-4" /> IN / LƯU PDF
              </button>
              <button onClick={() => setShowCert(null)} className="bg-surface text-gray-700 px-5 py-2 font-bold rounded-md shadow hover:bg-gray-50 flex items-center gap-2">
                <XCircle className="w-4 h-4" /> ĐÓNG
              </button>
            </div>
            
            {/* Bản Thiết Kế Chứng Chỉ */}
            <div id="print-section" className="bg-surface w-[800px] h-[560px] max-w-[95vw] shadow-2xl relative flex flex-col items-center justify-center text-center px-16 py-12 rounded-lg border border-gray-100">
               {/* Khung Viền Góc */}
               <div className="absolute top-4 left-4 w-16 h-16 border-t-4 border-l-4 border-primary rounded-tl-lg"></div>
               <div className="absolute top-4 right-4 w-16 h-16 border-t-4 border-r-4 border-primary rounded-tr-lg"></div>
               <div className="absolute bottom-4 left-4 w-16 h-16 border-b-4 border-l-4 border-primary rounded-bl-lg"></div>
               <div className="absolute bottom-4 right-4 w-16 h-16 border-b-4 border-r-4 border-primary rounded-br-lg"></div>
               
               <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6">
                 <GraduationCap size={40} />
               </div>
               
               <h1 className="text-[36px] font-bold tracking-tight text-text uppercase mb-1 font-inter">CHỨNG NHẬN HOÀN THÀNH</h1>
               <p className="text-[14px] text-gray-500 tracking-widest uppercase mb-8">Nền tảng Học tập Trực tuyến</p>
               
               <p className="text-[16px] text-gray-600 mb-2">Trân trọng cấp chứng nhận này cho học viên:</p>
               <h2 className="text-[32px] font-bold text-primary mb-6">{user?.username || 'Học viên'}</h2>
               
               <p className="text-[16px] text-gray-600 mb-3">Đã xuất sắc hoàn thành khóa học chuyên đề đào tạo kỹ năng:</p>
               <h3 className="text-[22px] font-bold text-text px-10 w-full border-b border-gray-200 pb-4 mb-8">
                 {showCert.courseTitle}
               </h3>
               
               <div className="flex w-full justify-between items-center px-10 mt-auto">
                 <div className="text-center">
                    <p className="font-bold text-text text-[15px] border-t border-gray-300 pt-2 w-32 mx-auto">Giám đốc Đào tạo</p>
                    <p className="text-[12px] text-gray-500 mt-1">Đã ký (Hệ thống điện tử)</p>
                 </div>
                 
                 <div className="w-24 h-24 rounded-full border border-gray-200 flex items-center justify-center bg-gray-50">
                    <div className="flex flex-col items-center justify-center text-primary">
                      <Award size={28} />
                      <span className="text-[10px] font-bold mt-1 uppercase">Đạt Chuẩn</span>
                    </div>
                 </div>
                 
                 <div className="text-center">
                    <p className="text-[14px] font-medium text-gray-600">Ngày cấp: {new Date().toLocaleDateString('vi-VN')}</p>
                    <p className="text-[14px] font-medium text-success">Thành tích thi: {showCert.quizzes?.[0]?.score || '--'}/100 đ</p>
                 </div>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
