import React, { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { 
  Trash2, Edit, Plus, Users, BookOpen, BarChart3, Settings, 
  Bell, Search, LayoutDashboard, MessageSquare, Check,
  GraduationCap, Award, TrendingUp, X, UploadCloud, Video,
  CheckCircle2, Loader2, AlertCircle, ArrowLeft, FileText, Image, Sparkles,
  PlayCircle, MoreVertical, ChevronRight, Filter, Calendar, Clock, Paperclip, Smile, Info
} from 'lucide-react';
import { 
  Avatar, Badge, Divider, Row, Col, Typography, ConfigProvider, Tabs, Collapse, message, Radio, Checkbox, Select, Progress, Tooltip, Empty, Button, Layout, Modal, Form, Input, Tag, Breadcrumb, Dropdown, Menu, List, Pagination, Switch, Table
} from 'antd';

import chatService from '../api/chatService';
import axios from 'axios';
import { UserOutlined, SendOutlined, UndoOutlined, CheckOutlined } from '@ant-design/icons';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import * as XLSX from 'xlsx';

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

  // Sub-Tab under Overview Tab
  const [overviewSubTab, setOverviewSubTab] = useState('trends'); // 'trends' | 'courses' | 'quizzes' | 'skills' | 'companies'
  const [advancedStats, setAdvancedStats] = useState({ hourlyActivity: [] });
  const [coursesStats, setCoursesStats] = useState([]);
  const [quizStats, setQuizStats] = useState([]);
  const [categoryStats, setCategoryStats] = useState([]);
  const [jobStats, setJobStats] = useState([]);
  const [companyStats, setCompanyStats] = useState([]);
  const [loadingAdvanced, setLoadingAdvanced] = useState(false);
  const [searchUser, setSearchUser] = useState('');
  const [searchCourse, setSearchCourse] = useState('');
  const [coursePage, setCoursePage] = useState(1);

  // Enrollment Management States
  const [enrollments, setEnrollments] = useState([]);
  const [searchEnrollment, setSearchEnrollment] = useState('');
  const [searchChat, setSearchChat] = useState('');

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
    requireFaceVerification: false,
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

  useEffect(() => {
    if (activeTab === 'overview') {
      fetchAdvancedAnalytics();
      fetchStats();
      fetchChartData();
    }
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

  const handleExportCSV = () => {
    if (!enrollments || enrollments.length === 0) {
      message.warning('Không có dữ liệu để xuất!');
      return;
    }
    
    // Tạo mảng dữ liệu cho Excel (mỗi phần tử là 1 object tương ứng với 1 hàng)
    const excelData = enrollments.map(e => ({
      'Mã NV': e.user?.id || '',
      'Tên nhân viên': e.user?.username || '',
      'Email': e.user?.email || '',
      'Khóa học': e.course?.title || '',
      'Ngày đăng ký': e.enrolledAt ? new Date(e.enrolledAt).toLocaleDateString('vi-VN') : '',
      'Tiến độ (%)': e.progressPercent !== undefined ? e.progressPercent : 0,
      'Điểm Quiz': e.bestScore !== null && e.bestScore !== undefined ? e.bestScore : 'Chưa có'
    }));

    // Khởi tạo workbook và worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    
    // Căn chỉnh độ rộng cột (Auto-fit)
    const columnWidths = [
      { wch: 10 },  // Mã NV
      { wch: 25 },  // Tên nhân viên
      { wch: 30 },  // Email
      { wch: 40 },  // Khóa học
      { wch: 15 },  // Ngày đăng ký
      { wch: 15 },  // Tiến độ
      { wch: 15 },  // Điểm
    ];
    worksheet['!cols'] = columnWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, "Báo Cáo Tiến Độ");

    // Xuất file .xlsx
    XLSX.writeFile(workbook, `Bao_Cao_Tien_Do_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống báo cáo Excel thành công!');
  };

  const handleExportCoursesStats = () => {
    if (!coursesStats || coursesStats.length === 0) {
      message.warning('Không có dữ liệu thống kê khóa học để xuất!');
      return;
    }
    const excelData = coursesStats.map(c => ({
      'Tên Khóa Học': c.title || '',
      'Danh Mục': c.category || '',
      'Số Lượt Đăng Ký': c.enrolledCount !== undefined ? c.enrolledCount : 0,
      'Số Lượt Hoàn Thành': c.completedCount !== undefined ? c.completedCount : 0,
      'Tiến Độ Trung Bình (%)': c.averageProgress !== undefined ? c.averageProgress : 0,
      'Điểm Kiểm Tra Trung Bình': c.averageScore !== undefined ? c.averageScore : '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 35 }, // Tên Khóa Học
      { wch: 20 }, // Danh Mục
      { wch: 15 }, // Số Lượt Đăng Ký
      { wch: 15 }, // Số Lượt Hoàn Thành
      { wch: 20 }, // Tiến Độ Trung Bình
      { wch: 20 }  // Điểm Kiểm Tra Trung Bình
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hiệu Suất Khóa Học");
    XLSX.writeFile(workbook, `Bao_Cao_Hieu_Suat_Khoa_Hoc_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống báo cáo hiệu suất khóa học thành công!');
  };

  const handleExportQuizStats = () => {
    if (!quizStats || quizStats.length === 0) {
      message.warning('Không có dữ liệu thống kê bài kiểm tra để xuất!');
      return;
    }
    const excelData = quizStats.map(q => ({
      'Tên Bài Kiểm Tra': q.title || '',
      'Tổng Lượt Thi': q.totalAttempts !== undefined ? q.totalAttempts : 0,
      'Điểm Số Trung Bình': q.averageScore !== undefined ? q.averageScore : '-',
      'Tỷ Lệ Đạt (>=80%)': q.passRate !== undefined ? q.passRate : '-',
      'Dưới 60 điểm (Lượt)': q.scoreDistribution?.under60 || 0,
      'Từ 60 - 79 điểm (Lượt)': q.scoreDistribution?.from60to79 || 0,
      'Từ 80 - 100 điểm (Lượt)': q.scoreDistribution?.from80to100 || 0
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 35 }, // Tên Bài Kiểm Tra
      { wch: 15 }, // Tổng Lượt Thi
      { wch: 20 }, // Điểm Số Trung Bình
      { wch: 20 }, // Tỷ Lệ Đạt
      { wch: 20 }, // Dưới 60
      { wch: 20 }, // 60-79
      { wch: 20 }  // 80-100
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Phân Tích Bài Thi");
    XLSX.writeFile(workbook, `Bao_Cao_Phan_Tich_Bai_Thi_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống báo cáo phân tích bài thi thành công!');
  };

  const handleExportSkillsJobStats = () => {
    const workbook = XLSX.utils.book_new();

    // 1. Job Stats Sheet
    const jobData = (jobStats || []).map(j => ({
      'Vai Trò Công Việc': j.jobName || '',
      'Số Lượng Nhân Sự': j.userCount !== undefined ? j.userCount : 0,
      'Tiến Độ Trung Bình (%)': j.averageProgress !== undefined ? j.averageProgress : 0,
      'Điểm Thi Trung Bình': j.averageScore !== undefined ? j.averageScore : '-'
    }));
    const jobWorksheet = XLSX.utils.json_to_sheet(jobData);
    jobWorksheet['!cols'] = [
      { wch: 25 }, // Vai Trò
      { wch: 18 }, // Số lượng nhân sự
      { wch: 20 }, // Tiến độ trung bình
      { wch: 18 }  // Điểm thi trung bình
    ];
    XLSX.utils.book_append_sheet(workbook, jobWorksheet, "Hiệu Suất Theo Vai Trò");

    // 2. Category / Skill Stats Sheet
    const skillData = (categoryStats || []).map(c => ({
      'Danh Mục Kỹ Năng': c.name || '',
      'Số Lượt Đăng Ký Học': c.enrolledCount !== undefined ? c.enrolledCount : 0,
      'Tiến Độ Trung Bình (%)': c.averageProgress !== undefined ? c.averageProgress : 0,
      'Điểm Thi Trung Bình': c.averageScore !== undefined ? c.averageScore : '-'
    }));
    const skillWorksheet = XLSX.utils.json_to_sheet(skillData);
    skillWorksheet['!cols'] = [
      { wch: 25 }, // Kỹ năng
      { wch: 18 }, // Số lượng đăng ký
      { wch: 20 }, // Tiến độ trung bình
      { wch: 18 }  // Điểm thi trung bình
    ];
    XLSX.utils.book_append_sheet(workbook, skillWorksheet, "Tiến Độ Theo Kỹ Năng");

    XLSX.writeFile(workbook, `Bao_Cao_Vai_Tro_Va_Ky_Nang_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống báo cáo vai trò và kỹ năng thành công!');
  };

  const handleExportCompanyStats = () => {
    if (!companyStats || companyStats.length === 0) {
      message.warning('Không có dữ liệu so sánh doanh nghiệp để xuất!');
      return;
    }
    const excelData = companyStats.map(c => ({
      'Doanh Nghiệp': c.name || '',
      'Tổng Số Nhân Sự': c.totalUsers !== undefined ? c.totalUsers : 0,
      'Tổng Số Lượt Đăng Ký': c.totalEnrollments !== undefined ? c.totalEnrollments : 0,
      'Số Chứng Chỉ Được Cấp': c.totalCertificates !== undefined ? c.totalCertificates : 0,
      'Tỷ Lệ Hoàn Thành Khóa Học': c.completionRate || '0.0%'
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 30 }, // Doanh Nghiệp
      { wch: 18 }, // Tổng Số Nhân Sự
      { wch: 22 }, // Tổng Số Lượt Đăng Ký
      { wch: 22 }, // Số Chứng Chỉ Được Cấp
      { wch: 25 }  // Tỷ Lệ Hoàn Thành
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "So Sánh Doanh Nghiệp");
    XLSX.writeFile(workbook, `Bao_Cao_So_Sanh_Doanh_Nghiep_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống báo cáo so sánh doanh nghiệp thành công!');
  };

  const handleExportLeaderboard = () => {
    if (!companyUserScores || companyUserScores.length === 0) {
      message.warning('Không có dữ liệu bảng xếp hạng để xuất!');
      return;
    }
    const excelData = companyUserScores.map((item, index) => ({
      'Thứ Hạng': index + 1,
      'Tên Nhân Viên': item.username || '',
      'Email': item.email || '',
      'Tổng Điểm': item.totalScore !== undefined ? item.totalScore : 0,
      'Số Bài Đã Thi': item.quizCount !== undefined ? item.quizCount : 0
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 10 }, // Thứ Hạng
      { wch: 25 }, // Tên Nhân Viên
      { wch: 30 }, // Email
      { wch: 15 }, // Tổng Điểm
      { wch: 15 }  // Số Bài Đã Thi
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Bảng Xếp Hạng Điểm Số");
    XLSX.writeFile(workbook, `Bang_Xep_Hang_Diem_So_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống bảng xếp hạng thành công!');
  };

  const handleSendReminder = async (userId, email) => {
    try {
      await api.post(`/reminders/send?userId=${userId}`);
      message.success(`Đã gửi email nhắc nhở thành công tới ${email}!`);
    } catch (err) {
      console.error(err);
      message.error(`Không thể gửi email nhắc nhở: ${err.response?.data || err.message}`);
    }
  };

  const handleExportCourses = () => {
    if (!courses || courses.length === 0) {
      message.warning('Không có dữ liệu khóa học để xuất!');
      return;
    }
    const excelData = courses.map(c => ({
      'ID Khóa Học': c.id || '',
      'Tên Khóa Học': c.title || '',
      'Mô Tả': c.description || '',
      'Danh Mục': c.category || '',
      'Cấp Độ': c.level || 'Cơ bản',
      'Xác thực khuôn mặt': c.requireFaceVerification ? 'Bắt buộc' : 'Không bắt buộc'
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 15 }, // ID Khóa Học
      { wch: 35 }, // Tên Khóa Học
      { wch: 45 }, // Mô Tả
      { wch: 20 }, // Danh Mục
      { wch: 15 }, // Cấp Độ
      { wch: 25 }  // Xác thực khuôn mặt
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Danh Sách Lộ Trình Học");
    XLSX.writeFile(workbook, `Danh_Sach_Lo_Trinh_Hoc_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống danh sách lộ trình học thành công!');
  };

  const handleExportCategories = () => {
    if (!categories || categories.length === 0) {
      message.warning('Không có dữ liệu danh mục để xuất!');
      return;
    }
    const excelData = categories.map(cat => ({
      'ID Danh Mục': cat.id || '',
      'Tên Danh Mục': cat.name || '',
      'Mô Tả': cat.description || '',
      'Loại': cat.parent ? `Con của: ${cat.parent.name}` : 'Danh mục gốc'
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 15 }, // ID Danh Mục
      { wch: 30 }, // Tên Danh Mục
      { wch: 45 }, // Mô Tả
      { wch: 30 }  // Loại
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Danh Mục Đào Tạo");
    XLSX.writeFile(workbook, `Danh_Muc_Dao_Tao_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống danh mục đào tạo thành công!');
  };

  const handleExportUsers = () => {
    if (!usersList || usersList.length === 0) {
      message.warning('Không có dữ liệu người dùng để xuất!');
      return;
    }
    const excelData = usersList.map(u => ({
      'ID Người Dùng': u.id || '',
      'Tên Người Dùng': u.username || '',
      'Email': u.email || '',
      'Vai Trò': u.role === 'ROLE_ADMIN' ? 'Super Admin' : u.role === 'ROLE_COMPANY_ADMIN' ? 'Quản trị viên công ty' : 'Học viên',
      'Công Ty': u.company?.name || 'Cá nhân'
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 15 }, // ID Người Dùng
      { wch: 25 }, // Tên Người Dùng
      { wch: 30 }, // Email
      { wch: 25 }, // Vai Trò
      { wch: 30 }  // Công Ty
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Danh Sách Người Dùng");
    XLSX.writeFile(workbook, `Danh_Sach_Nguoi_Dung_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống danh sách người dùng thành công!');
  };

  const handleExportCompanies = () => {
    if (!companiesList || companiesList.length === 0) {
      message.warning('Không có dữ liệu doanh nghiệp để xuất!');
      return;
    }
    const excelData = companiesList.map(c => ({
      'ID Doanh Nghiệp': c.id || '',
      'Tên Doanh Nghiệp': c.name || '',
      'Mã Đăng Ký (Subdomain)': c.subdomain || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    worksheet['!cols'] = [
      { wch: 15 }, // ID Doanh Nghiệp
      { wch: 35 }, // Tên Doanh Nghiệp
      { wch: 25 }  // Mã Đăng Ký
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, "Danh Sách Doanh Nghiệp");
    XLSX.writeFile(workbook, `Danh_Sach_Doanh_Nghiep_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Đã tải xuống danh sách doanh nghiệp thành công!');
  };


  const removeAccents = (str) => {
    if (!str) return '';
    return str.toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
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

  const fetchAdvancedAnalytics = async () => {
    setLoadingAdvanced(true);
    try {
      const [advRes, courseRes, quizRes, catRes, jobRes] = await Promise.all([
        api.get('/dashboard/advanced-stats'),
        api.get('/dashboard/courses-stats'),
        api.get('/dashboard/quiz-stats'),
        api.get('/dashboard/category-stats'),
        api.get('/dashboard/job-stats')
      ]);
      setAdvancedStats(advRes.data || { hourlyActivity: [] });
      setCoursesStats(courseRes.data || []);
      setQuizStats(quizRes.data || []);
      setCategoryStats(catRes.data || []);
      setJobStats(jobRes.data || []);
      
      if (userRole === 'ROLE_ADMIN') {
        const compRes = await api.get('/dashboard/company-stats');
        setCompanyStats(compRes.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch advanced stats", err);
    } finally {
      setLoadingAdvanced(false);
    }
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

  const handleToggleFaceVerify = async (courseId, currentValue) => {
    const newValue = !currentValue;
    // Optimistic update ngay lập tức
    setCourses(prev => prev.map(c => c.id === courseId ? { ...c, requireFaceVerification: newValue } : c));
    try {
      // Dùng PATCH endpoint riêng — KHÔNG gửi lessons/quizzes để tránh xóa dữ liệu
      await api.patch(`/courses/${courseId}/face-verify-setting`, {
        requireFaceVerification: newValue,
      });
      message.success(newValue ? '🔒 Đã bật xác thực khuôn mặt khi thi!' : '🔓 Đã tắt xác thực khuôn mặt!');
    } catch (err) {
      // Rollback nếu lỗi
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, requireFaceVerification: currentValue } : c));
      message.error('Không thể cập nhật cài đặt!');
    }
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
      level: 'Cơ bản', requireFaceVerification: false, lessons: [], quizzes: [] 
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
        requireFaceVerification: !!full.requireFaceVerification,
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
            {/* 5 KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {[
                { label: 'Học viên active', val: stats.totalWorkers, icon: <Users size={22}/>, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Khóa học', val: stats.totalCourses, icon: <BookOpen size={22}/>, color: 'text-purple-600', bg: 'bg-purple-50' },
                { label: 'Tỉ lệ hoàn thành', val: stats.completionRate, icon: <TrendingUp size={22}/>, color: 'text-green-600', bg: 'bg-green-50' },
                { label: 'Chứng chỉ cấp', val: stats.totalCertificates, icon: <Award size={22}/>, color: 'text-orange-600', bg: 'bg-orange-50' },
                { label: 'Tổng giờ học', val: `${stats.totalStudyHours || 0} giờ`, icon: <Clock size={22}/>, color: 'text-teal-600', bg: 'bg-teal-50' }
              ].map((s, i) => (
                <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50 flex items-center gap-5 hover:shadow-md transition-all">
                  <div className={`${s.bg} ${s.color} p-4 rounded-2xl`}>{s.icon}</div>
                  <div>
                    <p className="text-[13px] font-bold text-[#a3aed1] mb-1">{s.label}</p>
                    <p className="text-2xl font-black text-[#1b2559]">{s.val}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Sub-Tabs Selector Bar */}
            <div className="flex justify-between items-center bg-white p-4 rounded-3xl border border-gray-50 shadow-sm">
              <div className="flex gap-2">
                <Radio.Group 
                  value={overviewSubTab} 
                  onChange={e => setOverviewSubTab(e.target.value)} 
                  buttonStyle="solid"
                >
                  <Radio.Button value="trends">Tổng quan & Xu hướng</Radio.Button>
                  <Radio.Button value="courses">Hiệu suất Khóa học</Radio.Button>
                  <Radio.Button value="quizzes">Phân tích Bài thi</Radio.Button>
                  <Radio.Button value="skills">Kỹ năng & Vai trò</Radio.Button>
                  {userRole === 'ROLE_ADMIN' && <Radio.Button value="companies">So sánh Doanh nghiệp</Radio.Button>}
                </Radio.Group>
              </div>
              <Button 
                type="text" 
                onClick={() => { fetchStats(); fetchAdvancedAnalytics(); }}
                className="flex items-center gap-1 font-bold text-blue-600 hover:text-blue-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-spin-hover"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
                Làm mới
              </Button>
            </div>

            {/* SUB-TAB CONTENTS */}
            {overviewSubTab === 'trends' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 7-Day interactive registration & certs chart */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50 h-[400px] flex flex-col">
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

                {/* Hourly Activity Bar Chart */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50 h-[400px] flex flex-col">
                   <h3 className="text-lg font-black text-[#1b2559] mb-6">Phân Phối Hoạt Động Theo Giờ</h3>
                   {advancedStats.hourlyActivity && advancedStats.hourlyActivity.length > 0 ? (
                     <div className="flex-1 w-full min-h-0">
                       <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={advancedStats.hourlyActivity}>
                           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                           <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fontSize: 11, fill: '#a3aed1'}} />
                           <YAxis axisLine={false} tickLine={false} tick={{fontSize: 11, fill: '#a3aed1'}} />
                           <RechartsTooltip 
                             contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
                           />
                           <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="circle"/>
                           <Bar dataKey="count" name="Số hoạt động học tập" fill="#722ed1" radius={[6, 6, 0, 0]} />
                         </BarChart>
                       </ResponsiveContainer>
                     </div>
                   ) : (
                     <div className="flex-1 flex items-center justify-center">
                       <Empty description="Đang tải dữ liệu biểu đồ khung giờ..." />
                     </div>
                   )}
                </div>
              </div>
            )}

            {overviewSubTab === 'courses' && (
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-50">
                <div className="mb-6 flex justify-between items-center">
                  <h3 className="text-lg font-black text-[#1b2559]">Hiệu Suất Từng Khóa Học</h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleExportCoursesStats}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-green-50 text-green-700 font-bold rounded-xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
                    >
                      <UploadCloud size={14}/>
                      Xuất báo cáo
                    </button>
                    <span className="text-xs font-bold text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full">Tổng số: {coursesStats.length} khóa học</span>
                  </div>
                </div>
                <Table 
                  dataSource={coursesStats} 
                  rowKey="courseId"
                  pagination={{ pageSize: 6 }}
                  loading={loadingAdvanced}
                  columns={[
                    { title: 'Khóa học', dataIndex: 'title', key: 'title', render: text => <span className="font-bold text-[#1b2559] text-[13px]">{text}</span> },
                    { title: 'Danh mục', dataIndex: 'category', key: 'category', render: cat => <Tag color="blue" className="rounded-full border-none font-bold px-2.5 py-0.5 text-[11px] bg-blue-50 text-blue-600">{cat}</Tag> },
                    { title: 'Đã đăng ký', dataIndex: 'enrolledCount', key: 'enrolledCount', align: 'center', render: val => <span className="font-bold text-[#1b2559]">{val}</span> },
                    { title: 'Đã hoàn thành', dataIndex: 'completedCount', key: 'completedCount', align: 'center', render: val => <span className="text-green-600 font-bold">{val}</span> },
                    { title: 'Tiến độ trung bình', dataIndex: 'averageProgress', key: 'averageProgress', align: 'center', render: val => <span className="text-blue-600 font-bold">{val}</span> },
                    { title: 'Điểm kiểm tra TB', dataIndex: 'averageScore', key: 'averageScore', align: 'center', render: val => <span className={`font-black ${val === '-' ? 'text-gray-400' : 'text-orange-500'}`}>{val}</span> }
                  ]}
                />
              </div>
            )}

            {overviewSubTab === 'quizzes' && (
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-50">
                <div className="mb-6 flex justify-between items-center">
                  <h3 className="text-lg font-black text-[#1b2559]">Phân Tích Kết Quả Bài Thi</h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleExportQuizStats}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-green-50 text-green-700 font-bold rounded-xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
                    >
                      <UploadCloud size={14}/>
                      Xuất báo cáo
                    </button>
                    <span className="text-xs font-bold text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full">Tổng số: {quizStats.length} bài thi</span>
                  </div>
                </div>
                <Table 
                  dataSource={quizStats} 
                  rowKey="quizId"
                  pagination={{ pageSize: 6 }}
                  loading={loadingAdvanced}
                  columns={[
                    { title: 'Bài kiểm tra', dataIndex: 'title', key: 'title', render: text => <span className="font-bold text-[#1b2559] text-[13px]">{text}</span> },
                    { title: 'Lượt thi', dataIndex: 'totalAttempts', key: 'totalAttempts', align: 'center', render: val => <span className="font-bold text-[#1b2559]">{val}</span> },
                    { title: 'Điểm trung bình', dataIndex: 'averageScore', key: 'averageScore', align: 'center', render: val => <span className="text-blue-600 font-black">{val}</span> },
                    { title: 'Tỷ lệ đạt (>= 80)', dataIndex: 'passRate', key: 'passRate', align: 'center', render: val => <span className="text-green-600 font-black">{val}</span> },
                    { 
                      title: 'Phân phối điểm số', 
                      dataIndex: 'scoreDistribution', 
                      key: 'scoreDistribution',
                      width: 250,
                      render: (dist, record) => {
                        if (record.totalAttempts === 0) return <span className="text-gray-400 font-bold">-</span>;
                        const u60 = dist?.under60 || 0;
                        const f60 = dist?.from60to79 || 0;
                        const f80 = dist?.from80to100 || 0;
                        const total = record.totalAttempts;
                        return (
                          <div className="flex items-center gap-1 w-full mt-1.5">
                            <Tooltip title={`Dưới 60 điểm: ${u60} lượt (${Math.round(u60/total*100)}%)`}>
                              <div style={{ width: `${u60/total*100}%` }} className="bg-red-400 h-3 rounded-l-md min-w-[5px]" />
                            </Tooltip>
                            <Tooltip title={`Từ 60 - 79 điểm: ${f60} lượt (${Math.round(f60/total*100)}%)`}>
                              <div style={{ width: `${f60/total*100}%` }} className="bg-yellow-400 h-3 min-w-[5px]" />
                            </Tooltip>
                            <Tooltip title={`Từ 80 - 100 điểm: ${f80} lượt (${Math.round(f80/total*100)}%)`}>
                              <div style={{ width: `${f80/total*100}%` }} className="bg-green-400 h-3 rounded-r-md min-w-[5px]" />
                            </Tooltip>
                          </div>
                        );
                      }
                    }
                  ]}
                />
              </div>
            )}

            {overviewSubTab === 'skills' && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <button
                    onClick={handleExportSkillsJobStats}
                    className="flex items-center gap-1.5 px-4 py-2 bg-green-50 text-green-700 font-bold rounded-xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
                  >
                    <UploadCloud size={14}/>
                    Xuất báo cáo Vai trò & Kỹ năng
                  </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Job / Role metrics */}
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50 flex flex-col">
                    <h3 className="text-lg font-black text-[#1b2559] mb-4">Hiệu Suất Theo Vai Trò Công Việc</h3>
                    <Table 
                      dataSource={jobStats} 
                      rowKey="jobName"
                      pagination={{ pageSize: 4 }}
                      size="small"
                      loading={loadingAdvanced}
                      columns={[
                        { title: 'Vai trò công việc', dataIndex: 'jobName', key: 'jobName', render: text => <span className="font-bold text-[#1b2559]">{text}</span> },
                        { title: 'Số học viên', dataIndex: 'userCount', key: 'userCount', align: 'center' },
                        { title: 'Tiến độ TB', dataIndex: 'averageProgress', key: 'averageProgress', align: 'center', render: val => <span className="text-blue-600 font-bold">{val}</span> },
                        { title: 'Điểm thi TB', dataIndex: 'averageScore', key: 'averageScore', align: 'center', render: val => <span className="text-orange-500 font-bold">{val}</span> }
                      ]}
                    />
                  </div>

                  {/* Skills metrics */}
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50 flex flex-col">
                    <h3 className="text-lg font-black text-[#1b2559] mb-4">Tiến Độ Theo Danh Mục Kỹ Năng</h3>
                    <Table 
                      dataSource={categoryStats} 
                      rowKey="categoryId"
                      pagination={{ pageSize: 4 }}
                      size="small"
                      loading={loadingAdvanced}
                      columns={[
                        { title: 'Danh mục Kỹ năng', dataIndex: 'name', key: 'name', render: text => <span className="font-bold text-[#1b2559]">{text}</span> },
                        { title: 'Số lượt học', dataIndex: 'enrolledCount', key: 'enrolledCount', align: 'center' },
                        { title: 'Tiến độ TB', dataIndex: 'averageProgress', key: 'averageProgress', align: 'center', render: val => <span className="text-blue-600 font-bold">{val}</span> },
                        { title: 'Điểm thi TB', dataIndex: 'averageScore', key: 'averageScore', align: 'center', render: val => <span className="text-orange-500 font-bold">{val}</span> }
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}

            {overviewSubTab === 'companies' && userRole === 'ROLE_ADMIN' && (
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-50">
                <div className="mb-6 flex justify-between items-center">
                  <h3 className="text-lg font-black text-[#1b2559]">So Sánh Đào Tạo Giữa Các Doanh Nghiệp (B2B)</h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleExportCompanyStats}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-green-50 text-green-700 font-bold rounded-xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
                    >
                      <UploadCloud size={14}/>
                      Xuất báo cáo
                    </button>
                    <span className="text-xs font-bold text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full">Tổng số: {companyStats.length} công ty</span>
                  </div>
                </div>
                <Table 
                  dataSource={companyStats} 
                  rowKey="companyId"
                  pagination={{ pageSize: 5 }}
                  loading={loadingAdvanced}
                  columns={[
                    { title: 'Doanh nghiệp', dataIndex: 'name', key: 'name', render: text => <span className="font-black text-[#1b2559]">{text}</span> },
                    { title: 'Tổng nhân sự', dataIndex: 'totalUsers', key: 'totalUsers', align: 'center', render: val => <span className="font-bold text-gray-700">{val}</span> },
                    { title: 'Số lượt học', dataIndex: 'totalEnrollments', key: 'totalEnrollments', align: 'center', render: val => <span className="font-bold text-[#1890ff]">{val}</span> },
                    { title: 'Chứng chỉ cấp', dataIndex: 'totalCertificates', key: 'totalCertificates', align: 'center', render: val => <span className="font-bold text-orange-500">{val}</span> },
                    { title: 'Tỷ lệ hoàn thành', dataIndex: 'completionRate', key: 'completionRate', align: 'center', render: val => <span className="font-black text-green-600">{val}</span> }
                  ]}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'manage_users' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
              <div>
                <h3 className="text-xl font-black text-[#1b2559]">Quản Lý Người Dùng</h3>
                <p className="text-[13px] text-gray-500 mt-1">Cấp quyền Quản trị công ty (B2B) hoặc Super Admin</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExportUsers}
                  className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 font-bold rounded-2xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
                >
                  <UploadCloud size={16}/>
                  Xuất Excel
                </button>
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
                   dataSource={usersList.filter(u => removeAccents(u.username).includes(removeAccents(searchUser)) || removeAccents(u.email).includes(removeAccents(searchUser)))}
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
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExportCompanies}
                  className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 font-bold rounded-2xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
                >
                  <UploadCloud size={16}/>
                  Xuất Excel
                </button>
                <Button type="primary" size="large" onClick={() => { setEditingCompanyId(null); setCompanyForm({name: '', subdomain: ''}); setIsCompanyModalOpen(true); }} className="bg-[#0050b3] font-bold rounded-xl flex items-center gap-2 h-12 px-6">
                   <Plus size={18} /> Thêm Công Ty
                </Button>
              </div>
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
              <button
                onClick={handleExportLeaderboard}
                className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 font-bold rounded-2xl hover:bg-green-100 transition-all text-xs active:scale-95 shadow-sm"
              >
                <UploadCloud size={16}/>
                Xuất Bảng Xếp Hạng Excel
              </button>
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
          const filteredCourses = courses.filter(c => removeAccents(c.title).includes(removeAccents(searchCourse)));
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
                   <button 
                     onClick={handleExportCourses}
                     className="px-5 py-3 bg-green-50 text-green-700 font-bold rounded-2xl flex items-center gap-2 hover:bg-green-100 transition-all active:scale-95 shadow-sm"
                   >
                     <UploadCloud size={18}/> Xuất Excel
                   </button>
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
                        
                        <div className="mt-3 pt-3 border-t border-dashed border-orange-100 flex items-center justify-between">
                           <div className="flex items-center gap-2">
                             <span className="text-[12px] font-bold text-[#595959]">&#128274; Xác thực khuôn mặt khi thi</span>
                             {course.requireFaceVerification && (
                               <span className="text-[10px] bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-bold border border-orange-200">BẬT</span>
                             )}
                           </div>
                           <Tooltip title={course.requireFaceVerification ? 'Tắt xác thực khuôn mặt' : 'Bật yêu cầu xác thực khuôn mặt khi thi'}>
                             <Switch
                               checked={!!course.requireFaceVerification}
                               onChange={() => handleToggleFaceVerify(course.id, course.requireFaceVerification)}
                               size="small"
                               style={{ backgroundColor: course.requireFaceVerification ? '#fa8c16' : undefined }}
                             />
                           </Tooltip>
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
                   <div className="flex items-center gap-3">
                      <button 
                        onClick={handleExportCategories}
                        className="px-4 py-3 bg-green-50 text-green-700 font-bold rounded-2xl flex items-center gap-2 hover:bg-green-100 transition-all active:scale-95 shadow-sm text-xs"
                      >
                        <UploadCloud size={16}/> Xuất Excel
                      </button>
                      <button 
                        onClick={openNewCourseCatModal}
                        className="bg-[#0050b3] text-white px-6 py-3 rounded-2xl font-black flex items-center gap-2 hover:bg-[#003a8c] shadow-lg shadow-blue-100 text-xs"
                      >
                        <Plus size={20} strokeWidth={3}/> THÊM DANH MỤC LỘ TRÌNH
                      </button>
                   </div>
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
            const q = removeAccents(searchEnrollment);
            return !q ||
              removeAccents(e.user?.username).includes(q) ||
              removeAccents(e.user?.email).includes(q) ||
              removeAccents(e.course?.title).includes(q);
          });
          
          // Tính toán Top Khóa Học & Người lười học
          const courseStats = {};
          enrollments.forEach(e => {
            const title = e.course?.title || 'Không rõ';
            if (!courseStats[title]) courseStats[title] = { title, total: 0, completed: 0 };
            courseStats[title].total++;
            if (e.progressPercent >= 100) courseStats[title].completed++;
          });
          const topCourses = Object.values(courseStats).sort((a,b) => b.total - a.total).slice(0, 5);
          
          const inactiveUsers = enrollments.filter(e => {
            if (e.progressPercent >= 100) return false;
            const days = e.enrolledAt ? (new Date() - new Date(e.enrolledAt)) / (86400000) : 0;
            return days > 7 && e.progressPercent === 0;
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
                      className="w-64 bg-[#f4f7fe] border-none py-2.5 pl-10 pr-4 rounded-2xl text-[13px] font-medium focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <button
                    onClick={handleExportCSV}
                    className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 font-bold rounded-2xl hover:bg-green-100 transition-colors"
                  >
                    <UploadCloud size={18}/>
                    Xuất Excel
                  </button>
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

              {/* Advance Dashboards */}
              <div className="grid grid-cols-2 gap-6">
                 {/* Top Khóa Học */}
                 <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
                    <div className="flex items-center gap-2 mb-4">
                       <TrendingUp className="text-blue-600" size={20}/>
                       <h4 className="font-black text-[#1b2559]">Khóa Học Phổ Biến Nhất</h4>
                    </div>
                    <div className="space-y-3">
                       {topCourses.length > 0 ? topCourses.map((tc, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-[#f8f9ff] p-3 rounded-xl">
                             <div className="flex items-center gap-3 overflow-hidden">
                                <span className="font-black text-gray-400 w-4">{idx + 1}</span>
                                <span className="font-bold text-[13px] text-[#1b2559] truncate">{tc.title}</span>
                             </div>
                             <div className="flex items-center gap-4 text-[12px] font-bold flex-shrink-0">
                                <span className="text-blue-600 bg-blue-100 px-2 py-1 rounded-md">{tc.total} học viên</span>
                                <span className="text-green-600 bg-green-100 px-2 py-1 rounded-md">{tc.completed} hoàn thành</span>
                             </div>
                          </div>
                       )) : <Empty description="Chưa có dữ liệu khóa học" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
                    </div>
                 </div>

                 {/* Cảnh Báo Lười Học */}
                 <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-red-50">
                    <div className="flex justify-between items-center mb-4">
                       <div className="flex items-center gap-2">
                          <AlertCircle className="text-red-500" size={20}/>
                          <h4 className="font-black text-[#1b2559]">Cảnh Báo Lười Học (&gt; 7 ngày tiến độ 0%)</h4>
                       </div>
                       <Badge count={inactiveUsers.length} showZero color="#ff4d4f" />
                    </div>
                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-2">
                       {inactiveUsers.length > 0 ? inactiveUsers.map((user, idx) => (
                          <div key={idx} className="flex justify-between items-center border border-gray-100 p-3 rounded-xl hover:border-red-200 transition-colors">
                             <div className="min-w-0 flex-1">
                                <div className="font-bold text-[13px] text-[#1b2559] truncate">{user.user?.username}</div>
                                <div className="text-[11px] text-gray-500 truncate">{user.course?.title}</div>
                             </div>
                             <div className="text-right flex-shrink-0 ml-4">
                                <button
                                   onClick={() => handleSendReminder(user.user?.id, user.user?.email)}
                                   className="text-[11px] font-bold text-red-500 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors"
                                >
                                   Nhắc nhở ngay
                                </button>
                             </div>
                          </div>
                       )) : <Empty description="Không có học viên nào lười học 🥳" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
                    </div>
                 </div>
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

        {activeTab === 'chat' && (() => {
          // Filter conversations locally based on searchChat
          const filteredConversations = conversations.filter(u => 
            !searchChat ||
            (u.username && u.username.toLowerCase().includes(searchChat.toLowerCase())) ||
            (u.email && u.email.toLowerCase().includes(searchChat.toLowerCase()))
          );

          return (
            <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden flex h-[calc(100vh-220px)] animate-in fade-in duration-500">
              {/* Conversations List (Sidebar) */}
              <div className="w-[360px] bg-[#f8fafc] border-r border-gray-100 flex flex-col animate-in slide-in-from-left duration-300">
                {/* Header with Title & Search */}
                <div className="p-6 pb-4 border-b border-gray-100/50 bg-[#f8fafc]">
                  <h3 className="text-lg font-black text-[#1b2559]">Hội thoại hỗ trợ</h3>
                  <p className="text-[12px] text-[#a3aed1] font-semibold mb-4">Danh sách tin nhắn từ học viên</p>
                  
                  {/* Search bar input */}
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                    <input
                      type="text"
                      placeholder="Tìm học viên theo tên/email..."
                      value={searchChat}
                      onChange={e => setSearchChat(e.target.value)}
                      className="w-full bg-white border border-gray-200 py-2 pl-9 pr-8 rounded-xl text-[12px] font-semibold focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all shadow-sm text-slate-700 placeholder-slate-400"
                    />
                    {searchChat && (
                      <button 
                        onClick={() => setSearchChat('')} 
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 font-bold text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Scrollable Conversation List */}
                <div className="flex-1 overflow-y-auto py-3 space-y-1 bg-[#f8fafc]">
                  {filteredConversations.length === 0 ? (
                    <div className="p-10 text-center flex flex-col items-center justify-center">
                      <MessageSquare className="text-gray-300 mb-2" size={32} />
                      <p className="text-[#a3aed1] text-[12px] font-semibold">Không tìm thấy hội thoại nào</p>
                    </div>
                  ) : (
                    filteredConversations.map((u) => {
                      const isActive = selectedUser?.id === u.id;
                      return (
                        <div 
                          key={u.id}
                          onClick={() => handleSelectUser(u)}
                          className={`mx-3 p-3.5 rounded-2xl cursor-pointer transition-all duration-200 border flex items-center gap-3.5 select-none relative ${
                            isActive 
                              ? 'bg-white text-[#0050b3] border-slate-200/80 shadow-md shadow-slate-100/50' 
                              : 'bg-transparent text-[#1b2559] border-transparent hover:bg-slate-200/40'
                          }`}
                        >
                          {/* Active Indigo bar indicator on selection */}
                          {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 rounded-r-md" />}

                          <Avatar size={42} src={u.avatar} icon={<UserOutlined />} className="shadow-sm border border-white flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-0.5">
                              <h4 className={`text-[13px] truncate ${isActive ? 'font-black text-[#0050b3]' : 'font-bold text-[#1b2559]'}`}>{u.username}</h4>
                              <Badge status="processing" color="blue" />
                            </div>
                            <p className="text-[11px] text-slate-400 truncate font-semibold mb-1">{u.email}</p>
                            {u.job && (
                              <span className="text-[10px] bg-slate-200/60 text-slate-500 font-bold px-2 py-0.5 rounded-md border border-slate-300/20">
                                💼 {u.job}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Chat Window (Main Area) */}
              <div className="flex-1 flex flex-col bg-white">
                {selectedUser ? (
                  <>
                    {/* Header */}
                    <div className="px-8 py-5 bg-white border-b border-gray-100 flex items-center justify-between shadow-sm shadow-gray-50/50">
                      <div className="flex items-center gap-4">
                        <Avatar size={44} src={selectedUser.avatar} icon={<UserOutlined />} className="border-2 border-white ring-2 ring-blue-50 shadow-sm" />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-black text-[#1b2559] text-base">{selectedUser.username}</h4>
                            {selectedUser.job && (
                              <span className="text-[10px] bg-blue-50 text-blue-600 font-bold px-2.5 py-0.5 rounded-full">
                                {selectedUser.job}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[11px] text-green-600 font-bold uppercase tracking-wider">Đang trực tuyến</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-400">
                        <Tooltip title={selectedUser.email}>
                          <button className="p-2 hover:bg-gray-50 rounded-xl transition-colors"><Info size={18} /></button>
                        </Tooltip>
                      </div>
                    </div>
                    
                    {/* Messages panel */}
                    <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/20">
                      {chatMessages.map((msg, idx) => {
                        const isMe = msg.isMine || msg.sender?.id !== selectedUser.id;
                        const isLast = idx === chatMessages.length - 1;
                        const isRecalled = msg.recalled || msg.isRecalled;

                        if (isRecalled) {
                          return (
                            <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in`}>
                              <div className="max-w-[70%] py-2.5 px-4 rounded-xl border border-dashed border-gray-200 text-gray-400 italic text-[12px] bg-gray-50/50 flex items-center gap-2">
                                 <span>🚫 Tin nhắn đã được thu hồi</span>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group animate-in slide-in-from-bottom-2 duration-200`}>
                            <div className="relative flex items-center gap-2 max-w-[75%]">
                              {/* Recall button visible only on hover of admin's own message */}
                              {isMe && (
                                  <button 
                                    onClick={() => handleRecallAdminMessage(msg.id)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity p-2 text-red-500 hover:bg-red-50 rounded-lg shadow-sm bg-white border border-red-50"
                                    title="Thu hồi tin nhắn"
                                  >
                                    <UndoOutlined style={{ fontSize: '12px' }} />
                                  </button>
                              )}
                              
                              <div className={`p-4 rounded-[20px] shadow-sm leading-relaxed ${
                                isMe 
                                  ? 'bg-[#0050b3] text-white rounded-tr-none shadow-blue-100/30' 
                                  : 'bg-[#f1f5f9] text-[#1e293b] rounded-tl-none border border-slate-100 shadow-slate-100/30'
                              }`}>
                                <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap font-medium">{msg.content}</p>
                                <span className={`text-[10px] mt-1.5 block opacity-60 ${isMe ? 'text-right' : 'text-left'}`}>
                                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                            
                            {/* Send / Read receipts */}
                            {isMe && isLast && (
                              <div className="flex items-center gap-1 mt-1 mr-1.5">
                                 <span className={`text-[10px] font-bold ${(msg.read || msg.isRead) ? 'text-blue-500' : 'text-gray-400'}`}>
                                    {(msg.read || msg.isRead) ? 'Đã xem' : 'Đã gửi'}
                                 </span>
                                 {(msg.read || msg.isRead) ? (
                                   <div className="flex text-blue-500 text-[9px]"><CheckOutlined /><CheckOutlined className="-ml-1" /></div>
                                 ) : (
                                   <CheckOutlined className="text-gray-400 text-[9px]"/>
                                 )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Footer / Input area */}
                    <div className="p-6 bg-white border-t border-gray-100 shadow-lg shadow-slate-100/50">
                      <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-2 pl-4">
                        <button className="text-gray-400 hover:text-gray-600 transition-colors p-1" title="Đính kèm tài liệu"><Paperclip size={18} /></button>
                        <button className="text-gray-400 hover:text-gray-600 transition-colors p-1" title="Chọn emoji"><Smile size={18} /></button>
                        
                        <input 
                          type="text"
                          placeholder="Nhập câu trả lời hỗ trợ học viên..." 
                          value={adminMessage}
                          onChange={(e) => setAdminMessage(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleSendAdminMessage(); }}
                          className="flex-1 bg-transparent border-none py-2 px-1 text-[13px] font-medium outline-none text-slate-800 placeholder-slate-400"
                        />
                        
                        <Button 
                          type="primary" 
                          icon={<SendOutlined />} 
                          onClick={handleSendAdminMessage}
                          className="h-10 w-10 rounded-xl bg-[#0050b3] flex items-center justify-center shadow-md shadow-blue-200 hover:scale-105 active:scale-95 transition-all flex-shrink-0"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-20 bg-slate-50/10 text-center select-none animate-in fade-in duration-300">
                    <div className="w-24 h-24 bg-gradient-to-tr from-blue-50 to-indigo-50 text-[#0050b3] rounded-full flex items-center justify-center mb-6 shadow-md shadow-slate-100 animate-bounce">
                      <MessageSquare size={36} />
                    </div>
                    <h3 className="text-2xl font-black text-[#1b2559]">Hỗ trợ Học viên</h3>
                    <p className="text-[#a3aed1] font-medium max-w-sm mt-2 leading-relaxed text-[13.5px]">
                      Chọn một cuộc hội thoại từ danh sách bên trái để bắt đầu hỗ trợ và trao đổi trực tuyến với học viên.
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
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
