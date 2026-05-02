import React, { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { 
  Trash2, Edit, Plus, Users, BookOpen, BarChart3, Settings, 
  Bell, Search, LayoutDashboard, MessageSquare, Check,
  GraduationCap, Award, TrendingUp, X, UploadCloud, Video,
  CheckCircle2, Loader2, AlertCircle, ArrowLeft, FileText, Image, Sparkles,
  PlayCircle, MoreVertical, ChevronRight, Filter, Calendar
} from 'lucide-react';
import { 
  Avatar, Badge, Divider, Row, Col, Typography, ConfigProvider, Tabs, Collapse, message, Radio, Checkbox, Select, Progress, Tooltip, Empty, Button, Layout, Modal, Form, Input, Tag, Breadcrumb, Dropdown, Menu, List, Pagination
} from 'antd';
import chatService from '../api/chatService';
import axios from 'axios';
import { UserOutlined, SendOutlined, UndoOutlined, CheckOutlined } from '@ant-design/icons';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from 'recharts';

const { Sider, Header, Content } = Layout; 

const AdminDashboard = () => {
  const userRole = JSON.parse(localStorage.getItem('user'))?.roles?.[0] || 'ROLE_ADMIN';

  // Navigation & UI States
  const [activeTab, setActiveTab] = useState('courses'); 
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [percent, setPercent] = useState(0);

  // Data States
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]); 
  const [stats, setStats] = useState({ totalWorkers: 0, completionRate: '0.0%', totalCertificates: 0, totalCourses: 0 });
  const [chartData, setChartData] = useState([]);
  const [companyUserScores, setCompanyUserScores] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [searchUser, setSearchUser] = useState('');
  const [searchCourse, setSearchCourse] = useState('');
  const [coursePage, setCoursePage] = useState(1);

  // Enrollment Management States
  const [enrollments, setEnrollments] = useState([]);
  const [searchEnrollment, setSearchEnrollment] = useState('');

  // Course Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [companyForm, setCompanyForm] = useState({ name: '', subdomain: '' });
  const [editingCompanyId, setEditingCompanyId] = useState(null);

  // Create User Modal States
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({ username: '', email: '', password: '', role: 'ROLE_USER', companyCode: '' });
  const [savingUser, setSavingUser] = useState(false);

  const [formData, setFormData] = useState({
    title: '', description: '', imageUrl: '', category: '', level: 'Cơ bản', 
    lessons: [], quizzes: []
  });

  // Category Modal States (Course Categories - danh_muc)
  const [isCourseCatModalOpen, setIsCourseCatModalOpen] = useState(false);
  const [isCourseCatEditMode, setIsCourseCatEditMode] = useState(false);
  const [editingCourseCatId, setEditingCourseCatId] = useState(null);
  const [courseCatForm, setCourseCatForm] = useState({ name: '', description: '', parentCategoryId: '', status: 'active' });

  // Onboarding Config States
  const [onboardingConfig, setOnboardingConfig] = useState({
    customJobs: '', customSkills: '', customGoals: '', customInterests: ''
  });
  const [savingOnboarding, setSavingOnboarding] = useState(false);

  // Chat States
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [adminMessage, setAdminMessage] = useState("");
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchCourses(),
        fetchCategories(),
        fetchStats(),
        fetchChartData(),
        fetchOnboardingConfig(),
        fetchEnrollments(),
        userRole === 'ROLE_COMPANY_ADMIN' ? fetchCompanyUserScores() : Promise.resolve(),
        userRole === 'ROLE_ADMIN' ? fetchUsersList() : Promise.resolve(),
        userRole === 'ROLE_ADMIN' ? fetchCompaniesList() : Promise.resolve()
      ]);
      if (activeTab === 'chat') {
        fetchConversations();
      }
    } catch (err) {
      message.error("Lỗi khi tải dữ liệu hệ thống!");
    } finally {
      setLoading(false);
    }
  };

  const companyId = JSON.parse(localStorage.getItem('user'))?.companyId || null;

  useEffect(() => {
    if (activeTab === 'chat') {
      setUnreadChatCount(0);
      fetchConversations();
      const savedUser = JSON.parse(localStorage.getItem('user'));
      const token = savedUser?.accessToken || savedUser?.token;
      
      chatService.connect(token, (newMsg) => {
        if (newMsg.recalledId) {
          setChatMessages(prev => prev.map(m => m.id === newMsg.recalledId ? { ...m, recalled: true } : m));
          return;
        }
        setChatMessages(prev => {
          const isDuplicate = prev.some(m => m.id && newMsg.id && m.id === newMsg.id);
          if (isDuplicate) return prev;
          return [...prev, newMsg];
        });
        fetchConversations();
      }, () => {
        chatService.subscribeToAdminMessages((msg) => {
          if (msg.recalledId) {
            setChatMessages(prev => prev.map(m => m.id === msg.recalledId ? { ...m, recalled: true } : m));
            return;
          }
          setChatMessages(prev => {
            const isDuplicate = prev.some(m => m.id && msg.id && m.id === msg.id);
            if (isDuplicate) return prev;
            return [...prev, msg];
          });
          fetchConversations();
        }, companyId);
      });
    } else {
      // Khi không ở tab chat — vẫn kết nối để nhận thông báo
      const savedUser = JSON.parse(localStorage.getItem('user'));
      const token = savedUser?.accessToken || savedUser?.token;
      chatService.connect(token, () => {}, () => {
        chatService.subscribeToAdminMessages((msg) => {
          if (!msg.recalledId) {
            setUnreadChatCount(c => c + 1);
            fetchConversations();
          }
        }, companyId);
      });
    }
    return () => chatService.disconnect();
  }, [activeTab]);

  const fetchEnrollments = async () => {
    try {
      const res = await api.get('/progress/admin/enrollments');
      setEnrollments(res.data || []);
    } catch (err) { console.error('fetchEnrollments error', err); }
  };

  const fetchConversations = async () => {
    try {
      const res = await api.get('/chat/admin/conversations');
      setConversations(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchChatHistory = async (userId) => {
    try {
      const res = await api.get(`/chat/history/${userId}`);
      setChatMessages(res.data);
    } catch (err) { console.error(err); }
  };

  const handleSelectUser = async (user) => {
    setSelectedUser(user);
    fetchChatHistory(user.id);
    try {
      await api.put(`/chat/read/${user.id}`);
      fetchConversations(); // Cập nhật lại danh sách hội thoại để xóa số tin chưa đọc
    } catch (err) { console.error("Mark as read failed", err); }
  };

  const handleRecallAdminMessage = async (msgId) => {
      try {
          await api.put(`/chat/recall/${msgId}`);
          setChatMessages(prev => prev.map(m => m.id === msgId ? { ...m, recalled: true } : m));
          message.success("Đã thu hồi tin nhắn.");
      } catch (err) {
          message.error("Không thể thu hồi tin nhắn này.");
      }
  };

  const handleSendAdminMessage = () => {
    if (!adminMessage.trim() || !selectedUser) return;
    
    // Kiểm tra kết nối trước khi gửi
    if (!chatService.client || !chatService.client.connected) {
      message.error("Mất kết nối máy chủ Chat. Vui lòng thử lại sau giây lát.");
      return;
    }

    chatService.sendMessage(adminMessage, selectedUser.id);
    
    // Optimistic update
    const currentUser = JSON.parse(localStorage.getItem('user'));
    const newMsg = {
        id: Date.now(), // Tạm thời tạo ID để lọc trùng
        sender: currentUser,
        recipient: selectedUser,
        content: adminMessage,
        createdAt: new Date().toISOString(),
        isMine: true
    };
    
    setChatMessages(prev => [...prev, newMsg]);
    setAdminMessage("");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const fetchStats = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchChartData = async () => {
    try {
      const res = await api.get('/dashboard/chart');
      setChartData(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchCompanyUserScores = async () => {
    try {
      const res = await api.get('/company/users/scores');
      setCompanyUserScores(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchUsersList = async () => {
    try {
      const res = await api.get('/user/admin/list');
      setUsersList(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchCompaniesList = async () => {
    try {
      const res = await api.get('/company/admin/list');
      setCompaniesList(res.data);
    } catch (err) { console.error(err); }
  };

  const handleCreateUser = async () => {
    if (!createUserForm.username || !createUserForm.email || !createUserForm.password) {
      message.error('Vui lòng nhập đủ thông tin!');
      return;
    }
    setSavingUser(true);
    try {
      await api.post('/auth/signup', {
        username: createUserForm.username,
        email: createUserForm.email,
        password: createUserForm.password,
        role: createUserForm.role === 'ROLE_ADMIN' ? 'admin' : 'user',
        companyCode: createUserForm.companyCode || undefined
      });
      // Nếu là COMPANY_ADMIN thì cập nhật role sau khi tạo
      if (createUserForm.role === 'ROLE_COMPANY_ADMIN') {
        const res = await api.get('/user/admin/list');
        const newUser = res.data.find(u => u.email === createUserForm.email);
        if (newUser) {
          const companyId = companiesList.find(c => c.subdomain === createUserForm.companyCode)?.id;
          await api.put(`/user/admin/${newUser.id}/role`, { role: 'ROLE_COMPANY_ADMIN', companyId });
        }
      }
      message.success('Tạo tài khoản thành công!');
      setIsCreateUserModalOpen(false);
      setCreateUserForm({ username: '', email: '', password: '', role: 'ROLE_USER', companyCode: '' });
      fetchUsersList();
    } catch (err) {
      message.error(err.response?.data?.message || 'Tạo tài khoản thất bại!');
    } finally {
      setSavingUser(false);
    }
  };

  const handleUpdateUserRole = async (userId, newRole, companyId) => {
    try {
      await api.put(`/user/admin/${userId}/role`, { role: newRole, companyId });
      message.success("Cập nhật quyền thành công!");
      fetchUsersList();
    } catch (err) {
      message.error("Lỗi khi cập nhật quyền!");
    }
  };

  const handleToggleUserStatus = async (user) => {
    const newStatus = user.status === 'banned' ? 'hoat_dong' : 'banned';
    try {
      await api.put(`/user/admin/${user.id}/status`, { status: newStatus });
      message.success(`Đã ${newStatus === 'banned' ? 'khóa' : 'mở khóa'} tài khoản thành công!`);
      fetchUsersList();
    } catch (err) {
      message.error("Lỗi cập nhật trạng thái!");
    }
  };

  const handleSaveCompany = async () => {
      try {
          if (editingCompanyId) {
               await api.put(`/company/admin/${editingCompanyId}`, companyForm);
               message.success("Cập nhật công ty thành công!");
          } else {
               await api.post(`/company/admin`, companyForm);
               message.success("Thêm công ty thành công!");
          }
          setIsCompanyModalOpen(false);
          fetchCompaniesList();
      } catch(err) {
          message.error("Lỗi lưu công ty");
      }
  };

  const handleDeleteCompany = async (id) => {
      if (!window.confirm('Bạn có chắc chắn muốn xóa công ty này? Toàn bộ nhân viên sẽ bị mất liên kết.')) return;
      try {
          await api.delete(`/company/admin/${id}`);
          message.success("Xóa công ty thành công!");
          fetchCompaniesList();
      } catch(err) {
          message.error("Lỗi xóa công ty");
      }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories/admin');
      setCategories(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get('/courses/admin');
      setCourses(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchOnboardingConfig = async () => {
    try {
      const res = await api.get('/company/onboarding-config');
      if (res.data) {
        setOnboardingConfig({
          customJobs: res.data.customJobs || '',
          customSkills: res.data.customSkills || '',
          customGoals: res.data.customGoals || '',
          customInterests: res.data.customInterests || ''
        });
      }
    } catch (err) { console.error(err); }
  };

  const handleSaveOnboardingConfig = async () => {
    setSavingOnboarding(true);
    try {
      await api.put('/company/onboarding-config', onboardingConfig);
      message.success("Lưu cấu hình khảo sát thành công!");
    } catch (err) {
      message.error("Không thể lưu cấu hình!");
    } finally {
      setSavingOnboarding(false);
    }
  };

  const handleFileUpload = async (e, type, context = 'skill', extraIndex = null) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('file', file);

    setIsUploading(true);
    setPercent(0);
    setUploadProgress(type === 'image' ? "Đang xử lý hình ảnh..." : "Đang xử lý video...");

    try {
        const endpoint = type === 'image' ? '/images/upload' : '/videos/upload';
        
        const progressInterval = setInterval(() => {
          setPercent(prev => (prev >= 90 ? 90 : prev + 10));
        }, 300);

        const res = await api.post(endpoint, uploadData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });

        clearInterval(progressInterval);
        setPercent(100);
        
        const url = type === 'image' ? res.data.imageUrl : res.data.videoUrl;
        
        if (context === 'course') {
            setFormData(prev => ({ ...prev, imageUrl: url }));
        } else if (context === 'lesson' && extraIndex !== null) {
            updateLesson(extraIndex, 'videoUrl', url);
        }
        
        message.success("Tải lên thành công!");
    } catch (err) {
        console.error("Upload failed", err);
        message.error("Tải lên thất bại!");
    } finally {
        setTimeout(() => {
          setIsUploading(false);
          setUploadProgress("");
          setPercent(0);
        }, 1000);
    }
  };

  const openNewCourseModal = () => {
    setIsEditMode(false);
    setEditingCourseId(null);
    setFormData({ 
      title: '', description: '', imageUrl: '', category: '', 
      level: 'Cơ bản', lessons: [], quizzes: [] 
    });
    setIsModalOpen(true);
  };

  const handleEditCourse = async (course) => {
    const hide = message.loading('Đang tải chi tiết...', 0);
    try {
      const res = await api.get(`/courses/${course.id}`);
      const full = res.data;
      setEditingCourseId(full.id);
      setIsEditMode(true);
      setFormData({
        title: full.title || '',
        description: full.description || '',
        imageUrl: full.imageUrl || '',
        level: full.level || 'Cơ bản',
        categoryId: full.category?.id || '',
        lessons: (full.lessons || []).map(ls => ({
          title: ls.title || '',
          videoUrl: ls.videos?.[0]?.url || ls.videoUrl || '',
          content: ls.content || ls.readingText || '',
          orderIndex: ls.orderIndex || 0
        })),
        quizzes: (full.quizzes || []).map(qz => ({
          title: qz.title || 'Bài kiểm tra',
          questions: (qz.questions || []).map(q => ({
            text: q.text || '',
            difficulty: q.difficulty || 'MEDIUM',
            lessonIndex: q.lessonIndex || 0,
            type: q.type || 'SINGLE_CHOICE',
            options: (q.options || []).map(o => ({
              text: o.text || '',
              isCorrect: o.isCorrect || false,
              explanation: o.explanation || ''
            }))
          }))
        }))
      });
      setIsModalOpen(true);
    } catch (err) {
      message.error("Không thể tải chi tiết khóa học!");
    } finally {
      hide();
    }
  };

  const handleSaveCourse = async () => {
    if (!formData.title) return message.warning("Vui lòng nhập tên khóa học!");
    setSavingCourse(true);
    try {
      if (isEditMode) {
        await api.put(`/courses/${editingCourseId}`, formData);
        message.success("Cập nhật khóa học thành công!");
      } else {
        await api.post('/courses', formData);
        message.success("Thêm khóa học mới thành công!");
      }
      setIsModalOpen(false);
      fetchCourses();
    } catch (err) {
      message.error("Lỗi khi lưu khóa học!");
    } finally {
      setSavingCourse(false);
    }
  };

  const updateLesson = (index, field, value) => {
    setFormData(prev => {
      const newLessons = [...(prev.lessons || [])];
      newLessons[index] = { ...newLessons[index], [field]: value };
      return { ...prev, lessons: newLessons };
    });
  };

  const addLesson = () => {
    setFormData(prev => ({
      ...prev,
      lessons: [...(prev.lessons || []), { title: '', content: '', videoUrl: '', orderIndex: (prev.lessons || []).length }]
    }));
  };

  const addQuiz = () => {
    setFormData(prev => ({
      ...prev,
      quizzes: [...(prev.quizzes || []), { title: 'Bộ câu hỏi mới', questions: [] }]
    }));
  };

  const addQuestion = (qzIdx) => {
    const nQ = [...formData.quizzes];
    nQ[qzIdx].questions.push({
      text: '',
      difficulty: 'MEDIUM',
      lessonIndex: 0,
      type: 'SINGLE_CHOICE',
      options: [
        { text: '', isCorrect: false, explanation: '' }
      ]
    });
    setFormData({...formData, quizzes: nQ});
  };

  const handleGenerateQuizWithAI = async (lesson, lessonIdx) => {
    if (!lesson || !lesson.content || lesson.content.trim().length < 10) {
      message.warning(`Bài học "${lesson?.title || 'không tên'}" không có đủ nội dung để AI phân tích.`);
      return;
    }

    setIsGeneratingQuiz(true);
    setUploadProgress(`AI của SmartBuddy đang đọc bài "${lesson.title}" và soạn đề...`);
    try {
      const response = await api.post('/ai/generate-quiz', {
        content: lesson.content,
        lessonTitle: lesson.title
      });
      
      const aiQuestions = response.data;
      if (Array.isArray(aiQuestions) && aiQuestions.length > 0) {
        const newQuiz = {
          title: `Bài tập củng cố: ${lesson.title}`,
          level: formData.level || 'MEDIUM',
          questions: aiQuestions.map(q => ({
            ...q,
            lessonIndex: parseInt(lessonIdx)
          }))
        };
        
        setFormData(prev => ({
          ...prev,
          quizzes: [...(prev.quizzes || []), newQuiz]
        }));
        message.success(`Đã soạn xong 10 câu hỏi cho bài: ${lesson.title}`);
        // Chuyển tập trung đến Quiz mới nhất
      } else {
        message.error("AI không trả về kết quả hợp lệ. Vui lòng thử lại.");
      }
    } catch (error) {
      console.error("Lỗi AI:", error);
      message.error("Có lỗi khi gọi AI soạn đề.");
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const updateQuestion = (qzIdx, qIdx, field, value) => {
    setFormData(prev => {
      const newQzs = [...(prev.quizzes || [])];
      newQzs[qzIdx].questions[qIdx] = { ...newQzs[qzIdx].questions[qIdx], [field]: value };
      return { ...prev, quizzes: newQzs };
    });
  };

  const updateOption = (qzIdx, qIdx, oIdx, field, value) => {
    setFormData(prev => {
      const newQzs = [...(prev.quizzes || [])];
      newQzs[qzIdx].questions[qIdx].options[oIdx] = { ...newQzs[qzIdx].questions[qIdx].options[oIdx], [field]: value };
      return { ...prev, quizzes: newQzs };
    });
  };

  const openNewCourseCatModal = () => {
    setIsCourseCatEditMode(false);
    setCourseCatForm({ name: '', description: '', parentCategoryId: '', status: 'active' });
    setIsCourseCatModalOpen(true);
  };

  const handleEditCourseCat = (cat) => {
    setIsCourseCatEditMode(true);
    setEditingCourseCatId(cat.id);
    setCourseCatForm({
      name: cat.name || '',
      description: cat.description || '',
      parentCategoryId: cat.parentCategory?.id || '',
      status: cat.status || 'active'
    });
    setIsCourseCatModalOpen(true);
  };

  const handleSaveCourseCategory = async () => {
    if (!courseCatForm.name) return message.warning("Vui lòng nhập tên danh mục!");
    try {
      const payload = {
        name: courseCatForm.name,
        description: courseCatForm.description,
        status: courseCatForm.status,
        parentCategory: courseCatForm.parentCategoryId ? { id: courseCatForm.parentCategoryId } : null
      };
      if (isCourseCatEditMode) {
        await api.put(`/categories/${editingCourseCatId}`, payload);
        message.success("Cập nhật danh mục lộ trình thành công!");
      } else {
        await api.post('/categories', payload);
        message.success("Thêm danh mục lộ trình mới thành công!");
      }
      setIsCourseCatModalOpen(false);
      fetchCategories();
    } catch (err) {
      message.error("Lỗi khi lưu danh mục!");
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#f8f9ff] flex items-center justify-center">
       <div className="text-center">
          <Loader2 className="animate-spin text-[#0050b3] mx-auto mb-4" size={48}/>
          <p className="text-[#2b3674] font-bold text-lg">Đang khởi tạo hệ thống quản trị...</p>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fe] flex font-sans text-[#2b3674]">
      {/* SIDEBAR */}
      <aside className="w-[280px] bg-white border-r border-gray-100 flex flex-col fixed h-full z-30 shadow-sm">
        <div className="p-8 pb-4">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-tr from-[#0050b3] to-[#1890ff] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
               <GraduationCap size={24} strokeWidth={2.5}/>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-[#1b2559]">ANTIGRAVITY</h1>
              <span className="text-[10px] font-bold text-[#a3aed1] uppercase tracking-[0.2em]">
                {JSON.parse(localStorage.getItem('user'))?.companyId ? JSON.parse(localStorage.getItem('user')).companyName : 'Learning Admin'}
              </span>
            </div>
          </div>

          <nav className="space-y-1.5">
            {[
              { id: 'overview', label: 'Tổng Quan', icon: <LayoutDashboard size={20}/> },
              ...(userRole === 'ROLE_ADMIN' 
                  ? [
                      { id: 'manage_users', label: 'Quản Lý Người Dùng', icon: <Users size={20}/> },
                      { id: 'companies', label: 'Quản Lý Doanh Nghiệp', icon: <LayoutDashboard size={20}/> }
                    ]
                  : [{ id: 'users', label: 'Thống Kê Tài Khoản', icon: <Users size={20}/> }]),
              { id: 'courses', label: 'Lộ Trình Học', icon: <BookOpen size={20}/> },
              { id: 'course_cats', label: 'Danh Mục Lộ Trình', icon: <Filter size={20}/> },
              { id: 'enrollments', label: 'Quản Lý Học Viên', icon: <GraduationCap size={20}/> },
              { id: 'chat', label: 'Hỗ Trợ (Chat)', icon: <MessageSquare size={20}/>, badge: unreadChatCount },
              ...(userRole === 'ROLE_COMPANY_ADMIN' ? [{ id: 'onboarding', label: 'Cấu Hình Khảo Sát', icon: <Settings size={20}/> }] : [])
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl font-bold transition-all duration-300 group ${
                  activeTab === item.id 
                    ? 'bg-[#f4f7fe] text-[#0050b3] shadow-inner' 
                    : 'text-[#a3aed1] hover:text-[#0050b3] hover:bg-gray-50'
                }`}
              >
                <span className={`transition-transform duration-300 group-hover:scale-110 ${activeTab === item.id ? 'text-[#0050b3]' : 'text-[#a3aed1]'}`}>
                  {item.icon}
                </span>
                <span className="text-[14px]">{item.label}</span>
                {item.badge > 0 && activeTab !== item.id && (
                  <span className="ml-auto bg-red-500 text-white text-[10px] font-black rounded-full w-5 h-5 flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
                {activeTab === item.id && <div className="ml-auto w-1.5 h-6 bg-[#0050b3] rounded-full shadow-lg shadow-blue-500"/>}
              </button>
            ))}
          </nav>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 ml-[280px] p-8 pt-6 overflow-x-hidden">
        {/* TOP BAR */}
        <header className="flex justify-between items-center mb-8 bg-white/80 backdrop-blur-xl p-4 rounded-3xl border border-white shadow-sm sticky top-0 z-20">
          <div>
            <Breadcrumb items={[{ title: 'Hệ thống' }, { title: activeTab === 'overview' ? 'Bảng điều khiển' : activeTab === 'courses' ? 'Khóa học' : activeTab === 'users' ? 'Thống kê tài khoản' : activeTab === 'manage_users' ? 'Quản lý người dùng' : activeTab === 'companies' ? 'Quản lý doanh nghiệp' : 'Danh mục' }]} />
            <h2 className="text-2xl font-black text-[#1b2559] mt-1 capitalize">
              {activeTab === 'overview' ? 'Thống Kê Tổng Quan' : activeTab === 'courses' ? 'Quản Lý Lộ Trình' : activeTab === 'chat' ? 'Hỗ trợ Học viên' : activeTab === 'users' ? 'Thống Kê Tài Khoản' : activeTab === 'manage_users' ? 'Quản Lý Người Dùng' : activeTab === 'companies' ? 'Quản Lý Doanh Nghiệp' : 'Danh mục Đào tạo'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a3aed1]" size={18}/>
              <input type="text" placeholder="Tìm kiếm nhanh..." className="bg-[#f4f7fe] border-none py-2.5 pl-12 pr-6 rounded-2xl w-[260px] text-[13px] font-medium focus:ring-2 focus:ring-blue-100 outline-none transition-all" />
            </div>
            <Badge dot color="#52c41a">
              <button className="p-2.5 bg-[#f4f7fe] text-[#a3aed1] rounded-2xl hover:text-[#0050b3] transition-colors"><Bell size={20}/></button>
            </Badge>
            <Avatar size={44} className="bg-[#0050b3] cursor-pointer shadow-md shadow-blue-100">AD</Avatar>
          </div>
        </header>

        {/* TAB CONTENTS */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <Row gutter={[24, 24]}>
              {[
                { label: 'Học viên active', val: stats.totalWorkers, icon: <Users size={22}/>, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Khóa học', val: stats.totalCourses, icon: <BookOpen size={22}/>, color: 'text-purple-600', bg: 'bg-purple-50' },
                { label: 'Tỉ lệ hoàn thành', val: stats.completionRate, icon: <TrendingUp size={22}/>, color: 'text-green-600', bg: 'bg-green-50' },
                { label: 'Chứng chỉ cấp', val: stats.totalCertificates, icon: <Award size={22}/>, color: 'text-orange-600', bg: 'bg-orange-50' }
              ].map((s, i) => (
                <Col span={6} key={i}>
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50 flex items-center gap-5 hover:shadow-md transition-shadow">
                    <div className={`${s.bg} ${s.color} p-4 rounded-2xl`}>{s.icon}</div>
                    <div>
                      <p className="text-[13px] font-bold text-[#a3aed1] mb-1">{s.label}</p>
                      <p className="text-2xl font-black text-[#1b2559]">{s.val}</p>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
            
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-50 h-[400px] flex flex-col">
               <h3 className="text-lg font-black text-[#1b2559] mb-6">Biểu Đồ Tương Tác 7 Ngày Qua</h3>
               {chartData.length > 0 ? (
                 <div className="flex-1 w-full min-h-0">
                   <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                       <defs>
                         <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#1890ff" stopOpacity={0.8}/>
                           <stop offset="95%" stopColor="#1890ff" stopOpacity={0}/>
                         </linearGradient>
                         <linearGradient id="colorCerts" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#52c41a" stopOpacity={0.8}/>
                           <stop offset="95%" stopColor="#52c41a" stopOpacity={0}/>
                         </linearGradient>
                       </defs>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                       <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#a3aed1'}} dy={10} />
                       <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#a3aed1'}} dx={-10} />
                       <RechartsTooltip 
                         contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
                       />
                       <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="circle"/>
                       <Area type="monotone" dataKey="newUsers" name="Người dùng mới" stroke="#1890ff" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
                       <Area type="monotone" dataKey="certificates" name="Chứng chỉ hoàn thành" stroke="#52c41a" strokeWidth={3} fillOpacity={1} fill="url(#colorCerts)" />
                     </AreaChart>
                   </ResponsiveContainer>
                 </div>
               ) : (
                 <div className="flex-1 flex items-center justify-center">
                   <Empty description="Đang tải dữ liệu biểu đồ..." />
                 </div>
               )}
            </div>
          </div>
        )}

        {activeTab === 'manage_users' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
              <div>
                <h3 className="text-xl font-black text-[#1b2559]">Quản Lý Người Dùng</h3>
                <p className="text-[13px] text-gray-500 mt-1">Cấp quyền Quản trị công ty (B2B) hoặc Super Admin</p>
              </div>
              <Button
                type="primary"
                size="large"
                onClick={() => { setCreateUserForm({ username: '', email: '', password: '', role: 'ROLE_USER', companyCode: '' }); setIsCreateUserModalOpen(true); }}
                className="bg-[#0050b3] font-bold rounded-xl flex items-center gap-2 h-12 px-6"
                icon={<Plus size={18}/>}
              >
                Tạo Tài Khoản
              </Button>
            </div>
            
            <div className="bg-white rounded-3xl shadow-sm border border-gray-50 overflow-hidden">
               <div className="p-6">
                 <div className="mb-6 relative">
                   <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                   <input 
                     type="text" 
                     placeholder="Tìm kiếm tài khoản (Tên, Email)..." 
                     className="w-full bg-[#f4f7fe] border-none py-3 pl-12 pr-6 rounded-2xl text-[14px] font-medium focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                     value={searchUser}
                     onChange={(e) => setSearchUser(e.target.value)}
                   />
                 </div>
                 <List
                   itemLayout="horizontal"
                   dataSource={usersList.filter(u => u.username?.toLowerCase().includes(searchUser.toLowerCase()) || u.email?.toLowerCase().includes(searchUser.toLowerCase()))}
                   renderItem={(item) => (
                     <List.Item className="hover:bg-gray-50 transition-colors rounded-xl px-4 my-2 border-b-0 border border-transparent hover:border-blue-50">
                       <List.Item.Meta
                         avatar={<Avatar size={48} className="bg-gradient-to-tr from-[#0050b3] to-[#1890ff] text-white shadow-md font-black">{item.username?.[0]?.toUpperCase()}</Avatar>}
                         title={<span className="font-bold text-[#1b2559] text-base">{item.username}</span>}
                         description={<span className="text-gray-500">{item.email}</span>}
                       />
                       <div className="flex items-center gap-4">
                          {item.role === 'ROLE_COMPANY_ADMIN' && (
                            <Select
                              value={item.company?.id}
                              onChange={(val) => handleUpdateUserRole(item.id, 'ROLE_COMPANY_ADMIN', val)}
                              placeholder="Gắn công ty..."
                              className="w-48 font-bold"
                              options={companiesList.map(c => ({ value: c.id, label: c.name }))}
                            />
                          )}
                           <Select
                            value={item.role}
                            onChange={(val) => {
                               handleUpdateUserRole(item.id, val, item.company?.id);
                            }}
                            className="w-48 font-bold"
                            options={[
                               {value: 'ROLE_USER', label: 'Học viên (Cá nhân)'},
                               {value: 'ROLE_COMPANY_ADMIN', label: 'Quản trị viên công ty'},
                               {value: 'ROLE_ADMIN', label: 'Super Admin'}
                            ]}
                          />
                          <Button
                            type="text"
                            danger={item.status !== 'banned'}
                            className={item.status === 'banned' ? "text-green-500 font-bold bg-green-50" : "font-bold bg-red-50"}
                            onClick={() => handleToggleUserStatus(item)}
                          >
                             {item.status === 'banned' ? 'Mở Khóa' : 'Khóa'}
                          </Button>
                       </div>
                     </List.Item>
                   )}
                   locale={{ emptyText: <Empty description="Chưa có dữ liệu" /> }}
                 />
               </div>
            </div>
          </div>
        )}

        {activeTab === 'companies' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
              <div>
                <h3 className="text-xl font-black text-[#1b2559]">Quản Lý Doanh Nghiệp (B2B)</h3>
                <p className="text-[13px] text-gray-500 mt-1">Danh sách các đối tác doanh nghiệp trên hệ thống</p>
              </div>
              <Button type="primary" size="large" onClick={() => { setEditingCompanyId(null); setCompanyForm({name: '', subdomain: ''}); setIsCompanyModalOpen(true); }} className="bg-[#0050b3] font-bold rounded-xl flex items-center gap-2 h-12 px-6">
                 <Plus size={18} /> Thêm Công Ty
              </Button>
            </div>
            <div className="bg-white rounded-3xl shadow-sm border border-gray-50 overflow-hidden">
               <div className="p-6">
                 <List
                   itemLayout="horizontal"
                   dataSource={companiesList}
                   renderItem={(item) => (
                     <List.Item className="hover:bg-gray-50 transition-colors rounded-xl px-4 my-2 border-b-0 border border-transparent hover:border-blue-50">
                       <List.Item.Meta
                         avatar={<div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0050b3] flex items-center justify-center font-bold text-lg"><LayoutDashboard size={24}/></div>}
                         title={<span className="font-bold text-[#1b2559] text-base">{item.name}</span>}
                       />
                       <div className="flex items-center gap-2">
                          <Button type="text" className="text-blue-600 font-bold bg-blue-50" onClick={() => { setEditingCompanyId(item.id); setCompanyForm({name: item.name, subdomain: item.subdomain || ''}); setIsCompanyModalOpen(true); }}>Sửa</Button>
                          <Button type="text" danger className="font-bold bg-red-50" onClick={() => handleDeleteCompany(item.id)}>Xóa</Button>
                       </div>
                     </List.Item>
                   )}
                   locale={{ emptyText: <Empty description="Chưa có công ty nào" /> }}
                 />
               </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
              <div>
                <h3 className="text-xl font-black text-[#1b2559]">Thống Kê Điểm Số</h3>
                <p className="text-[13px] text-gray-500 mt-1">Danh sách xếp hạng và điểm số của từng tài khoản trong công ty</p>
              </div>
            </div>
            
            <div className="bg-white rounded-3xl shadow-sm border border-gray-50 overflow-hidden">
               <div className="p-6">
                 <List
                   itemLayout="horizontal"
                   dataSource={companyUserScores}
                   renderItem={(item, index) => (
                     <List.Item className="hover:bg-gray-50 transition-colors rounded-xl px-4 my-2 border-b-0 border border-transparent hover:border-blue-50">
                       <List.Item.Meta
                         avatar={<div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#0050b3] to-[#1890ff] text-white shadow-md flex items-center justify-center font-black text-lg ring-4 ring-blue-50">{index + 1}</div>}
                         title={<span className="font-bold text-[#1b2559] text-base">{item.username}</span>}
                         description={<span className="text-gray-500">{item.email || 'Chưa cập nhật email'}</span>}
                       />
                       <div className="flex flex-col items-end gap-1">
                          <div className="flex items-center gap-2">
                             <span className="text-xs uppercase tracking-widest text-gray-400 font-bold">Tổng điểm</span>
                             <span className="text-2xl font-black text-[#0050b3]">{item.totalScore}</span>
                          </div>
                          <Tag color="blue" className="rounded-full px-3 py-1 m-0 font-bold border-none bg-blue-50 text-blue-600">
                             Đã thi {item.quizCount} bài
                          </Tag>
                       </div>
                     </List.Item>
                   )}
                   locale={{ emptyText: <Empty description="Chưa có dữ liệu thống kê" /> }}
                 />
               </div>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (() => {
          const filteredCourses = courses.filter(c => c.title.toLowerCase().includes(searchCourse.toLowerCase()));
          const pageSize = 6;
          const totalPages = Math.ceil(filteredCourses.length / pageSize);
          const paginatedCourses = filteredCourses.slice((coursePage - 1) * pageSize, coursePage * pageSize);

          return (
          <div className="space-y-6 animate-in slide-in-from-bottom-5 duration-500">
             <div className="flex justify-between items-center">
                <div className="flex gap-3 items-center">
                   <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                      <input 
                        type="text" 
                        placeholder="Tìm kiếm lộ trình..." 
                        value={searchCourse}
                        onChange={(e) => {setSearchCourse(e.target.value); setCoursePage(1);}}
                        className="w-72 bg-white border border-gray-100 py-3 pl-12 pr-6 rounded-2xl text-[14px] font-bold focus:ring-2 focus:ring-blue-100 outline-none transition-all shadow-sm"
                      />
                   </div>
                   <button className="px-5 py-3 bg-white border border-gray-100 text-[#2b3674] font-bold rounded-2xl shadow-sm flex items-center gap-2 hover:bg-gray-50 transition-all"><Filter size={18}/> Lọc</button>
                </div>
                <button 
                  onClick={openNewCourseModal}
                  className="bg-gradient-to-tr from-[#0050b3] to-[#1890ff] text-white px-8 py-3.5 rounded-2xl font-black flex items-center gap-3 shadow-lg shadow-blue-200 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  <Plus size={22} strokeWidth={3}/> THÊM LỘ TRÌNH MỚI
                </button>
             </div>

             <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {paginatedCourses.map(course => (
                  <div key={course.id} className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-50 flex gap-6 hover:shadow-xl hover:shadow-blue-500/5 transition-all group">
                    <div className="w-40 h-40 bg-gray-100 rounded-[24px] overflow-hidden shrink-0 relative">
                       {course.imageUrl ? (
                         <img src={course.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <BookOpen size={48}/>
                         </div>
                       )}
                    </div>
                    <div className="flex-1">
                       <div className="flex justify-between items-start">
                          <div>
                             <div className="flex items-center gap-2 mb-1">
                                <span className="bg-blue-50 text-[#0050b3] px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">{course.category?.name || 'Chưa phân loại'}</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${course.level === 'Nâng cao' ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-green-600'}`}>{course.level}</span>
                             </div>
                             <h4 className="text-lg font-black text-[#1b2559] line-clamp-1">{course.title}</h4>
                             <p className="text-[13px] text-[#a3aed1] font-medium line-clamp-1 mt-1">{course.description}</p>
                          </div>
                          <div className="flex gap-1">
                             <button onClick={() => handleEditCourse(course)} className="p-2 text-[#0050b3] hover:bg-blue-50 rounded-xl transition-all"><Edit size={18}/></button>
                             <button className="p-2 text-[#ff4d4f] hover:bg-red-50 rounded-xl transition-all"><Trash2 size={18}/></button>
                          </div>
                       </div>
                       
                       <div className="mt-4 pt-4 border-t border-dashed border-gray-100 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#a3aed1]">
                          <span>Cập nhật gần đây</span>
                          <span className="flex items-center gap-1 text-[#52c41a]"><Check size={12}/> Đang hoạt động</span>
                       </div>
                    </div>
                  </div>
                ))}
             </div>
             {totalPages > 1 && (
                <div className="flex justify-center mt-8">
                   <Pagination current={coursePage} total={filteredCourses.length} pageSize={pageSize} onChange={(page) => setCoursePage(page)} />
                </div>
             )}
          </div>
        )})()}

        {activeTab === 'course_cats' && (
          <div className="space-y-6 animate-in slide-in-from-left-10 duration-500 max-w-[1000px]">
             <div className="bg-white p-8 rounded-[32px] border border-gray-50 shadow-sm">
                <div className="flex justify-between items-center mb-8 pb-6 border-b border-gray-50">
                   <div>
                      <h3 className="text-xl font-black text-[#1b2559]">Danh mục Lộ trình đào tạo</h3>
                      <p className="text-[13px] text-[#a3aed1] font-medium mt-1">Quản lý cách phân loại cho các khóa học lộ trình (Table: danh_muc)</p>
                   </div>
                   <button 
                     onClick={openNewCourseCatModal}
                     className="bg-[#0050b3] text-white px-6 py-3 rounded-2xl font-black flex items-center gap-2 hover:bg-[#003a8c] shadow-lg shadow-blue-100"
                   >
                     <Plus size={20} strokeWidth={3}/> THÊM DANH MỤC LỘ TRÌNH
                   </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {categories.map(cat => (
                     <div key={cat.id} className="flex items-center justify-between p-5 bg-[#f8f9ff] rounded-2xl border border-blue-50 hover:border-blue-200 transition-all group">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-[#1890ff]">
                              <Filter size={24}/>
                           </div>
                           <div>
                              <div className="flex items-center gap-2">
                                 <div className="font-black text-[#1b2559] text-[15px]">{cat.name}</div>
                                 <Badge status={cat.status === 'active' ? 'success' : 'error'} />
                              </div>
                              <div className="text-[11px] text-[#a3aed1] font-bold uppercase tracking-wider">
                                 {cat.parentCategory ? `Con của: ${cat.parentCategory.name}` : 'Danh mục gốc'}
                              </div>
                           </div>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={() => handleEditCourseCat(cat)} className="p-2 text-[#0050b3] hover:bg-white rounded-lg transition-all"><Edit size={16}/></button>
                           <button className="p-2 text-[#ff4d4f] hover:bg-white rounded-lg transition-all"><Trash2 size={16}/></button>
                        </div>
                     </div>
                   ))}
                </div>
             </div>
          </div>
        )}

        {activeTab === 'onboarding' && (
          <div className="space-y-6 animate-in slide-in-from-bottom-5 duration-500 max-w-[800px]">
             <div className="bg-white p-8 rounded-[32px] border border-gray-50 shadow-sm">
                <div className="mb-8 border-b border-gray-50 pb-6">
                   <h3 className="text-xl font-black text-[#1b2559]">Cấu Hình Khảo Sát Đầu Vào</h3>
                   <p className="text-[13px] text-[#a3aed1] font-medium mt-1">Thay thế các câu hỏi chung chung bằng các tuỳ chọn đặc thù của riêng doanh nghiệp bạn. Các mục cách nhau bằng dấu phẩy (,).</p>
                </div>
                
                <div className="space-y-6">
                   <div>
                      <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Danh sách Vị trí / Công việc</label>
                      <Input.TextArea 
                        rows={3} 
                        value={onboardingConfig.customJobs}
                        onChange={e => setOnboardingConfig({...onboardingConfig, customJobs: e.target.value})}
                        placeholder="VD: Thợ hàn xưởng A, Nhân viên KCS, Thợ ráp máy..." 
                        className="rounded-2xl border-2 font-medium p-4"
                      />
                   </div>
                   <div>
                      <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Danh sách Kỹ năng cần có</label>
                      <Input.TextArea 
                        rows={3} 
                        value={onboardingConfig.customSkills}
                        onChange={e => setOnboardingConfig({...onboardingConfig, customSkills: e.target.value})}
                        placeholder="VD: Quy trình 5S, Vận hành máy CNC, An toàn điện..." 
                        className="rounded-2xl border-2 font-medium p-4"
                      />
                   </div>
                   <div>
                      <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Mục tiêu phát triển</label>
                      <Input.TextArea 
                        rows={3} 
                        value={onboardingConfig.customGoals}
                        onChange={e => setOnboardingConfig({...onboardingConfig, customGoals: e.target.value})}
                        placeholder="VD: Tăng năng suất chuyền may, Lên bậc thợ, Thi tay nghề giỏi..." 
                        className="rounded-2xl border-2 font-medium p-4"
                      />
                   </div>
                   <div>
                      <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Lĩnh vực quan tâm (Interests)</label>
                      <Input.TextArea 
                        rows={3} 
                        value={onboardingConfig.customInterests}
                        onChange={e => setOnboardingConfig({...onboardingConfig, customInterests: e.target.value})}
                        placeholder="VD: Kỹ thuật mới, Tiếng Anh chuyên ngành, Kỹ năng mềm..." 
                        className="rounded-2xl border-2 font-medium p-4"
                      />
                   </div>
                   
                   <Button 
                     type="primary" 
                     onClick={handleSaveOnboardingConfig} 
                     loading={savingOnboarding}
                     className="w-full mt-4 bg-[#0050b3] h-12 rounded-xl font-black text-lg shadow-lg shadow-blue-200"
                   >
                     LƯU CẤU HÌNH
                   </Button>
                </div>
             </div>
          </div>
        )}
        {activeTab === 'enrollments' && (() => {
          const filtered = enrollments.filter(e => {
            const q = searchEnrollment.toLowerCase();
            return !q ||
              e.user?.username?.toLowerCase().includes(q) ||
              e.user?.email?.toLowerCase().includes(q) ||
              e.course?.title?.toLowerCase().includes(q);
          });
          return (
            <div className="space-y-6 animate-in fade-in duration-500">
              {/* Header */}
              <div className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
                <div>
                  <h3 className="text-xl font-black text-[#1b2559]">Quản Lý Học Viên</h3>
                  <p className="text-[13px] text-gray-500 mt-1">
                    Theo dõi tiến độ học tập của từng học viên trong hệ thống
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16}/>
                    <input
                      type="text"
                      placeholder="Tìm theo tên, email, khóa học..."
                      value={searchEnrollment}
                      onChange={e => setSearchEnrollment(e.target.value)}
                      className="w-72 bg-[#f4f7fe] border-none py-2.5 pl-10 pr-4 rounded-2xl text-[13px] font-medium focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <button
                    onClick={fetchEnrollments}
                    className="p-2.5 bg-[#f4f7fe] text-[#0050b3] rounded-2xl hover:bg-blue-50 transition-colors"
                    title="Làm mới"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
                  </button>
                </div>
              </div>

              {/* Stats summary */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Tổng đăng ký', val: enrollments.length, color: 'text-blue-600', bg: 'bg-blue-50', icon: <Users size={20}/> },
                  { label: 'Đang học (< 100%)', val: enrollments.filter(e => e.progressPercent < 100).length, color: 'text-orange-600', bg: 'bg-orange-50', icon: <BookOpen size={20}/> },
                  { label: 'Hoàn thành (100%)', val: enrollments.filter(e => e.progressPercent >= 100).length, color: 'text-green-600', bg: 'bg-green-50', icon: <Award size={20}/> },
                ].map((s, i) => (
                  <div key={i} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-50 flex items-center gap-4">
                    <div className={`${s.bg} ${s.color} p-3 rounded-2xl`}>{s.icon}</div>
                    <div>
                      <p className="text-[12px] font-bold text-[#a3aed1] uppercase tracking-wider">{s.label}</p>
                      <p className="text-2xl font-black text-[#1b2559]">{s.val}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-50 overflow-hidden">
                {/* Table Header */}
                <div className="grid grid-cols-[2fr_2.5fr_1.5fr_1fr_1fr] gap-4 px-6 py-4 bg-[#f8f9ff] border-b border-gray-100 text-[11px] font-black uppercase tracking-widest text-[#a3aed1]">
                  <span>Học viên</span>
                  <span>Khóa học</span>
                  <span>Tiến độ</span>
                  <span>Điểm cao nhất</span>
                  <span>Ngày đăng ký</span>
                </div>

                {filtered.length === 0 ? (
                  <div className="py-20 text-center">
                    <Empty description={<span className="text-[#a3aed1] font-medium">Chưa có dữ liệu đăng ký</span>} />
                  </div>
                ) : filtered.map((en, i) => {
                  const pct = en.progressPercent ?? 0;
                  const isFinished = pct >= 100;
                  const isStuck = pct === 0;
                  return (
                    <div
                      key={en.enrollmentId || i}
                      className="grid grid-cols-[2fr_2.5fr_1.5fr_1fr_1fr] gap-4 px-6 py-4 items-center border-b border-gray-50 hover:bg-[#f8f9ff] transition-colors"
                    >
                      {/* User */}
                      <div className="flex items-center gap-3">
                        <Avatar size={40} src={en.user?.avatar} icon={<UserOutlined/>}
                          className="bg-gradient-to-tr from-[#0050b3] to-[#1890ff] flex-shrink-0"/>
                        <div className="min-w-0">
                          <div className="font-bold text-[#1b2559] truncate text-[14px]">{en.user?.username}</div>
                          <div className="text-[11px] text-[#a3aed1] truncate">{en.user?.email}</div>
                        </div>
                      </div>

                      {/* Course */}
                      <div className="flex items-center gap-3">
                        {en.course?.imageUrl ? (
                          <img src={en.course.imageUrl} alt="" className="w-10 h-10 rounded-xl object-cover flex-shrink-0"/>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                            <BookOpen size={18} className="text-[#0050b3]"/>
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-[#1b2559] truncate text-[13px]">{en.course?.title}</div>
                          <span className="text-[10px] bg-blue-50 text-[#0050b3] px-2 py-0.5 rounded-full font-bold">
                            {en.course?.category}
                          </span>
                        </div>
                      </div>

                      {/* Progress */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-[12px] font-black ${isFinished ? 'text-green-600' : isStuck ? 'text-red-500' : 'text-orange-500'}`}>
                            {pct}%
                          </span>
                          <span className="text-[10px] text-[#a3aed1]">{en.completedLessons}/{en.totalLessons} bài</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${isFinished ? 'bg-green-500' : isStuck ? 'bg-red-400' : 'bg-gradient-to-r from-[#0050b3] to-[#1890ff]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Best Score */}
                      <div className="text-center">
                        {en.bestScore != null ? (
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-[13px] font-black ${
                            en.bestScore >= 80 ? 'bg-green-50 text-green-600' :
                            en.bestScore >= 50 ? 'bg-orange-50 text-orange-600' :
                            'bg-red-50 text-red-500'
                          }`}>
                            {en.bestScore.toFixed(0)}/100
                          </span>
                        ) : (
                          <span className="text-[12px] text-[#a3aed1] font-medium">Chưa thi</span>
                        )}
                      </div>

                      {/* Enrolled At */}
                      <div className="text-[12px] text-[#a3aed1] font-medium">
                        {en.enrolledAt ? new Date(en.enrolledAt).toLocaleDateString('vi-VN') : '—'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {activeTab === 'chat' && (
          <div className="bg-white rounded-[32px] border border-gray-50 shadow-sm overflow-hidden flex h-[calc(100vh-220px)] animate-in fade-in duration-500">
            {/* Conversations List */}
            <div className="w-[350px] border-r border-gray-100 flex flex-col">
              <div className="p-6 border-b border-gray-50">
                <h3 className="text-xl font-black text-[#1b2559]">Hội thoại</h3>
                <p className="text-[13px] text-[#a3aed1] font-medium">Danh sách tin nhắn từ học viên</p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-10 text-center text-[#a3aed1]">Chưa có hội thoại nào</div>
                ) : (
                  <List
                    dataSource={conversations}
                    renderItem={(u) => (
                      <List.Item 
                        onClick={() => handleSelectUser(u)}
                        className={`cursor-pointer transition-all hover:bg-blue-50 px-6 py-4 flex items-center gap-4 border-none ${selectedUser?.id === u.id ? 'bg-blue-50 border-r-4 border-blue-600' : ''}`}
                      >
                        <Avatar size={48} src={u.avatar} icon={<UserOutlined />} className="shadow-sm" />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-[#1b2559] truncate">{u.username}</h4>
                          <p className="text-[12px] text-[#a3aed1] truncate">{u.email}</p>
                        </div>
                        <Badge status="processing" color="blue" />
                      </List.Item>
                    )}
                  />
                )}
              </div>
            </div>

            {/* Chat Window */}
            <div className="flex-1 flex flex-col bg-[#fbfcff]">
              {selectedUser ? (
                <>
                  <div className="p-6 bg-white border-b border-gray-50 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Avatar size={40} src={selectedUser.avatar} icon={<UserOutlined />} />
                      <div>
                        <h4 className="font-black text-[#1b2559]">{selectedUser.username}</h4>
                        <span className="text-[11px] text-[#52c41a] font-bold uppercase tracking-wider">Đang trực tuyến</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-8 space-y-5">
                    {chatMessages.map((msg, idx) => {
                      const isMe = msg.isMine || msg.sender?.id !== selectedUser.id;
                      const isLast = idx === chatMessages.length - 1;
                      const isRecalled = msg.recalled || msg.isRecalled;

                      if (isRecalled) {
                        return (
                          <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div className="max-w-[70%] p-3 px-5 rounded-2xl border border-dashed border-gray-200 text-gray-400 italic text-[13px] bg-gray-50/50">
                               🚫 Tin nhắn đã được thu hồi
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className="group relative flex items-center gap-2 max-w-[75%]">
                            {/* Recall button for Admin's own messages */}
                            {isMe && (
                                <button 
                                  onClick={() => handleRecallAdminMessage(msg.id)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-2 text-red-400 hover:bg-red-50 rounded-lg"
                                  title="Thu hồi tin nhắn"
                                >
                                  <UndoOutlined size={14} />
                                </button>
                            )}
                            
                            <div className={`p-4 rounded-2xl shadow-sm ${isMe ? 'bg-[#0050b3] text-white rounded-tr-none' : 'bg-white text-[#1b2559] rounded-tl-none border border-gray-100'}`}>
                              <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                              <span className={`text-[10px] mt-1 block opacity-60 ${isMe ? 'text-right' : 'text-left'}`}>
                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                          
                          {/* Read status for admin's last message */}
                          {isMe && isLast && (
                            <div className="flex items-center gap-1 mt-1 mr-1">
                               <span className={`text-[10px] font-bold ${(msg.read || msg.isRead) ? 'text-blue-500' : 'text-gray-400'}`}>
                                  {(msg.read || msg.isRead) ? 'Đã xem' : 'Đã gửi'}
                               </span>
                               {(msg.read || msg.isRead) ? <CheckOutlined className="text-blue-500 text-[10px]"/> : <CheckOutlined className="text-gray-400 text-[10px]"/>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="p-6 bg-white border-t border-gray-50">
                    <div className="flex gap-4">
                      <Input 
                        placeholder="Nhập câu trả lời..." 
                        value={adminMessage}
                        onChange={(e) => setAdminMessage(e.target.value)}
                        onPressEnter={handleSendAdminMessage}
                        className="rounded-2xl border-2 h-12 font-medium"
                      />
                      <Button 
                        type="primary" 
                        icon={<SendOutlined />} 
                        onClick={handleSendAdminMessage}
                        className="h-12 w-12 rounded-2xl bg-[#0050b3] flex items-center justify-center shadow-lg shadow-blue-200"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-20 text-center">
                  <div className="w-24 h-24 bg-blue-50 text-[#0050b3] rounded-full flex items-center justify-center mb-6">
                    <MessageSquare size={40} />
                  </div>
                  <h3 className="text-2xl font-black text-[#1b2559]">Chào Admin!</h3>
                  <p className="text-[#a3aed1] font-medium max-w-sm">Chọn một học viên từ danh sách bên trái để bắt đầu hỗ trợ trực tuyến.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* MODALS SECTION */}
      {isUploading && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#09152b] bg-opacity-80 backdrop-blur-md">
           <div className="w-[400px]">
              <div className="text-center mb-6">
                 <Loader2 className="animate-spin text-white mx-auto mb-4" size={48}/>
                 <p className="text-white font-black text-xl mb-1 tracking-tight">{uploadProgress}</p>
                 <p className="text-blue-200 text-sm font-medium">Vui lòng không đóng cửa sổ này hệ thống đang xử lý tệp của bạn</p>
              </div>
              <Progress 
                percent={percent} 
                strokeColor={{ '0%': '#108ee9', '100%': '#87d068' }} 
                status="active" 
                strokeWidth={12}
                format={p => <span className="text-white font-black">{p}%</span>}
              />
           </div>
        </div>
      )}

      {/* COURSE MODAL */}
      <Modal
        title={<div className="flex items-center gap-3 text-xl font-black py-4 px-2 tracking-tight text-[#1b2559]"><div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-[#0050b3]"><BookOpen size={20}/></div> {isEditMode ? 'CẬP NHẬT LỘ TRÌNH' : 'KHỞI TẠO LỘ TRÌNH MỚI'}</div>}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        width={1100}
        footer={[
          <Button key="cancel" onClick={() => setIsModalOpen(false)} className="rounded-xl px-10 h-12 font-bold border-2">Hủy Bỏ</Button>,
          <Button key="save" type="primary" onClick={handleSaveCourse} loading={savingCourse} className="rounded-xl px-10 h-12 font-black bg-[#0050b3] shadow-lg shadow-blue-200 uppercase tracking-wider">Lưu Tất Cả Thay Đổi</Button>
        ]}
        destroyOnHidden={true}
        styles={{ body: { padding: '10px 0 20px 0' } }}
      >
        <div className="px-10">
          <Tabs 
            defaultActiveKey="1" 
            className="curriculum-tabs"
            items={[
              {
                key: '1',
                label: <div className="flex items-center gap-2 px-6 py-2 font-black uppercase text-[12px] tracking-widest"><Settings size={16}/><span>Tổng quan & Thiết lập</span></div>,
                children: (
                  <div className="space-y-6 animate-in fade-in duration-300 pt-6 px-4 max-h-[550px] overflow-y-auto">
                    <Row gutter={24}>
                      <Col span={10}>
                         <div className="aspect-video bg-[#f8f9ff] border-2 border-dashed border-[#d9e3f1] rounded-[32px] flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer transition-all hover:bg-blue-50 hover:border-blue-300">
                            {formData.imageUrl ? (
                               <img src={formData.imageUrl} className="w-full h-full object-cover" alt="" />
                            ) : (
                               <div className="text-center p-8">
                                  <UploadCloud size={48} className="text-[#0050b3] mx-auto mb-3 opacity-20" />
                                  <p className="text-[14px] font-black text-[#0050b3]">TẢI ẢNH ĐẠI DIỆN</p>
                                  <p className="text-[11px] text-[#a3aed1] font-medium mt-1 uppercase tracking-wider">Tỷ lệ 16:9 . JPG / PNG</p>
                               </div>
                            )}
                            <input type="file" onChange={e => handleFileUpload(e, 'image', 'course')} className="absolute inset-0 opacity-0 cursor-pointer" />
                         </div>
                      </Col>
                      <Col span={14}>
                         <div className="space-y-5 px-4">
                            <div>
                               <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Tên Lộ Trình Đào Tạo *</label>
                               <Input 
                                 size="large" 
                                 value={formData.title} 
                                 onChange={e => setFormData({...formData, title: e.target.value})} 
                                 placeholder="Nhập tên khóa học thật ấn tượng..." 
                                 className="rounded-2xl border-2 hover:border-[#0050b3] focus:border-[#0050b3] font-black text-lg h-14"
                               />
                            </div>
                            <Row gutter={16}>
                               <Col span={12}>
                                  <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Lĩnh Vực</label>
                                  <Select 
                                    className="w-full curriculum-select h-12" 
                                    value={formData.categoryId} 
                                    onChange={v => setFormData({...formData, categoryId: v})} 
                                    options={categories.map(c => ({ value: c.id, label: c.name }))}
                                    placeholder="Chọn danh mục..."
                                  />
                               </Col>
                               <Col span={12}>
                                  <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Cấp Độ Người Học</label>
                                  <Select 
                                    className="w-full curriculum-select h-12" 
                                    value={formData.level} 
                                    onChange={v => setFormData({...formData, level: v})} 
                                    options={[{value:'Cơ bản', label:'Cơ bản'}, {value:'Thực hành', label:'Thực hành'}, {value:'Nâng cao', label:'Nâng cao'}]} 
                                  />
                               </Col>
                            </Row>
                         </div>
                      </Col>
                    </Row>
                    <div className="px-4">
                       <label className="block text-[12px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Mô Tả Lộ Trình (AI Sẽ Dùng Để Gợi Ý)</label>
                       <Input.TextArea 
                         rows={6} 
                         value={formData.description} 
                         onChange={e => setFormData({...formData, description: e.target.value})} 
                         placeholder="Khóa học này dạy điều gì cho công nhân? Mục tiêu cuối cùng là gì?..." 
                         className="rounded-3xl border-2 p-5 font-medium leading-relaxed"
                       />
                    </div>
                  </div>
                )
              },
              {
                key: '2',
                label: <div className="flex items-center gap-2 px-6 py-2 font-black uppercase text-[12px] tracking-widest"><Video size={16}/><span>Hệ thống Bài giảng</span></div>,
                children: (
                  <div className="px-4 space-y-6 max-h-[550px] overflow-y-auto relative pt-4">
                     <div className="flex justify-between items-center bg-white p-6 rounded-[32px] border border-blue-100 mb-8 sticky -top-5 z-20 shadow-lg shadow-blue-500/5">
                        <div>
                           <h4 className="text-xl font-black text-[#1b2559]">Quản lý cấu trúc bài giảng</h4>
                           <p className="text-[13px] text-[#0050b3] font-bold">Thứ tự bài học sẽ hiển thị đúng như trong lộ trình này.</p>
                        </div>
                        <button onClick={addLesson} className="flex items-center gap-2 bg-[#0050b3] text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-blue-200 hover:scale-105 transition-transform"><Plus size={18}/> THÊM BÀI MỚI</button>
                     </div>
                     
                     <div className="space-y-10 pb-20">
                        {(formData.lessons || []).map((ls, idx) => (
                           <div key={idx} className="bg-white border-2 border-gray-100 rounded-[40px] p-8 shadow-sm relative group hover:border-blue-200 hover:shadow-xl hover:shadow-blue-500/5 transition-all">
                              <div className="relative z-10">
                                 <div className="flex justify-between items-start mb-6">
                                    <div className="flex items-center gap-4">
                                       <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-blue-200">{idx + 1}</div>
                                       <div>
                                          <Input 
                                            value={ls.title} 
                                            onChange={e => updateLesson(idx, 'title', e.target.value)} 
                                            className="font-black text-xl border-none p-0 focus:ring-0 bg-transparent w-[500px]" 
                                            placeholder="Tên bài học (VD: Quy định về an toàn điện)..."
                                          />
                                          <div className="text-[11px] text-[#a3aed1] uppercase tracking-widest font-black mt-1">MODULE {idx + 1} | BÀI GIẢNG CHÍNH</div>
                                       </div>
                                    </div>
                                    <button onClick={() => setFormData({...formData, lessons: formData.lessons.filter((_, i) => i !== idx)})} className="p-2.5 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><Trash2 size={20}/></button>
                                 </div>
                                 
                                 <Row gutter={24}>
                                    <Col span={10}>
                                       <div className="bg-gray-50/50 p-6 rounded-[28px] border border-gray-100 h-full">
                                          <div className="flex items-center gap-2 mb-4">
                                             <PlayCircle className="text-[#0050b3]" size={18}/>
                                             <span className="text-[12px] font-black uppercase tracking-widest">Nội dung Video</span>
                                          </div>
                                          
                                          {ls.videoUrl ? (
                                             <div className="aspect-video bg-black rounded-2xl overflow-hidden relative mb-4 ring-4 ring-blue-50/50 group/vid">
                                                <video src={ls.videoUrl} className="w-full h-full object-cover opacity-80" />
                                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover/vid:opacity-100 transition-opacity">
                                                   <PlayCircle className="text-white" size={48} />
                                                </div>
                                                <button onClick={() => updateLesson(idx, 'videoUrl', '')} className="absolute top-2 right-2 bg-white/20 hover:bg-red-500 p-2 rounded-full text-white backdrop-blur-md transition-all"><X size={14}/></button>
                                             </div>
                                          ) : (
                                             <div className="aspect-video bg-[#f8f9ff] border-2 border-dashed border-blue-100 rounded-2xl flex flex-col items-center justify-center mb-4 transition-all hover:bg-blue-50 cursor-pointer relative group/upload">
                                                <Video size={40} className="text-[#0050b3] opacity-20 mb-2 group-hover/upload:scale-110 transition-transform" />
                                                <p className="text-[11px] font-black text-[#0050b3] uppercase tracking-widest">Chưa có video</p>
                                                <input type="file" accept="video/*" onChange={e => handleFileUpload(e, 'video', 'lesson', idx)} className="absolute inset-0 opacity-0 cursor-pointer" />
                                             </div>
                                          )}
                                          
                                          <div className="space-y-3">
                                             <Input 
                                               prefix={<Video size={14} className="text-[#a3aed1]"/>}
                                               placeholder="URL Video (Youtube, Cloudinary...)" 
                                               value={ls.videoUrl}
                                               onChange={e => updateLesson(idx, 'videoUrl', e.target.value)}
                                               className="rounded-xl font-medium border-gray-100"
                                             />
                                             <div className="relative">
                                                <button className="w-full bg-[#0050b3] text-white py-3 rounded-xl font-black text-[12px] flex items-center justify-center gap-2 shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all uppercase tracking-wider">
                                                   <UploadCloud size={16}/> TẢI VIDEO LÊN MÁY
                                                </button>
                                                <input type="file" accept="video/*" onChange={e => handleFileUpload(e, 'video', 'lesson', idx)} className="absolute inset-0 opacity-0 cursor-pointer" />
                                             </div>
                                          </div>
                                       </div>
                                    </Col>
                                    <Col span={14}>
                                       <div className="h-full flex flex-col">
                                          <div className="flex items-center justify-between mb-4">
                                             <div className="flex items-center gap-2">
                                                <FileText className="text-[#0050b3]" size={18}/>
                                                <span className="text-[12px] font-black uppercase tracking-widest">Tài liệu đọc nội bộ</span>
                                             </div>
                                             <button 
                                                onClick={() => handleGenerateQuizWithAI(ls, idx)}
                                                disabled={isGeneratingQuiz}
                                                className="flex items-center gap-2 bg-purple-600 text-white px-4 py-1.5 rounded-lg font-black text-[11px] hover:bg-purple-700 transition-all"
                                             >
                                                {isGeneratingQuiz ? <Loader2 className="animate-spin" size={14}/> : <Sparkles size={14}/>} AI SOẠN QUIZ
                                             </button>
                                          </div>
                                          <Input.TextArea 
                                             rows={11}
                                             value={ls.content}
                                             onChange={e => updateLesson(idx, 'content', e.target.value)}
                                             placeholder="Nhập nội dung giảng dạy bằng văn bản tại đây..."
                                             className="rounded-3xl border-gray-100 p-6 font-medium leading-relaxed bg-[#fbfcff] focus:bg-white transition-all flex-1"
                                          />
                                       </div>
                                    </Col>
                                 </Row>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
                )
              },
              {
                key: '3',
                label: <div className="flex items-center gap-2 px-6 py-2 font-black uppercase text-[12px] tracking-widest"><GraduationCap size={16}/><span>Ngân hàng Quiz & Câu hỏi</span></div>,
                children: (
                  <div className="pt-6 px-4 space-y-6 max-h-[550px] overflow-y-auto pb-10">
                     <div className="flex justify-between items-center bg-[#f8f9ff] p-5 rounded-3xl border border-blue-50 mb-4">
                        <div>
                           <h4 className="text-lg font-black text-[#1b2559]">Bộ câu hỏi lộ trình</h4>
                           <p className="text-[13px] text-[#0050b3] font-bold">Thêm các quiz test để đảm bảo học viên nắm vững kiến thức.</p>
                        </div>
                        <div className="flex items-center gap-3">
                           <Dropdown 
                              menu={{
                                 items: (formData.lessons || []).map((ls, idx) => ({
                                    key: idx,
                                    label: ls.title || `Bài học ${idx+1}`,
                                    disabled: !ls.content,
                                    icon: <FileText size={14}/>,
                                    extra: !ls.content ? <span className="text-[10px] opacity-50">(Trống)</span> : null,
                                    onClick: () => handleGenerateQuizWithAI(ls, idx)
                                 }))
                              }}
                              trigger={['click']}
                           ><span><button className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-2.5 rounded-2xl font-black shadow-lg shadow-purple-50 hover:scale-105 transition-all outline-none"><Sparkles size={18}/> AI SOẠN QUIZ</button></span></Dropdown>
                           <button onClick={addQuiz} className="flex items-center gap-2 bg-[#0050b3] text-white px-6 py-2.5 rounded-2xl font-black shadow-lg shadow-blue-100 hover:scale-105 transition-all"><Plus size={18}/> THÊM BỘ QUIZ</button>
                        </div>
                     </div>

                     {(formData.quizzes || []).map((qz, qzIdx) => (
                       <div key={qzIdx} className="bg-gray-50/50 p-8 rounded-[40px] border-2 border-dashed border-gray-200 mb-8">
                          <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-200 border-dashed">
                             <div className="flex items-center gap-4">
                                <div className="p-3 bg-white rounded-2xl shadow-sm text-[#0050b3]"><LayoutDashboard size={20}/></div>
                                <div>
                                   <Input 
                                     value={qz.title} 
                                     onChange={e => {
                                        const nQ = [...formData.quizzes]; 
                                        nQ[qzIdx].title = e.target.value; 
                                        setFormData({...formData, quizzes: nQ});
                                     }}
                                     className="font-black text-xl border-none p-0 focus:ring-0 bg-transparent w-[400px]" 
                                     placeholder="Tên bộ quiz..."
                                   />
                                   <div className="text-[11px] text-[#a3aed1] uppercase tracking-widest font-black mt-1">TỔNG {(qz.questions || []).length} CÂU HỎI TRONG BỘ</div>
                                </div>
                             </div>
                             <div className="flex gap-2">
                                <button onClick={() => addQuestion(qzIdx)} className="bg-white text-[#0050b3] border border-blue-100 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-50 transition-all shadow-sm"><Plus size={16}/> Thêm câu hỏi</button>
                                <button onClick={() => setFormData({...formData, quizzes: formData.quizzes.filter((_, i) => i !== qzIdx)})} className="p-2.5 bg-white text-red-500 border border-red-50 rounded-xl hover:bg-red-50 transition-all shadow-sm"><Trash2 size={20}/></button>
                             </div>
                          </div>

                          <div className="space-y-6">
                             {(qz.questions || []).map((q, qIdx) => (
                               <Collapse key={qIdx} className="bg-white rounded-[24px] overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow">
                                  <Collapse.Panel header={<div className="flex items-center gap-3 font-black text-[#1b2559] py-1"><span>{qIdx + 1}.</span> <span className="line-clamp-1">{q.text || "Đang soạn thảo câu hỏi..."}</span> {q.type === 'MULTIPLE_CHOICE' && <Badge status="processing" text="Nhiều đáp án" className="ml-2 font-bold opacity-60"/>}</div>} key="1">
                                     <div className="p-2 space-y-5 animate-in slide-in-from-top-2">
                                        <div>
                                           <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Nội dung câu hỏi</label>
                                           <Input.TextArea 
                                             value={q.text} 
                                             onChange={e => updateQuestion(qzIdx, qIdx, 'text', e.target.value)}
                                             rows={3} 
                                             className="rounded-2xl font-bold text-md border-gray-100 p-4"
                                             placeholder="Ví dụ: Đâu là quy tắc vàng khi làm việc tại xưởng cơ khí?"
                                           />
                                        </div>

                                        <Row gutter={16}>
                                           <Col span={8}>
                                              <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Loại câu hỏi</label>
                                              <Select 
                                                 className="w-full curriculum-select"
                                                 value={q.type}
                                                 onChange={v => updateQuestion(qzIdx, qIdx, 'type', v)}
                                                 options={[{value:'SINGLE_CHOICE', label:'Một đáp án đúng'}, {value:'MULTIPLE_CHOICE', label:'Nhiều đáp án đúng'}]}
                                              />
                                           </Col>
                                           <Col span={8}>
                                              <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Gắn với bài giảng</label>
                                              <Select 
                                                 className="w-full curriculum-select"
                                                 value={q.lessonIndex}
                                                 onChange={v => updateQuestion(qzIdx, qIdx, 'lessonIndex', v)}
                                                 options={(formData.lessons || []).map((l, i) => ({ value: i, label: `Bài ${i+1}: ${l.title || 'Bài học mới'}` }))}
                                              />
                                           </Col>
                                           <Col span={8}>
                                              <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Độ khó</label>
                                              <Select 
                                                 className="w-full curriculum-select"
                                                 value={q.difficulty}
                                                 onChange={v => updateQuestion(qzIdx, qIdx, 'difficulty', v)}
                                                 options={[{value:'EASY', label:'Dễ'}, {value:'MEDIUM', label:'Trung bình'}, {value:'HARD', label:'Khó'}]}
                                              />
                                           </Col>
                                        </Row>

                                        <div>
                                           <div className="flex justify-between items-center mb-4 pt-4 border-t border-dashed">
                                              <span className="text-[12px] font-black uppercase tracking-widest text-[#0050b3]">Danh sách các phương án</span>
                                              <button 
                                                onClick={() => {
                                                   const nQ = [...formData.quizzes];
                                                   nQ[qzIdx].questions[qIdx].options.push({ text: '', isCorrect: false, explanation: '' });
                                                   setFormData({...formData, quizzes: nQ});
                                                }}
                                                className="text-[#0050b3] font-black text-[12px] flex items-center gap-1 hover:underline"
                                              ><Plus size={14}/> THÊM PHƯƠNG ÁN</button>
                                           </div>
                                           <div className="space-y-3">
                                              {(q.options || []).map((opt, oIdx) => (
                                                <div key={oIdx} className="flex gap-4 items-center bg-gray-50/70 p-4 rounded-2xl border border-gray-100 group/ans hover:border-blue-100 hover:bg-white transition-all">
                                                   <div className="shrink-0">
                                                      {q.type === 'MULTIPLE_CHOICE' ? (
                                                        <Checkbox 
                                                          checked={opt.isCorrect} 
                                                          onChange={e => {
                                                            const nQ = [...formData.quizzes];
                                                            nQ[qzIdx].questions[qIdx].options[oIdx].isCorrect = e.target.checked;
                                                            setFormData({...formData, quizzes: nQ});
                                                          }} 
                                                          className="curriculum-check"
                                                        />
                                                      ) : (
                                                        <Radio 
                                                          checked={opt.isCorrect} 
                                                          onClick={() => {
                                                            const nQ = [...formData.quizzes];
                                                            nQ[qzIdx].questions[qIdx].options.forEach((o, i) => o.isCorrect = i === oIdx);
                                                            setFormData({...formData, quizzes: nQ});
                                                          }}
                                                          className="curriculum-radio"
                                                        />
                                                      )}
                                                   </div>
                                                   <Input 
                                                     value={opt.text} 
                                                     onChange={e => updateOption(qzIdx, qIdx, oIdx, 'text', e.target.value)} 
                                                     className="flex-1 font-bold border-none bg-transparent focus:bg-gray-50 p-2 rounded-xl transition-all"
                                                     placeholder="Nội dung phương án trả lời..."
                                                   />
                                                   <button 
                                                     onClick={() => {
                                                       const nQ = [...formData.quizzes];
                                                       nQ[qzIdx].questions[qIdx].options = nQ[qzIdx].questions[qIdx].options.filter((_, i) => i !== oIdx);
                                                       setFormData({...formData, quizzes: nQ});
                                                     }}
                                                     className="opacity-0 group-hover/ans:opacity-100 transition-opacity p-2 text-gray-300 hover:text-red-500"
                                                   ><X size={16}/></button>
                                                </div>
                                              ))}
                                           </div>
                                        </div>
                                     </div>
                                  </Collapse.Panel>
                               </Collapse>
                             ))}
                          </div>
                       </div>
                     ))}
                  </div>
                )
              }
            ]}
          />
        </div>
      </Modal>

      {/* COURSE CATEGORY MODAL */}
      <Modal
        title={<div className="flex items-center gap-3 text-xl font-black py-4 px-2 tracking-tight text-[#1b2559]"><div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-[#1890ff]"><Filter size={20}/></div> {isCourseCatEditMode ? 'CẬP NHẬT DANH MỤC LỘ TRÌNH' : 'THÊM DANH MỤC LỘ TRÌNH MỚI'}</div>}
        open={isCourseCatModalOpen}
        onCancel={() => setIsCourseCatModalOpen(false)}
        onOk={handleSaveCourseCategory}
        okText="Lưu lại"
        cancelText="Hủy"
        destroyOnHidden={true}
      >
        <div className="py-2 space-y-6">
           <div>
              <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Tên Danh Mục Lộ trình *</label>
              <Input 
                size="large" 
                value={courseCatForm.name} 
                onChange={e => setCourseCatForm({...courseCatForm, name: e.target.value})}
                placeholder="VD: Kỹ Thuật, Cơ Khí, May Mặc..." 
                className="rounded-2xl border-2 font-black h-12"
              />
           </div>
           <div>
              <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Mô Tả</label>
              <Input.TextArea 
                rows={4} 
                value={courseCatForm.description} 
                onChange={e => setCourseCatForm({...courseCatForm, description: e.target.value})}
                className="rounded-2xl border-2 font-medium"
              />
           </div>
           <Row gutter={16}>
              <Col span={14}>
                 <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Danh Mục Cha (Nên có)</label>
                 <Select 
                   className="w-full curriculum-select h-12" 
                   value={courseCatForm.parentCategoryId} 
                   onChange={v => setCourseCatForm({...courseCatForm, parentCategoryId: v})} 
                   options={categories.filter(c => c.id !== editingCourseCatId).map(c => ({ value: c.id, label: c.name }))}
                   placeholder="Chọn danh mục gốc..."
                   allowClear
                 />
              </Col>
              <Col span={10}>
                 <label className="block text-[11px] font-black text-[#a3aed1] mb-2 uppercase tracking-widest">Trạng Thái</label>
                 <Select 
                   className="w-full curriculum-select h-12" 
                   value={courseCatForm.status} 
                   onChange={v => setCourseCatForm({...courseCatForm, status: v})} 
                   options={[{value:'active', label:'Hoạt động'}, {value:'locked', label:'Khóa ẩn'}]}
                 />
              </Col>
           </Row>
        </div>
      </Modal>

      {/* COMPANY MODAL */}
      <Modal
        title={<span className="text-xl font-black text-[#1b2559]">{editingCompanyId ? 'Cập Nhật Công Ty' : 'Thêm Công Ty Mới'}</span>}
        open={isCompanyModalOpen}
        onCancel={() => setIsCompanyModalOpen(false)}
        onOk={handleSaveCompany}
        okText="Lưu lại"
        cancelText="Hủy"
      >
         <div className="py-4 space-y-5">
            <div>
              <label className="block text-sm font-bold text-[#2b3674] mb-2">Tên công ty *</label>
              <Input
                value={companyForm.name}
                onChange={(e) => setCompanyForm({...companyForm, name: e.target.value})}
                placeholder="Nhập tên doanh nghiệp..."
                size="large"
                className="rounded-xl font-medium"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#2b3674] mb-1">Mã Công Ty (Tùy chọn)</label>
              <p className="text-[11px] text-[#a3aed1] mb-2 font-medium">
                {editingCompanyId
                  ? 'Bỏ trống nếu muốn giữ mã hiện tại. User dùng mã này để đăng kí vào công ty.'
                  : 'Nếu bỏ trống, hệ thống sẽ tự tạo mã duy nhất. Chỉ dùng chữ thường và số.'}
              </p>
              <Input
                value={companyForm.subdomain}
                onChange={(e) => setCompanyForm({...companyForm, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '')})}
                placeholder="VD: congtyabc, nhamay01..."
                size="large"
                className="rounded-xl font-medium font-mono tracking-widest"
                prefix={<span className="text-[#a3aed1] font-bold text-xs">CODE:</span>}
                maxLength={20}
              />
            </div>
            {editingCompanyId && companyForm.subdomain && (
              <div className="p-4 bg-blue-50 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black text-[#0050b3] uppercase tracking-widest mb-1">Mã hiện tại</p>
                  <span className="text-[18px] font-black text-[#1b2559] tracking-[0.2em]">{companyForm.subdomain}</span>
                </div>
                <button
                  onClick={() => { navigator.clipboard.writeText(companyForm.subdomain); message.success('Đã sao chép!'); }}
                  className="flex items-center gap-2 bg-white text-[#0050b3] px-4 py-2 rounded-xl font-bold text-[12px] hover:shadow-md transition-all border border-blue-100"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                  Sao chép
                </button>
              </div>
            )}
         </div>
      </Modal>

      {/* CREATE USER MODAL */}
      <Modal
        title={
          <div className="flex items-center gap-3 py-3 px-1">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-[#0050b3]">
              <Users size={20}/>
            </div>
            <div>
              <div className="text-lg font-black text-[#1b2559]">Tạo Tài Khoản Mới</div>
              <div className="text-[12px] text-[#a3aed1] font-medium">Tạo tài khoản trực tiếp từ Dashboard</div>
            </div>
          </div>
        }
        open={isCreateUserModalOpen}
        onCancel={() => setIsCreateUserModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsCreateUserModalOpen(false)} className="rounded-xl px-8 h-11 font-bold border-2">Hủy</Button>,
          <Button key="save" type="primary" loading={savingUser} onClick={handleCreateUser} className="rounded-xl px-8 h-11 font-black bg-[#0050b3] shadow-lg shadow-blue-200">
            Tạo Tài Khoản
          </Button>
        ]}
        width={520}
        destroyOnHidden
      >
        <div className="py-2 space-y-4">
          {/* Username */}
          <div>
            <label className="block text-[12px] font-black text-[#a3aed1] mb-1.5 uppercase tracking-widest">Tên đăng nhập *</label>
            <Input
              size="large"
              value={createUserForm.username}
              onChange={e => setCreateUserForm({...createUserForm, username: e.target.value})}
              placeholder="vd: nguyen_van_a"
              className="rounded-xl font-medium"
            />
          </div>
          {/* Email */}
          <div>
            <label className="block text-[12px] font-black text-[#a3aed1] mb-1.5 uppercase tracking-widest">Email *</label>
            <Input
              size="large"
              type="email"
              value={createUserForm.email}
              onChange={e => setCreateUserForm({...createUserForm, email: e.target.value})}
              placeholder="email@congty.com"
              className="rounded-xl font-medium"
            />
          </div>
          {/* Password */}
          <div>
            <label className="block text-[12px] font-black text-[#a3aed1] mb-1.5 uppercase tracking-widest">Mật khẩu *</label>
            <Input.Password
              size="large"
              value={createUserForm.password}
              onChange={e => setCreateUserForm({...createUserForm, password: e.target.value})}
              placeholder="Ít nhất 6 ký tự"
              className="rounded-xl font-medium"
            />
          </div>
          {/* Role */}
          <div>
            <label className="block text-[12px] font-black text-[#a3aed1] mb-1.5 uppercase tracking-widest">Vai trò</label>
            <Select
              size="large"
              className="w-full font-bold"
              value={createUserForm.role}
              onChange={val => setCreateUserForm({...createUserForm, role: val, companyCode: ''})}
              options={[
                { value: 'ROLE_USER', label: '👤 Học viên (Cá nhân — B2C)' },
                { value: 'ROLE_COMPANY_USER', label: '🏢 Học viên Công ty (B2B)' },
                { value: 'ROLE_COMPANY_ADMIN', label: '⚙️ Quản trị viên Công ty' },
                { value: 'ROLE_ADMIN', label: '🛡️ Super Admin' },
              ]}
            />
          </div>
          {/* Company code — hiện nếu là B2B user hoặc company admin */}
          {(createUserForm.role === 'ROLE_COMPANY_USER' || createUserForm.role === 'ROLE_COMPANY_ADMIN') && (
            <div>
              <label className="block text-[12px] font-black text-[#a3aed1] mb-1.5 uppercase tracking-widest">Mã Công Ty</label>
              <Select
                size="large"
                className="w-full font-bold"
                value={createUserForm.companyCode || undefined}
                onChange={val => setCreateUserForm({...createUserForm, companyCode: val})}
                placeholder="Chọn công ty..."
                showSearch
                filterOption={(input, option) => option.label.toLowerCase().includes(input.toLowerCase())}
                options={companiesList.filter(c => c.subdomain).map(c => ({
                  value: c.subdomain,
                  label: `${c.name} (${c.subdomain})`
                }))}
              />
              {createUserForm.companyCode && (
                <p className="text-[11px] text-green-600 font-bold mt-1.5">
                  ✓ Tài khoản sẽ được gắn vào: <span className="bg-green-50 px-2 py-0.5 rounded-lg">{companiesList.find(c => c.subdomain === createUserForm.companyCode)?.name}</span>
                </p>
              )}
            </div>
          )}
          {/* Info box */}
          <div className="p-4 bg-[#f4f7fe] rounded-2xl">
            <p className="text-[12px] text-[#a3aed1] font-medium leading-relaxed">
              💡 Tài khoản được tạo sẽ có thể đăng nhập ngay. Bạn có thể thay đổi vai trò và công ty sau trong danh sách người dùng.
            </p>
          </div>
        </div>
      </Modal>

      {/* Loading AI Overlay */}
      {isGeneratingQuiz && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-md z-[9999] flex flex-col items-center justify-center p-8 animate-in fade-in duration-300">
           <div className="relative">
              <div className="w-24 h-24 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin"></div>
              <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-purple-600 animate-pulse" size={32}/>
           </div>
           <h3 className="text-2xl font-black text-[#1b2559] mt-8 mb-2">SmartBuddy AI đang soạn đề</h3>
           <p className="text-gray-500 font-bold max-w-md text-center">{uploadProgress || "Đang phân tích nội dung bài học..."}</p>
        </div>
      )}

      <style>{`
        .curriculum-tabs .ant-tabs-nav::before { border: none !important; }
        .curriculum-tabs .ant-tabs-ink-bar { background: #0050b3 !important; height: 3px !important; border-radius: 3px; }
        .curriculum-tabs .ant-tabs-tab { padding: 8px 0 !important; margin: 0 16px 0 0 !important; opacity: 0.5; transition: all 0.3s; }
        .curriculum-tabs .ant-tabs-tab-active { opacity: 1 !important; }
        .curriculum-tabs .ant-tabs-tab-active .ant-tabs-tab-btn { color: #1b2559 !important; font-weight: 900 !important; }
        
        .curriculum-select .ant-select-selector { border-radius: 12px !important; border: 2px solid #f0f0f0 !important; font-weight: 700 !important; color: #1b2559 !important; }
        .curriculum-select .ant-select-selector:hover { border-color: #0050b3 !important; }
        
        .curriculum-radio .ant-radio-inner { width: 22px !important; height: 22px !important; border-width: 2px !important; }
        .curriculum-check .ant-checkbox-inner { width: 22px !important; height: 22px !important; border-width: 2px !important; border-radius: 6px !important; }

        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}</style>
    </div>
  );
};

export default AdminDashboard;
