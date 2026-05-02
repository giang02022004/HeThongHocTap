import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, Bell, Settings, ChevronDown, User as UserIcon, Sparkles, Plus, CheckCircle, XCircle, Award, TrendingUp, GraduationCap, MessageSquare, RefreshCw } from 'lucide-react';
import { Tabs, ConfigProvider, message } from 'antd';
import AnimatedPage from '../components/common/AnimatedPage';

import OnboardingModal from '../components/common/OnboardingModal';
import ChatWidget from '../components/Chat/ChatWidget';

const Home = () => {
  const [categories, setCategories] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [pageSize, setPageSize] = useState(6);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [showCert, setShowCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeHomeTab, setActiveHomeTab] = useState('learning'); // 'learning', 'failed', 'catalog', 'roadmap', 'life-skills', 'digital-skills'
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [registeringCourseId, setRegisteringCourseId] = useState(null);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [hasCheckedOnboarding, setHasCheckedOnboarding] = useState(false);

  const [roadmap, setRoadmap] = useState(null);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [isRefreshingRoadmap, setIsRefreshingRoadmap] = useState(false);
  const [roadmapError, setRoadmapError] = useState(null);
  
  const [selectedSubCatId, setSelectedSubCatId] = useState('all');

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      console.log('PWA: beforeinstallprompt event fired');
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const fetchRoadmap = async () => {
    setLoadingRoadmap(true);
    setRoadmapError(null);
    try {
      const res = await api.get('/ai/roadmap');
      if (res.data && res.data.roadmap) {
        setRoadmap(res.data.roadmap);
      } else if (res.data && res.data.error) {
        setRoadmapError(res.data.error);
      }
    } catch (err) {
      console.error('Failed to fetch AI roadmap', err);
      setRoadmapError(err.response?.data?.error || err.message || 'Lỗi không xác định');
    } finally {
      setLoadingRoadmap(false);
    }
  };

  const handleRefreshRoadmap = async () => {
    if (!window.confirm('Bạn có muốn tạo lại lộ trình mới? Lộ trình cũ sẽ bị thay thế.')) return;
    
    setIsRefreshingRoadmap(true);
    setRoadmapError(null);
    try {
      const res = await api.post('/ai/roadmap/refresh');
      if (res.data && res.data.roadmap) {
        setRoadmap(res.data.roadmap);
        alert('Đã cập nhật lộ trình mới dựa trên kết quả học tập của bạn!');
      } else if (res.data && res.data.error) {
        setRoadmapError(res.data.error);
        alert('Lỗi: ' + res.data.error);
      }
    } catch (err) {
      console.error('Failed to refresh AI roadmap', err);
      setRoadmapError(err.response?.data?.error || err.message || 'Không thể làm mới lộ trình');
      alert('Không thể làm mới lộ trình. Hãy thử lại sau!');
    } finally {
      setIsRefreshingRoadmap(false);
    }
  };

  useEffect(() => {
    // Chỉ kiểm tra onboarding 1 lần duy nhất khi vừa load user xong
    if (user && !hasCheckedOnboarding) {
      const isAdmin = user.roles?.includes('ROLE_ADMIN');
      console.log('[Home] User identification:', { 
        username: user.username, 
        roles: user.roles,
        isAdmin: isAdmin,
        hasGoals: !!user.goals,
        hasJob: !!user.job,
        hasInterests: !!user.interests,
        hasLevel: !!user.level
      });
      
      // ADMIN và những người đã có dữ liệu thì không hiện onboarding
      if (!isAdmin) {
        const hasOnboardingData = user.goals || user.job || user.interests || user.level;
        if (!hasOnboardingData) {
          console.log('[Home] Triggering onboarding for:', user.username);
          setShowOnboarding(true);
        } else {
          console.log('[Home] User already has onboarding data, skipping.');
        }
      } else {
        console.log('[Home] User is admin, skipping onboarding.');
      }
      setHasCheckedOnboarding(true);
    }
  }, [user, hasCheckedOnboarding]);

  // ── Full-text search — gọi backend khi user gõ (debounced 400ms) ────────────

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.get(`/courses/search?q=${encodeURIComponent(searchQuery.trim())}`);
        setSearchResults(res.data);
      } catch (err) {
        console.error('Search failed', err);
      } finally {
        setIsSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  // ──────────────────────────────────────────────────────────────────────────

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    // Refresh user data to get the updated profile
    try {
      const res = await api.get('/user/me'); 
      updateUser(res.data);
      // Refresh AI data after onboarding
      fetchRecommendations();
      fetchRoadmap();
    } catch (err) {
      console.error('Failed to sync user data after onboarding', err);
    }
  };

  // Helper to find roots - Made more robust with common keywords
  const lifeSkillsRoot = categories.find(root => !root.parentCategory && 
    (root.name?.toUpperCase().includes('SỐNG') || root.name?.toUpperCase().includes('LIFE') || root.name?.toUpperCase().includes('ĐỜI SỐNG') || root.name?.toUpperCase().includes('CĂN BẢN'))
  );
  const digitalSkillsRoot = categories.find(root => !root.parentCategory && 
    (root.name?.toUpperCase().includes('SỐ') || root.name?.toUpperCase().includes('DIGITAL') || root.name?.toUpperCase().includes('CÔNG NGHỆ'))
  );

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

  const fetchRecommendations = async (coursesSource) => {
    // Nếu không truyền vào coursesSource, sử dụng allCourses từ state
    const source = coursesSource || allCourses;
    
    if (source.length === 0) {
      console.warn('Cannot fetch recommendations without course list reference');
      return;
    }

    setLoadingRecs(true);
    try {
      const res = await api.get('/ai/recommendations');
      
      if (res.data && res.data.recommended_ids) {
        const recommendedIds = res.data.recommended_ids;
        const reasons = res.data.reasons || {};

        const fullRecommendations = source
          .filter(c => recommendedIds.includes(c.id))
          .map(c => ({
            course: c,
            aiReason: res.data.reason || reasons[c.id] || "Phù hợp với mục tiêu của bạn"
          }));

        setRecommendations(fullRecommendations);
      }
    } catch (err) {
      console.error('Failed to fetch AI recommendations', err);
    } finally {
      setLoadingRecs(false);
    }
  };

  const fetchAllCourses = async (page = 0) => {
    setLoadingCourses(true);
    try {
      let categoryParam = "";
      if (activeHomeTab === 'life-skills' && lifeSkillsRoot) {
        categoryParam = `&categoryId=${selectedSubCatId !== 'all' ? selectedSubCatId : lifeSkillsRoot.id}`;
      } else if (activeHomeTab === 'digital-skills' && digitalSkillsRoot) {
        categoryParam = `&categoryId=${selectedSubCatId !== 'all' ? selectedSubCatId : digitalSkillsRoot.id}`;
      }

      const courseRes = await api.get(`/courses?page=${page}&size=${pageSize}${categoryParam}`);
      const data = courseRes.data.content || [];
      setAllCourses(data);
      setTotalPages(courseRes.data.totalPages || 0);
      setCurrentPage(page);
      return data;
    } catch (err) {
      console.error('Failed to fetch courses', err);
      return [];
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

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('Failed to fetch categories', err);
    }
  };

  // Helper function to get all descendant IDs of a category (Recursive)
  const getAllDescendantIds = (catId, allCats) => {
    if (!catId) return [];
    // Convert to string for consistent comparison
    const targetId = String(catId);
    let ids = [targetId];
    
    for (const cat of allCats) {
      if (cat.parentCategory && String(cat.parentCategory.id) === targetId) {
        ids = [...ids, ...getAllDescendantIds(cat.id, allCats)];
      }
    }
    return [...new Set(ids)];
  };


  // Tự động fetch lại khi đổi tab hoặc đổi sub-category
  useEffect(() => {
    if (dataLoaded && (activeHomeTab === 'life-skills' || activeHomeTab === 'digital-skills')) {
      fetchAllCourses(0);
    }
  }, [activeHomeTab, selectedSubCatId, dataLoaded]);

  useEffect(() => {
    const loadInitialData = async () => {
      if (!user || dataLoaded) return;
      
      console.log('[Home] Loading dashboard data for user:', user.username);
      setLoading(true);
      try {
        const courses = await fetchAllCourses();
        
        await Promise.all([
          fetchProgressData(),
          fetchLeaderboard(),
          fetchRoadmap(),
          fetchCategories(),
          courses && courses.length > 0 ? fetchRecommendations(courses) : Promise.resolve()
        ]);
        
        setDataLoaded(true);
      } catch (error) {
        console.error('[Home] Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    loadInitialData();
  }, [user, dataLoaded]);

  const handleRegisterCourse = async (courseId) => {
    if (registeringCourseId) return;
    
    setRegisteringCourseId(courseId);
    const hideLoading = message.loading("Đang xử lý đăng ký...", 0);
    
    try {
      await api.post(`/enrollments/register/${courseId}`);
      api.post('/progress/log-search', { query: `REGISTER_COURSE:${courseId}` }).catch(() => {});
      
      hideLoading();
      message.success("Đăng ký khóa học thành công! Bạn có thể bắt đầu học ngay.");
      
      // REFRESH FULL DASHBOARD DATA FOR TOTAL SYNC
      const updatedCourses = await fetchAllCourses();
      await Promise.all([
        fetchProgressData(),
        fetchRoadmap(),
        fetchRecommendations(updatedCourses)
      ]);
      
      // AUTO SWITCH TO LEARNING TAB TO SHOW THE NEW COURSE
      setActiveHomeTab('learning');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
    } catch (err) {
      hideLoading();
      const errorMsg = err.response?.data?.thongBao || err.response?.data?.message || 'Có lỗi xảy ra khi đăng ký!';
      
      if (errorMsg.includes("đã đăng ký") || errorMsg.includes("already registered") || err.response?.status === 400) {
        message.info("Bạn đã đăng ký khóa học này. Hệ thống đang cập nhật...");
        await fetchProgressData();
      } else {
        console.error('Failed to register course', err);
        message.error(errorMsg);
      }
    } finally {
      setRegisteringCourseId(null);
    }
  };

  const handleCreateTestProfile = async () => {
    try {
      await api.post('/courses/test-profile');
      alert('Đã cập nhật profile mẫu! Đang tải lại gợi ý cho bạn...');
      const recRes = await api.get('/courses/recommendations');
      setRecommendations(recRes.data);
    } catch (err) {
      console.error('Failed to update test profile', err);
    }
  };


  const handleStartQuiz = (id, mode = 'normal') => {
    api.post('/progress/log-search', { query: `START_COURSE:${id}` }).catch(() => {});
    navigate(`/quiz/${id}`, { state: { mode } });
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
    <AnimatedPage>
      <OnboardingModal 
        visible={showOnboarding} 
        onComplete={handleOnboardingComplete} 
        user={user} 
      />
      <div className="min-h-screen bg-[#f8f9fa] font-sans text-[14px]">
        
        {/* Banner Top (Bộ Giáo Dục) */}
        <div className="bg-white border-b relative">
          <div className="max-w-[1240px] mx-auto min-h-[100px] py-4 px-4 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-gradient-to-r from-blue-50 to-blue-100"></div>
            <div className="flex items-center justify-center gap-3 md:gap-4 z-10 w-full flex-col md:flex-row text-center">
               <div className="w-10 h-10 md:w-12 md:h-12 bg-red-600 rounded-full flex items-center justify-center text-yellow-400 font-bold text-lg md:text-xl relative shrink-0">
                 <span className="absolute transform -translate-y-[2px]">★</span>
               </div>
               <div className="flex flex-col items-center">
                 <div className="text-[13px] md:text-[15px] font-bold text-[#c62828] uppercase tracking-wide">Nền tảng Học tập Suốt đời</div>
                 <div className="text-[16px] md:text-[24px] font-black text-[#0050b3] uppercase tracking-wide mt-1 text-center md:text-left leading-tight">
                   Kỹ năng Số & Sống dành cho Công nhân
                 </div>
               </div>
            </div>
          </div>
          <div className="w-full bg-[#faebeb] text-[#c62828] text-center py-2 text-[14px] font-medium border-y border-[#f5c6c6]">
            Trung tâm rèn luyện <strong>Kỹ năng Số & Kỹ năng Sống thiết yếu</strong>.
          </div>
        </div>

        {/* Nav 1 (White Nav) */}
        <nav className="bg-white px-2 md:px-8 min-h-[50px] py-1 flex items-center justify-between border-b border-[#e8e8e8]">
          <div className="flex-1 flex items-center gap-3">
             {user?.companyId && (
               <div className="flex items-center gap-2 border-r pr-4 mr-2">
                 {user?.companyLogo ? (
                   <img src={user.companyLogo} alt={user.companyName} className="h-8 object-contain" />
                 ) : (
                   <div className="w-8 h-8 bg-blue-100 text-blue-800 rounded flex items-center justify-center font-bold" style={{ backgroundColor: user?.companyTheme ? `${user.companyTheme}20` : undefined, color: user?.companyTheme }}>
                     {user.companyName?.charAt(0) || 'C'}
                   </div>
                 )}
                 <span className="font-bold text-lg hidden md:block" style={{ color: user?.companyTheme || '#0050b3' }}>{user.companyName}</span>
                 <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase" style={{ backgroundColor: user?.companyTheme ? `${user.companyTheme}20` : '#e6f7ff', color: user?.companyTheme || '#0050b3' }}>Nội bộ</span>
               </div>
             )}
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-[#595959] text-[13px] hidden md:flex items-center gap-2">
              Kế hoạch <select className="border border-[#d9d9d9] rounded px-2 py-0.5 outline-none bg-white"><option>2025 - 2030</option></select>
            </div>
            {deferredPrompt && (
              <button 
                onClick={handleInstall}
                className="flex items-center gap-2 bg-[#0050b3] text-white px-3 py-1.5 rounded-full text-[12px] font-bold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 animate-pulse transition-all"
              >
                <Plus size={14} /> Cài đặt App
              </button>
            )}
            <button className="text-[#595959] hover:text-[#0050b3] px-2"><Bell size={18} /></button>
            
            {/* User Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 hover:bg-[#f5f5f5] py-1 px-2 rounded transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#f0f0f0] text-[#8c8c8c] flex items-center justify-center font-bold text-sm overflow-hidden border border-[#e8e8e8]">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user?.username?.charAt(0).toUpperCase() || 'U'
                  )}
                </div>
                <span className="text-[14px] text-[#595959] font-medium max-w-[120px] truncate">
                  {user?.username}
                </span>
                <ChevronDown size={16} className="text-[#8c8c8c]" />
              </button>
              
              {menuOpen && (
                <div className="absolute right-0 mt-1 w-56 bg-white rounded shadow-lg border border-[#e8e8e8] py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#f0f0f0] mb-1">
                    <div className="font-bold text-[#262626]">{user?.username}</div>
                    <div className="text-[12px] text-[#8c8c8c]">{user?.roles?.includes('ROLE_ADMIN') ? 'Quản trị viên' : 'Học viên'}</div>
                  </div>
                  
                  <button 
                    onClick={() => { setMenuOpen(false); navigate('/profile'); }} 
                    className="w-full text-left px-4 py-2 text-[#262626] hover:bg-[#f5f5f5] text-[14px] flex items-center gap-2"
                  >
                    <UserIcon size={16} className="text-[#8c8c8c]" /> 
                    <span>Quản lý tài khoản</span>
                  </button>

                  {(user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ROLE_COMPANY_ADMIN')) && (
                    <button 
                      onClick={() => navigate('/admin')} 
                      className="w-full text-left px-4 py-2 text-[#262626] hover:bg-[#f5f5f5] text-[14px] flex items-center gap-2"
                    >
                      <Settings size={16} className="text-[#8c8c8c]" /> 
                      <span>Trang quản trị</span>
                    </button>
                  )}

                  <button 
                    onClick={logout} 
                    className="w-full text-left px-4 py-2 text-red-500 hover:bg-[#f5f5f5] text-[14px] flex items-center gap-2"
                  >
                    <LogOut size={16} className="text-red-500" /> 
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Dashboard Navigation Channels - Ant Design Powered */}
        <div className="px-4 md:px-8 shadow-md transition-colors duration-300" style={{ backgroundColor: user?.companyTheme || '#0050b3' }}>
          <ConfigProvider
            theme={{
              components: {
                Tabs: {
                  itemSelectedColor: '#fdb813',
                  itemHoverColor: '#fdb813',
                  inkBarColor: '#fdb813',
                  itemColor: '#ffffff',
                  titleFontSize: 16,
                  horizontalItemPadding: '14px 20px',
                  horizontalMargin: '0 0 0 0'
                }
              }
            }}
          >
            <Tabs
              activeKey={activeHomeTab}
              onChange={(key) => {
                setActiveHomeTab(key);
                setSelectedSubCatId('all'); // Reset sub-category when switching main tabs
              }}
              style={{ 
                fontWeight: 700, 
                fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
                marginBottom: -1
              }}
              items={[
                { key: 'learning', label: 'Bài Đang Học' },
                { key: 'failed', label: 'Bài Chưa Đạt' },
                { key: 'roadmap', label: <span className="flex items-center gap-1"><TrendingUp size={14} /> Lộ trình AI</span> },
                { key: 'completed', label: 'Đã Hoàn Thành' },
                { key: 'catalog', label: 'Đăng ký Kỹ năng số' },
                { key: 'life-skills', label: <span className="flex items-center gap-1"><Sparkles size={14} /> Kỹ năng sống thiết yếu</span> },
              ]}
              className="home-tabs"
            />
          </ConfigProvider>
        </div>

        <main className="max-w-[1100px] mx-auto px-4 py-8">
          {/* SmartBuddy Welcome Card */}
          <div className="rounded-2xl p-6 mb-8 text-white shadow-xl relative overflow-hidden transition-colors duration-300" style={{ background: user?.companyTheme ? `linear-gradient(to bottom right, ${user.companyTheme}, #000000)` : 'linear-gradient(to bottom right, #0050b3, #003a8c)' }}>
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <Sparkles size={120} />
             </div>
             <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                   <div className="bg-yellow-400 p-1.5 rounded-lg text-blue-900">
                      <TrendingUp size={20} />
                   </div>
                   <span className="font-bold tracking-wider uppercase text-[12px] opacity-80">SmartBuddy Personalization</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-black mb-2">Chào {user?.username}, sẵn sàng cho bước tiến mới?</h1>
                <p className="text-blue-100 text-lg max-w-[700px]">
                   Là một <strong>{user?.job || 'thành viên tâm huyết'}</strong> với mục tiêu <strong>{user?.goals || 'phát triển bản thân'}</strong>, 
                   chúng tôi đã chuẩn bị những khóa học Kỹ năng số & Kỹ năng sống thiết yếu nhất dành riêng cho bạn.
                </p>
             </div>
          </div>

          <h2 className="text-[24px] font-bold text-[#333] mb-4">
             {activeHomeTab === 'roadmap' ? 'Lộ trình học tập AI' :
              activeHomeTab === 'completed' ? 'Khóa học đã hoàn thành' :
              activeHomeTab === 'catalog' ? 'Khám phá Kỹ năng số' : 
              activeHomeTab === 'life-skills' ? 'Kỹ năng sống thiết yếu' : 'Bài đang học'}
          </h2>

          
          
          {(activeHomeTab !== 'catalog' && activeHomeTab !== 'life-skills') && (
            <div className="flex gap-3 mb-6">
              <button 
                onClick={() => setActiveHomeTab('catalog')}
                className="bg-[#0050b3] hover:bg-[#003a8c] text-white px-5 py-2 font-medium transition-colors text-[14px] flex-shrink-0"
              >
                Đăng ký học
              </button>
              
              {activeHomeTab === 'roadmap' && roadmap && (
                <button 
                  onClick={handleRefreshRoadmap}
                  disabled={isRefreshingRoadmap}
                  className="border border-[#0050b3] text-[#0050b3] hover:bg-blue-50 px-4 py-2 font-medium transition-all text-[14px] flex items-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isRefreshingRoadmap ? 'animate-spin' : ''} />
                  {isRefreshingRoadmap ? 'ĐANG LÀM MỚI...' : 'LÀM MỚI LỘ TRÌNH (AI)'}
                </button>
              )}
            </div>
          )}

          {/* Search */}
          <div className="mb-6">
            <div className="relative max-w-full">
              <input
                type="text"
                placeholder="Tìm kiếm khóa học, bài học... (tìm theo nội dung)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white px-4 py-2.5 border border-[#d9d9d9] text-[14px] focus:outline-none focus:border-[#0050b3] shadow-sm placeholder:text-[#bfbfbf] rounded-md pr-10"
              />
              {isSearching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              )}

              {/* Search Results Dropdown */}
              {searchQuery.trim() && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#d9d9d9] rounded-xl shadow-xl z-50 overflow-hidden max-h-96 overflow-y-auto">
                  {isSearching ? (
                    <div className="py-6 text-center text-[13px] text-gray-400">Đang tìm kiếm...</div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-6 text-center text-[13px] text-gray-400">
                      Không tìm thấy khóa học nào với từ khóa "<strong>{searchQuery}</strong>"
                    </div>
                  ) : (
                    <>
                      <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-[11px] font-black text-gray-400 uppercase tracking-widest">
                        {searchResults.length} kết quả — tìm trong toàn bộ nội dung
                      </div>
                      {searchResults.map(course => (
                        <div key={course.id} className="flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0">
                          {course.imageUrl ? (
                            <img src={course.imageUrl} alt={course.title} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 font-bold text-lg">
                              {course.title?.[0]}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-[#1b2559] text-sm truncate">{course.title}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-gray-400 font-medium">{course.level}</span>
                              {course.category && <span className="text-[10px] text-blue-500 font-medium">• {course.category}</span>}
                              {course.isPrivate && <span className="text-[10px] text-orange-500 font-bold">• Nội bộ</span>}
                            </div>
                          </div>
                          <button
                            onClick={() => { setSearchQuery(''); handleRegisterCourse(course.id); }}
                            className="shrink-0 text-[12px] font-bold text-white bg-[#0050b3] px-3 py-1.5 rounded-lg hover:bg-[#003a8c] transition-colors"
                          >
                            Đăng ký
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Course List */}
          <div className="bg-white border border-[#f0f0f0] p-6 rounded-xl shadow-sm">
            {loading || loadingCourses ? (
               <div className="py-10 text-center text-[#595959]">Đang tải...</div>
            ) : activeHomeTab === 'roadmap' ? (
              /* VIEW: AI ROADMAP */
              <div className="py-2">
                {loadingRoadmap ? (
                  <div className="py-20 text-center text-[#8c8c8c]">AI đang kiến tạo lộ trình cho bạn...</div>
                ) : roadmap ? (
                  <div className="relative">
                    {/* Vertical line for the timeline */}
                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-blue-100 hidden md:block"></div>
                    
                    <div className="flex flex-col gap-10 lg:gap-14">
                      {roadmap.map((week, idx) => (
                        <div key={idx} className="relative flex flex-col md:flex-row gap-6 items-start">
                          {/* Circle marker */}
                          <div className="hidden md:flex absolute left-8 -translate-x-1/2 w-8 h-8 rounded-full bg-white border-4 border-[#0050b3] z-10 items-center justify-center font-bold text-xs">
                             {week.week}
                          </div>
                          
                          <div className="md:ml-16 bg-blue-50/50 p-6 rounded-2xl border border-blue-100 w-full hover:shadow-md transition-shadow">
                             <div className="flex items-center gap-3 mb-4">
                               <span className="bg-[#0050b3] text-white px-3 py-1 rounded-full text-[12px] font-bold uppercase">Tuần {week.week}</span>
                               <h3 className="text-xl font-black text-[#1a1a1a]">{week.topic}</h3>
                             </div>
                             <ul className="space-y-3 mb-6">
                               {week.tasks.map((task, tidx) => (
                                 <li key={tidx} className="flex items-start gap-2 text-[#595959]">
                                   <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0"></div>
                                   <span className="text-[15px]">{task}</span>
                                 </li>
                               ))}
                             </ul>

                             {/* Course Suggestions for this week */}
                             {week.course_ids && week.course_ids.length > 0 && (
                               <div className="mt-6 pt-6 border-t border-blue-100">
                                  <div className="flex items-center gap-2 mb-4">
                                     <Sparkles className="w-4 h-4 text-[#faad14]" />
                                     <span className="text-[12px] font-black text-[#003a8c] uppercase tracking-wider">Bài học đề xuất từ AI</span>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                     {week.course_ids.map(courseId => {
                                        const foundCourse = allCourses.find(c => c.id === courseId);
                                        if (!foundCourse) return null;
                                        
                                        const isRegistered = quizzes.some(en => en.courseId === courseId);
                                        
                                        return (
                                           <div 
                                              key={courseId}
                                              onClick={() => isRegistered ? handleStartQuiz(courseId) : handleRegisterCourse(courseId)}
                                              className={`bg-white/80 p-3 rounded-xl border flex items-center gap-3 transition-all group ${
                                                registeringCourseId === courseId ? "opacity-50 cursor-not-allowed" : 
                                                isRegistered ? "border-green-200 bg-green-50/30 cursor-pointer hover:shadow-md" : 
                                                "border-blue-100 cursor-pointer hover:bg-white hover:shadow-sm"
                                              }`}
                                           >
                                              <div className={`w-12 h-12 ${isRegistered ? 'bg-green-100' : 'bg-blue-100'} rounded-lg flex items-center justify-center shrink-0 overflow-hidden`}>
                                                 {registeringCourseId === courseId ? (
                                                      <RefreshCw className="w-6 h-6 text-[#0050b3] animate-spin" />
                                                  ) : isRegistered ? (
                                                      <CheckCircle className="w-6 h-6 text-green-600" />
                                                  ) : foundCourse.imageUrl ? (
                                                      <img src={foundCourse.imageUrl} className="w-full h-full object-cover" />
                                                  ) : (
                                                      <GraduationCap className="w-6 h-6 text-[#0050b3]" />
                                                  )}
                                              </div>
                                              <div className="flex-1 min-w-0">
                                                 <div className="flex items-center gap-2">
                                                   <h4 className="text-[13px] font-bold text-[#333] truncate group-hover:text-[#0050b3]">{foundCourse.title}</h4>
                                                   {isRegistered && (
                                                     <span className="bg-green-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase">ĐÃ ĐĂNG KÝ</span>
                                                   )}
                                                 </div>
                                                 <div className="flex items-center gap-1.5">
                                                   <span className="text-[10px] text-[#8c8c8c] uppercase font-bold">{foundCourse.level || 'Cơ bản'}</span>
                                                   {isRegistered && <span className="text-[10px] text-green-600 font-bold">• TIẾP TỤC HỌC</span>}
                                                 </div>
                                              </div>
                                              <ChevronDown className={`w-4 h-4 ${isRegistered ? 'text-green-400' : 'text-blue-400'} -rotate-90`} />
                                           </div>
                                        );
                                     })}
                                  </div>
                               </div>
                             )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="py-20 text-center">
                    <XCircle className="w-12 h-12 text-red-300 mx-auto mb-4" />
                    <p className="text-[#8c8c8c] mb-2">Không thể tải lộ trình.</p>
                    {roadmapError && <p className="text-red-400 text-[13px] px-10 font-bold mb-4">Chi tiết: {roadmapError}</p>}
                    <button 
                      onClick={fetchRoadmap}
                      className="inline-flex items-center gap-2 bg-[#f0f5ff] text-[#0050b3] px-5 py-2 rounded-full text-sm font-bold hover:bg-[#adc6ff] transition-colors"
                    >
                      <RefreshCw size={14} />
                      Thử lại lần nữa
                    </button>
                  </div>
                )}
              </div>
            ) : (activeHomeTab === 'catalog' || activeHomeTab === 'life-skills') ? (
              /* VIEW: CATALOG (Digital Skills) or LIFE SKILLS */
              <div className="space-y-6">
                {/* Unified Sub-Category Tabs block */}
                {(activeHomeTab === 'life-skills' || activeHomeTab === 'catalog') && (
                  <div className="flex flex-wrap gap-2 mb-6 p-1 bg-gray-50/50 rounded-2xl border border-gray-100/50 w-fit">
                    <button 
                      onClick={() => setSelectedSubCatId('all')}
                      className={`px-5 py-2.5 rounded-xl text-[13px] font-black transition-all ${selectedSubCatId === 'all' ? 'bg-white text-[#faad14] shadow-md' : 'text-[#8c8c8c] hover:text-[#595959]'}`}
                    >
                      TẤT CẢ
                    </button>
                    {categories
                      .filter(c => {
                        const targetRoot = activeHomeTab === 'life-skills' ? lifeSkillsRoot : digitalSkillsRoot;
                        return c.parentCategory && targetRoot && c.parentCategory.id === targetRoot.id;
                      })
                      .map(sub => (
                        <button 
                          key={sub.id}
                          onClick={() => setSelectedSubCatId(sub.id)}
                          className={`px-5 py-2.5 rounded-xl text-[13px] font-black transition-all flex items-center gap-2 ${selectedSubCatId === sub.id ? 'bg-white text-[#faad14] shadow-md' : 'text-[#8c8c8c] hover:text-[#595959]'}`}
                        >
                          {sub.name?.toUpperCase().includes('GIAO TIẾP') && <MessageSquare size={14}/>}
                          {sub.name?.toUpperCase().includes('TÀI CHÍNH') && <TrendingUp size={14}/>}
                          {(sub.name?.toUpperCase().includes('SỨC KHỎE') || sub.name?.toUpperCase().includes('Y TẾ')) && <Plus size={14} className="text-red-400"/>}
                          {sub.name?.toUpperCase()}
                        </button>
                      ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {allCourses
                    .filter(course => !quizzes.some(en => en.courseId === course.id))
                    .filter(course => course.title?.toLowerCase().includes(searchQuery.toLowerCase()))
                    .filter(course => {
                      const targetRoot = activeHomeTab === 'life-skills' ? lifeSkillsRoot : digitalSkillsRoot;
                      if (!targetRoot) return true; // Fallback to all if root not found
                      
                      const allDescendantIds = getAllDescendantIds(targetRoot.id, categories);
                      const courseCatId = course.category?.id || course.categoryId;
                      const isInCategory = courseCatId && allDescendantIds.includes(String(courseCatId));
                      
                      if (!isInCategory) return false;
                        
                      // Nếu có chọn sub-category cụ thể
                      if (selectedSubCatId !== 'all') {
                        const descendantIds = getAllDescendantIds(selectedSubCatId, categories);
                        return descendantIds.includes(String(courseCatId));
                      }
                      return true;
                    })
                  .map((course, idx) => (
                    <div key={course.id || idx} className="bg-white border border-[#f0f0f0] overflow-hidden hover:shadow-lg transition-all flex flex-col group rounded-xl">
                      <div className="h-[160px] bg-gray-100 relative overflow-hidden">
                        {course.imageUrl ? (
                          <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <EtepCover />
                        )}
                        <div className="absolute top-3 left-3 flex gap-2">
                          <span className={`${activeHomeTab === 'life-skills' ? 'bg-[#faad14]' : 'bg-[#52c41a]'} text-white px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm shadow-sm`}>
                            {activeHomeTab === 'life-skills' ? 'Kỹ năng mới' : 'Mới'}
                          </span>
                          <span className="bg-white/90 text-gray-700 px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm shadow-sm">{course.level || 'Cơ bản'}</span>
                          {course.isPrivate && (
                            <span className="bg-[#0050b3] text-white px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm shadow-sm">
                              NỘI BỘ
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="p-5 flex-1 flex flex-col bg-[#fff]">
                        <h4 className="text-[17px] font-bold text-[#1a1a1a] mb-2 line-clamp-2 h-12 group-hover:text-[#0050b3] transition-colors leading-snug">
                          {course.title}
                        </h4>
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${activeHomeTab === 'life-skills' ? 'bg-[#faad14]' : 'bg-[#1890ff]'}`}></div>
                          <span className="text-[12px] font-medium text-[#8c8c8c] uppercase tracking-wider">{course.category?.name || (activeHomeTab === 'life-skills' ? 'Kỹ năng sống' : 'Kỹ năng số')}</span>
                        </div>
                        <p className="text-[13px] text-[#595959] line-clamp-2 mb-6 flex-1 italic leading-relaxed">
                          {course.description || (activeHomeTab === 'life-skills' ? 'Rèn luyện các kỹ năng thiết yếu trong cuộc sống.' : 'Chương trình chuẩn hóa kỹ năng dành cho công nhân trong kỳ nguyên số.')}
                        </p>
                        
                        <button 
                          onClick={() => handleRegisterCourse(course.id)}
                          disabled={registeringCourseId === course.id}
                          className={`w-full ${activeHomeTab === 'life-skills' ? 'bg-[#faad14] hover:bg-[#d48806]' : 'bg-[#0050b3] hover:bg-[#003a8c]'} disabled:bg-gray-400 text-white py-3 text-[14px] font-black transition-all rounded-lg shadow-sm flex items-center justify-center gap-2`}
                        >
                          {registeringCourseId === course.id ? 'ĐANG XỬ LÝ...' : 'ĐĂNG KÝ NGAY'}
                        </button>
                      </div>
                    </div>
                  ))
                  }
                </div>

                {/* Phân trang */}
                {totalPages > 1 && (
                  <div className="mt-12 flex justify-center items-center gap-1">
                    <button
                      onClick={() => fetchAllCourses(currentPage - 1)}
                      disabled={currentPage === 0}
                      className="px-3 py-2 border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition-colors text-sm font-medium"
                    >
                      Trước
                    </button>

                    {(() => {
                      const pages = [];
                      const delta = 2;
                      const left = currentPage - delta;
                      const right = currentPage + delta;
                      let lastPrinted = -1;
                      for (let i = 0; i < totalPages; i++) {
                        const isEdge = i === 0 || i === totalPages - 1;
                        const isNear = i >= left && i <= right;
                        if (isEdge || isNear) {
                          if (lastPrinted !== -1 && i - lastPrinted > 1) {
                            pages.push('ellipsis-' + i);
                          }
                          pages.push(i);
                          lastPrinted = i;
                        }
                      }
                      return pages.map((p) =>
                        typeof p === 'string' ? (
                          <span key={p} className="w-9 text-center text-gray-400 text-sm select-none">…</span>
                        ) : (
                          <button
                            key={p}
                            onClick={() => fetchAllCourses(p)}
                            className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${
                              currentPage === p
                                ? 'bg-[#0050b3] text-white shadow-md'
                                : 'bg-white border border-gray-300 text-gray-600 hover:border-[#0050b3] hover:text-[#0050b3]'
                            }`}
                          >
                            {p + 1}
                          </button>
                        )
                      );
                    })()}

                    <button
                      onClick={() => fetchAllCourses(currentPage + 1)}
                      disabled={currentPage >= totalPages - 1}
                      className="px-3 py-2 border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition-colors text-sm font-medium"
                    >
                      Sau
                    </button>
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
                    <div key={en.courseId} className="flex flex-col sm:flex-row gap-6 pt-6 border-t border-[#f0f0f0] first:border-0 first:pt-0">
                      <div 
                        className="w-full sm:w-[280px] h-[160px] shrink-0 cursor-pointer shadow-sm relative overflow-hidden rounded-xl"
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
                          <span className="text-[12px] text-[#8c8c8c]">{deadline}</span>
                          <div className="flex items-center gap-3">
                            {score !== '--' && Number(score) >= 80 ? (
                              <span className="text-[12px] font-bold text-[#52c41a] flex items-center gap-1 bg-[#f6ffed] px-2 py-0.5 rounded-md border border-[#b7eb8f]">
                                <CheckCircle className="w-3 h-3" />
                                Đạt
                              </span>
                            ) : (
                              <span className="text-[12px] font-bold text-[#8c8c8c] flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200">
                                <XCircle className="w-3 h-3" />
                                Chưa đạt
                              </span>
                            )}
                            <span className="text-[12px] text-[#595959]">Điểm: <strong className={score !== '--' ? (Number(score) >= 80 ? "text-[#52c41a]" : "text-[#ff4d4f]") : ""}>{score}/100</strong></span>
                          </div>
                        </div>
                        
                        <h3 className="text-[16px] font-bold text-[#000] mb-2 hover:text-[#0050b3] cursor-pointer transition-colors" onClick={() => handleStartQuiz(en.courseId)}>
                           Khóa học kỹ năng: {en.courseTitle} - Dành cho Công nhân
                        </h3>
                        
                        <div className="mb-6 flex justify-between items-center">
                          <span className="bg-[#e6f7ff] text-[#0050b3] px-2 py-1 text-[11px] font-bold border border-[#91d5ff] uppercase tracking-wide rounded-md">
                            {en.categoryName || 'Kỹ năng'}
                          </span>
                          
                          <div className="flex items-center gap-2">
                            {score !== '--' && Number(score) >= 80 && (
                              <button 
                                 onClick={(e) => { e.stopPropagation(); setShowCert(en); }}
                                 className="text-[12px] bg-[#fdb813] text-white font-bold px-3 py-1.5 rounded-md hover:bg-[#d48806] flex items-center gap-1 shadow-sm transition-colors"
                              >
                                <Award className="w-3.5 h-3.5" />
                                In Chứng Chỉ
                              </button>
                            )}

                            {(activeHomeTab === 'learning' || activeHomeTab === 'failed' || (score !== '--' && Number(score) < 80)) && (
                              <button 
                                 onClick={(e) => { e.stopPropagation(); handleStartQuiz(en.courseId, score !== '--' && Number(score) < 80 ? 'retake' : 'normal'); }}
                                 className="text-[12px] bg-[#0050b3] text-white font-bold px-4 py-1.5 rounded-md hover:bg-[#003a8c] flex items-center gap-1 shadow-sm transition-colors"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                {score !== '--' && Number(score) < 80 ? 'THI LẠI' : 'HỌC TIẾP'}
                              </button>
                            )}
                          </div>
                        </div>
                        
                        <div className="mt-4">
                          <div className="w-full bg-[#f5f5f5] h-[6px] rounded-full relative overflow-hidden">
                            <div 
                              className="absolute top-0 left-0 bg-[#003a8c] h-full rounded-full transition-all duration-1000"
                              style={{ width: `${progress}%` }}
                            ></div>
                          </div>
                          <div className="flex justify-end mt-1">
                             <span className="text-[11px] font-bold text-[#262626]">{progress}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 border-2 border-dashed border-[#f0f0f0] rounded-lg text-center bg-gray-50/30">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <Sparkles className="w-8 h-8 text-[#fdb813]" />
                </div>
                <h3 className="text-[18px] font-bold text-[#333] mb-2">Sẵn sàng để bắt đầu chưa?</h3>
                <p className="text-[#8c8c8c] text-[14px] mb-6 max-w-[320px] mx-auto">
                  Bạn chưa đăng ký khóa học nào. Hãy xem các gợi ý bên dưới để bắt đầu lộ trình học tập của mình.
                </p>
              </div>
            )}
          </div>

          {/* Recommendations Section */}
            {(loadingRecs || recommendations.length > 0) && (
              <div id="recommendations-section" className="mt-16 pt-4">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-6 bg-[#fdb813] rounded-full"></div>
                    <h2 className="text-[20px] font-bold text-[#333] flex items-center gap-2">
                       Phân tích & Chuẩn đoán từ SmartBuddy
                    </h2>
                  </div>
                </div>
                
                {loadingRecs ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-50">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="bg-gray-50 border border-[#f0f0f0] h-[280px] animate-pulse rounded-sm"></div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {recommendations
                      .filter(item => !quizzes.some(en => en.courseId === item.course.id))
                      .map((item, idx) => {
                      const course = item.course;
                      const reason = item.aiReason;
                      
                      return (
                        <div key={course.id || idx} className="bg-white border border-[#f0f0f0] overflow-hidden hover:shadow-md transition-all flex flex-col group rounded-xl">
                          <div className="h-[140px] bg-gray-100 relative group-hover:opacity-90 transition-opacity overflow-hidden rounded-t-xl">
                            {course.imageUrl ? (
                              <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-300">
                                 <EtepCover />
                              </div>
                            )}
                            <div className="absolute top-3 left-3">
                               <span className="bg-[#fdb813] text-white px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm">
                                 {course.level || 'Cơ bản'}
                               </span>
                            </div>
                          </div>
                          
                          <div className="p-4 flex-1 flex flex-col">
                            <h4 className="text-[15px] font-bold text-[#333] mb-1 line-clamp-2 h-10 group-hover:text-[#0050b3] transition-colors">
                              {course.title}
                            </h4>
                            
                             <div className="mb-4 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100/50">
                                <div className="flex items-center gap-1.5 mb-1">
                                   <Sparkles className="w-3.5 h-3.5 text-[#0050b3]" />
                                   <span className="text-[10px] font-black uppercase text-[#0050b3] tracking-wider">SmartBuddy Analysis</span>
                                </div>
                                <p className="text-[12px] text-[#2b3674] font-medium leading-relaxed italic">
                                  "{reason}"
                                </p>
                             </div>
                            
                            <p className="text-[12px] text-[#8c8c8c] line-clamp-2 mb-6 flex-1">
                              {course.description || 'Học kỹ năng này để cải thiện hiệu suất công việc và thăng tiến trong sự nghiệp.'}
                            </p>
                            
                            <button 
                              onClick={() => handleRegisterCourse(course.id)}
                              disabled={registeringCourseId !== null}
                              className="w-full bg-[#0050b3] hover:bg-[#003a8c] disabled:bg-gray-400 text-white py-2 text-[13px] font-bold transition-all flex items-center justify-center gap-2 rounded-lg"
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


        </main>

        {/* MODAL IN CHỨNG CHỈ (PRINTABLE) */}
        {showCert && (
          <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4 md:p-8 backdrop-blur-sm">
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
                <button onClick={() => window.print()} className="bg-[#52c41a] text-white px-5 py-2 font-bold rounded shadow flex items-center gap-2 hover:bg-[#389e0d]">
                  <CheckCircle className="w-4 h-4" /> IN / LƯU PDF
                </button>
                <button onClick={() => setShowCert(null)} className="bg-white text-gray-700 px-5 py-2 font-bold rounded shadow hover:bg-gray-100 flex items-center gap-2">
                  <XCircle className="w-4 h-4" /> ĐÓNG
                </button>
              </div>
              
              {/* Bản Thiết Kế Chứng Chỉ (Khổ ngang A4 tỉ lệ) */}
              <div id="print-section" className="bg-[#fffdf0] w-[800px] h-[560px] max-w-[95vw] shadow-2xl relative flex flex-col items-center justify-center text-center px-16 py-12" style={{backgroundImage: 'radial-gradient(#f4f0cb 1px, transparent 1px)', backgroundSize: '20px 20px'}}>
                 {/* Khung Viền Góc */}
                 <div className="absolute top-4 left-4 w-16 h-16 border-t-8 border-l-8 border-[#0050b3]"></div>
                 <div className="absolute top-4 right-4 w-16 h-16 border-t-8 border-r-8 border-[#0050b3]"></div>
                 <div className="absolute bottom-4 left-4 w-16 h-16 border-b-8 border-l-8 border-[#0050b3]"></div>
                 <div className="absolute bottom-4 right-4 w-16 h-16 border-b-8 border-r-8 border-[#0050b3]"></div>
                 
                 <div className="absolute top-0 left-0 w-full h-full border-[10px] border-[#0050b3]/10 pointer-events-none m-3"></div>

                 <div className="w-20 h-20 bg-[#0050b3] text-white rounded-full flex items-center justify-center shadow-lg mb-6">
                   <GraduationCap size={40} />
                 </div>
                 
                 <h1 className="text-[42px] font-black tracking-widest text-[#0050b3] uppercase mb-1" style={{fontFamily: 'serif'}}>CHỨNG NHẬN HOÀN THÀNH</h1>
                 <p className="text-[14px] text-[#8c8c8c] tracking-widest uppercase mb-8">Nền tảng Đào tạo Chuyển đổi số Doanh nghiệp</p>
                 
                 <p className="text-[16px] text-gray-600 mb-2">Trân trọng cấp chứng nhận này cho học viên:</p>
                 <h2 className="text-[36px] font-bold text-[#d48806] italic mb-6" style={{fontFamily: 'serif'}}>{user?.username || 'Học viên'}</h2>
                 
                 <p className="text-[16px] text-gray-600 mb-3">Đã xuất sắc hoàn thành khóa học chuyên đề đào tạo kỹ năng:</p>
                 <h3 className="text-[22px] font-black text-[#2b3674] px-10 w-full border-b border-dashed border-[#0050b3]/30 pb-4 mb-8">
                   {showCert.courseTitle}
                 </h3>
                 
                 <div className="flex w-full justify-between items-center px-10 mt-auto">
                   <div className="text-center">
                      <p className="font-bold text-[#333] text-[15px] border-t border-[#0050b3] pt-2 w-32 mx-auto">Giám đốc Đào tạo</p>
                      <p className="text-[12px] text-gray-500 mt-1 italic">Đã ký (Hệ thống điện tử)</p>
                   </div>
                   
                   <div className="w-24 h-24 rounded-full border-[4px] border-[#d48806]/30 flex items-center justify-center">
                      <div className="w-20 h-20 bg-[#fffbe6] rounded-full flex flex-col items-center justify-center text-[#d48806]">
                        <Award size={28} />
                        <span className="text-[10px] font-black mt-1 uppercase">Đạt Chuẩn</span>
                      </div>
                   </div>
                   
                   <div className="text-center">
                      <p className="text-[14px] font-medium text-gray-600">Ngày cấp: {new Date().toLocaleDateString('vi-VN')}</p>
                      <p className="text-[14px] font-medium text-[#52c41a]">Thành tích thi: {showCert.quizzes?.[0]?.score || '--'}/100 đ</p>
                   </div>
                 </div>
              </div>
            </div>
          </div>
        )}
        <ChatWidget />
      </div>
    </AnimatedPage>
  );
};

export default Home;
