import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Award, Download, Share2, Printer, ArrowLeft, CheckCircle, Star } from 'lucide-react';

const Certificate = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const certRef = useRef(null);
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchCertificate();
  }, [courseId]);

  const fetchCertificate = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/progress/certificate/${courseId}`);
      setCert(res.data);
    } catch (err) {
      setError(err.response?.data || 'Không thể tải chứng chỉ. Bạn cần hoàn thành khóa học trước!');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    window.print();
  };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center text-white p-6 text-center">
      <Award size={64} className="text-blue-400 mb-6 opacity-50" />
      <h2 className="text-2xl font-bold mb-3">Chưa có chứng chỉ</h2>
      <p className="text-slate-400 mb-8 max-w-md">{error}</p>
      <button onClick={() => navigate('/')} className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all">
        <ArrowLeft size={18} /> Về trang chủ
      </button>
    </div>
  );

  const issuedDate = cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' }) : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4 print:p-0 print:bg-white">
      {/* Action Bar - hidden on print */}
      <div className="print:hidden flex items-center justify-between w-full max-w-3xl mb-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-medium">
          <ArrowLeft size={18} /> Quay lại
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 backdrop-blur-sm text-white rounded-xl font-bold text-sm hover:bg-white/20 transition-all border border-white/10"
          >
            <Share2 size={16} />
            {copied ? 'Đã sao chép!' : 'Chia sẻ'}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/40"
          >
            <Download size={16} /> Tải / In
          </button>
        </div>
      </div>

      {/* Certificate Card */}
      <div
        ref={certRef}
        className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl shadow-blue-900/30 overflow-hidden print:shadow-none print:rounded-none"
        id="certificate-content"
      >
        {/* Top gradient bar */}
        <div className="h-3 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600" />

        {/* Border decoration */}
        <div className="absolute inset-3 border-2 border-dashed border-blue-100/60 rounded-2xl pointer-events-none" />

        {/* Watermark */}
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
          <span className="text-[200px] font-black text-blue-900 rotate-[-30deg] tracking-widest">CERT</span>
        </div>

        <div className="relative px-16 py-14 text-center">
          {/* Logo & Brand */}
          <div className="flex items-center justify-center gap-3 mb-10">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-lg">
              <Award size={24} className="text-white" />
            </div>
            <div className="text-left">
              <p className="text-xs font-black text-blue-600 tracking-[0.3em] uppercase">CreativeQuiz</p>
              <p className="text-[10px] text-slate-400 tracking-widest uppercase">Learning Platform</p>
            </div>
          </div>

          {/* Certificate title */}
          <p className="text-[10px] font-black text-blue-600 tracking-[0.4em] uppercase mb-2">Chứng Chỉ Hoàn Thành</p>
          <p className="text-[10px] text-slate-400 tracking-widest uppercase mb-8">Certificate of Completion</p>

          {/* Stars */}
          <div className="flex justify-center gap-1 mb-8">
            {[...Array(5)].map((_, i) => (
              <Star key={i} size={16} className={i < Math.round(cert.score / 20) ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'} />
            ))}
          </div>

          {/* Recipient */}
          <p className="text-sm text-slate-500 mb-2">Chứng nhận rằng</p>
          <h1 className="text-4xl font-black text-slate-900 mb-2 tracking-tight">{cert.username}</h1>
          {cert.companyName && (
            <p className="text-sm text-slate-400 mb-8 italic">{cert.companyName}</p>
          )}

          {/* Course */}
          <p className="text-sm text-slate-500 mb-3">đã hoàn thành xuất sắc khóa học</p>
          <div className="inline-block bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 px-8 py-4 rounded-2xl mb-2">
            <h2 className="text-2xl font-black text-blue-900">{cert.courseTitle}</h2>
            <p className="text-xs text-slate-500 mt-1 font-medium uppercase tracking-widest">{cert.courseLevel}</p>
          </div>

          {/* Score */}
          <div className="mt-8 mb-10 flex justify-center">
            <div className="flex items-center gap-3 bg-green-50 border border-green-100 px-8 py-3 rounded-full">
              <CheckCircle size={20} className="text-green-600" />
              <span className="font-black text-green-700 text-lg">Điểm đạt: {cert.score}/100</span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-8 border-t border-slate-100">
            <div className="text-left">
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Ngày cấp</p>
              <p className="text-sm font-bold text-slate-700">{issuedDate}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Mã chứng chỉ</p>
              <p className="text-sm font-mono font-bold text-slate-700">{cert.certificateId}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">Xác nhận bởi</p>
              <p className="text-sm font-bold text-blue-700">CreativeQuiz Platform</p>
            </div>
          </div>
        </div>

        {/* Bottom gradient bar */}
        <div className="h-3 bg-gradient-to-r from-purple-600 via-indigo-500 to-blue-600" />
      </div>

      <p className="print:hidden text-slate-500 text-sm mt-6 text-center">
        Nhấn <strong className="text-white">Tải / In</strong> để lưu chứng chỉ dưới dạng PDF
      </p>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #certificate-content, #certificate-content * { visibility: visible; }
          #certificate-content { position: fixed; top: 0; left: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default Certificate;
