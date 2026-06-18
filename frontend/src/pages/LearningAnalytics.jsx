import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Breadcrumb, Spin, Empty, Progress } from 'antd';
import { motion } from 'framer-motion';
import { 
  ArrowLeftOutlined,
  ClockCircleOutlined,
  TrophyOutlined,
  BookOutlined,
  FireOutlined
} from '@ant-design/icons';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  AreaChart, Area,
  RadarChart, PolarGrid, PolarAngleAxis, Radar
} from 'recharts';

const LearningAnalytics = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [enrollments, setEnrollments] = useState([]);
    const [quizHistory, setQuizHistory] = useState([]);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const [enrollRes, quizRes] = await Promise.all([
                api.get('/progress/my-enrollments'),
                api.get('/progress/quiz-history')
            ]);
            setEnrollments(enrollRes.data);
            setQuizHistory(quizRes.data);
        } catch (err) {
            console.error('Failed to fetch analytics', err);
        } finally {
            setLoading(false);
        }
    };

    // --- Metrics Calculations ---
    const totalCourses = enrollments.length;
    const avgProgress = totalCourses > 0 
        ? Math.round(enrollments.reduce((sum, en) => sum + (en.progressPercent || 0), 0) / totalCourses) 
        : 0;
    
    const totalVideoMins = enrollments.reduce((sum, en) => sum + ((en.completedLessons || 0) * 15), 0);
    const totalQuizMins = quizHistory.reduce((sum, q) => sum + ((q.timeTaken || 0) / 60), 0);
    const totalStudyTimeMins = Math.round(totalVideoMins + totalQuizMins);
    const totalStudyHours = (totalStudyTimeMins / 60).toFixed(1);

    const completedCoursesCount = enrollments.filter(en => (en.progressPercent || 0) === 100).length;

    // --- Time Series Data for Line Chart ---
    const activityOverTime = useMemo(() => {
        const last7Days = [...Array(7)].map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (6 - i));
            return d.toISOString().split('T')[0];
        });

        const dailyTime = {};
        last7Days.forEach(day => dailyTime[day] = 0);

        quizHistory.forEach(q => {
            if (q.submittedAt) {
                const dateKey = new Date(q.submittedAt).toISOString().split('T')[0];
                if (dailyTime[dateKey] !== undefined) {
                    dailyTime[dateKey] += (q.timeTaken || 0) / 60;
                }
            }
        });

        return last7Days.map(day => ({
            day: new Date(day).toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric' }),
            mins: Math.round(dailyTime[day])
        }));
    }, [quizHistory]);

    // --- Category Distribution for Radar Chart ---
    const categoryStats = useMemo(() => {
        const stats = {};
        enrollments.forEach(en => {
            const cat = en.category || 'Khác';
            stats[cat] = (stats[cat] || 0) + 1;
        });
        return Object.keys(stats).map(key => ({
            category: key,
            count: stats[key]
        }));
    }, [enrollments]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
                <Spin size="large" tip="Đang chuẩn bị bảng phân tích..." />
            </div>
        );
    }

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] pb-16 font-sans text-slate-800">
            {/* Header / Nav */}
            <div className="bg-white/70 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                    <Breadcrumb 
                        items={[
                            { title: <a onClick={() => navigate('/profile')} className="flex items-center gap-1.5 text-slate-500 hover:text-blue-600 font-medium transition-colors"><ArrowLeftOutlined /> Quay lại Hồ sơ</a> },
                            { title: <span className="font-semibold text-slate-800">Phân tích học tập</span> }
                        ]} 
                    />
                </div>
            </div>

            <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="max-w-6xl mx-auto px-4 sm:px-6 mt-10"
            >
                {/* Page Title */}
                <motion.div variants={itemVariants} className="mb-10 flex flex-col items-center text-center sm:items-start sm:text-left">
                    <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
                        Bảng Phân Tích <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Hiệu Suất</span>
                    </h1>
                    <p className="text-slate-500 font-medium text-sm md:text-base">Theo dõi tiến độ, phân bổ thời gian và đánh giá năng lực toàn diện của bạn.</p>
                </motion.div>

                {/* KPI Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {/* Time Card */}
                    <motion.div variants={itemVariants} className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow duration-300 relative overflow-hidden group">
                        <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-50 rounded-full blur-2xl group-hover:bg-blue-100 transition-colors" />
                        <div className="flex items-center gap-4 mb-4 relative">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30 text-white">
                                <ClockCircleOutlined className="text-xl" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Thời gian học</p>
                                <h3 className="text-3xl font-black text-slate-800 tracking-tighter">{totalStudyHours}<span className="text-base font-bold text-slate-400 ml-1">h</span></h3>
                            </div>
                        </div>
                        <p className="text-xs font-semibold text-slate-500 relative">Bạn đã cống hiến <strong className="text-blue-600">{totalStudyTimeMins} phút</strong></p>
                    </motion.div>

                    {/* Progress Card */}
                    <motion.div variants={itemVariants} className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow duration-300 relative overflow-hidden group">
                        <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-50 rounded-full blur-2xl group-hover:bg-emerald-100 transition-colors" />
                        <div className="flex items-center gap-4 mb-4 relative">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white">
                                <TrophyOutlined className="text-xl" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Tiến độ TB</p>
                                <h3 className="text-3xl font-black text-slate-800 tracking-tighter">{avgProgress}<span className="text-base font-bold text-slate-400 ml-1">%</span></h3>
                            </div>
                        </div>
                        <Progress percent={avgProgress} strokeColor={{ '0%': '#34d399', '100%': '#059669' }} trailColor="#f1f5f9" showInfo={false} size="small" className="m-0 relative" />
                    </motion.div>

                    {/* Courses Card */}
                    <motion.div variants={itemVariants} className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow duration-300 relative overflow-hidden group">
                        <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-50 rounded-full blur-2xl group-hover:bg-indigo-100 transition-colors" />
                        <div className="flex items-center gap-4 mb-4 relative">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-white">
                                <BookOutlined className="text-xl" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Khóa học</p>
                                <h3 className="text-3xl font-black text-slate-800 tracking-tighter">{totalCourses}</h3>
                            </div>
                        </div>
                        <p className="text-xs font-semibold text-slate-500 relative">Hoàn thành <strong className="text-indigo-600">{completedCoursesCount}</strong> khóa xuất sắc</p>
                    </motion.div>

                    {/* Quizzes Card */}
                    <motion.div variants={itemVariants} className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow duration-300 relative overflow-hidden group">
                        <div className="absolute -right-6 -top-6 w-24 h-24 bg-orange-50 rounded-full blur-2xl group-hover:bg-orange-100 transition-colors" />
                        <div className="flex items-center gap-4 mb-4 relative">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/30 text-white">
                                <FireOutlined className="text-xl" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Bài thi đã nộp</p>
                                <h3 className="text-3xl font-black text-slate-800 tracking-tighter">{quizHistory.length}</h3>
                            </div>
                        </div>
                        <p className="text-xs font-semibold text-slate-500 relative">
                            Điểm số TB: <strong className="text-orange-600">{quizHistory.length > 0 ? Math.round(quizHistory.reduce((s, q) => s + (q.score||0), 0) / quizHistory.length) : 0}</strong>
                        </p>
                    </motion.div>
                </div>

                {/* Main Charts Area */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    {/* Activity Area Chart */}
                    <motion.div variants={itemVariants} className="lg:col-span-2 bg-white rounded-[28px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
                        <div className="mb-6">
                            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Tần suất hoạt động</h3>
                            <p className="text-xs font-semibold text-slate-400">Thời gian học tập trong 7 ngày gần nhất</p>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={activityOverTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorMins" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }} tickFormatter={(val) => `${val}p`} />
                                    <RechartsTooltip 
                                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', color: '#fff' }}
                                        itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                                        labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                                        formatter={(val) => [`${val} phút`, 'Thời gian']}
                                    />
                                    <Area type="monotone" dataKey="mins" stroke="#3b82f6" strokeWidth={4} strokeLinecap="round" fillOpacity={1} fill="url(#colorMins)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </motion.div>

                    {/* Skills Radar Chart */}
                    <motion.div variants={itemVariants} className="bg-white rounded-[28px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col">
                        <div className="mb-2">
                            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Kỹ năng chuyên môn</h3>
                            <p className="text-xs font-semibold text-slate-400">Phân bổ khóa học theo danh mục</p>
                        </div>
                        <div className="flex-1 flex items-center justify-center min-h-[250px]">
                            {categoryStats.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="65%" data={categoryStats}>
                                        <PolarGrid stroke="#f1f5f9" />
                                        <PolarAngleAxis dataKey="category" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
                                        <Radar name="Khóa học" dataKey="count" stroke="#8b5cf6" strokeWidth={3} fill="#8b5cf6" fillOpacity={0.25} />
                                        <RechartsTooltip 
                                            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
                                            itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                                        />
                                    </RadarChart>
                                </ResponsiveContainer>
                            ) : (
                                <Empty description={<span className="text-slate-400">Chưa có đủ dữ liệu kỹ năng</span>} image={Empty.PRESENTED_IMAGE_SIMPLE} />
                            )}
                        </div>
                    </motion.div>
                </div>

                {/* Course Progress Bar Chart */}
                <motion.div variants={itemVariants} className="bg-white rounded-[28px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
                    <div className="mb-8">
                        <h3 className="text-lg font-bold text-slate-800 tracking-tight">Tiến độ chi tiết từng khóa</h3>
                        <p className="text-xs font-semibold text-slate-400">Mức độ hoàn thành các khóa học bạn đang tham gia</p>
                    </div>
                    
                    {enrollments.length === 0 ? (
                        <div className="py-12 flex justify-center">
                            <Empty description={<span className="text-slate-400 font-medium">Bạn chưa đăng ký khóa học nào</span>} image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        </div>
                    ) : (
                        <div className="h-80 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={enrollments.map(d => ({ 
                                        name: d.courseTitle.length > 18 ? d.courseTitle.substring(0, 18) + '...' : d.courseTitle, 
                                        progress: d.progressPercent, 
                                        fullName: d.courseTitle 
                                    }))}
                                    margin={{ top: 20, right: 30, left: -20, bottom: 20 }}
                                    barSize={48}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis 
                                        dataKey="name" 
                                        tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} 
                                        axisLine={false} 
                                        tickLine={false}
                                        dy={10}
                                    />
                                    <YAxis 
                                        tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} 
                                        axisLine={false} 
                                        tickLine={false}
                                        domain={[0, 100]}
                                        tickFormatter={(val) => `${val}%`}
                                        dx={-10}
                                    />
                                    <RechartsTooltip 
                                        cursor={{ fill: '#f8fafc' }}
                                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)' }}
                                        itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                                        formatter={(val) => [`${val}%`, 'Tiến độ']}
                                        labelFormatter={(label, payload) => <span className="text-slate-300 mb-2 block">{payload?.[0]?.payload?.fullName || label}</span>}
                                    />
                                    <Bar dataKey="progress" radius={[8, 8, 8, 8]}>
                                        {enrollments.map((entry, index) => (
                                            <Cell 
                                                key={`cell-${index}`} 
                                                fill={entry.progressPercent === 100 ? '#10b981' : '#3b82f6'} 
                                                className="transition-all duration-300 hover:opacity-80"
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </motion.div>
            </motion.div>
        </div>
    );
};

export default LearningAnalytics;
