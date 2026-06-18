import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { message } from "antd";
import api from "../api/axios";
import {
  X,
  Check,
  ChevronUp,
  ChevronDown,
  Search,
  ArrowLeft,
  ChevronsRight,
  Loader2,
  CheckCircle2,
  CircleDot,
  PlayCircle,
  Video,
  FileText,
  Image,
  GraduationCap,
  ScanFace,
} from "lucide-react";

import ReactPlayer from "react-player";
import FaceAuthModal from "../components/common/FaceAuthModal";

const QuizSession = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [course, setCourse] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [isRestoring, setIsRestoring] = useState(true); // Guard against accidental overwrites
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const hasLoadedRef = useRef(false);
  const [activeMediaTab, setActiveMediaTab] = useState("video");
  const [expandedModules, setExpandedModules] = useState({
    0: true,
    1: true,
    2: true,
  });
  const [noteText, setNoteText] = useState("");

  // Chống AFK / Rời khỏi khung hình
  const [isIdle, setIsIdle] = useState(false);
  const videoRef = useRef(null);
  const idleTimeoutRef = useRef(null);

  const handleActivity = () => {
    if (isIdle) return;
    clearTimeout(idleTimeoutRef.current);
    idleTimeoutRef.current = setTimeout(() => {
      setIsIdle(true);
      if (videoRef.current) {
        videoRef.current.pause();
      }
    }, 45000); // Tự động tạm dừng sau 45s không thao tác
  };

  useEffect(() => {
    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    events.forEach((e) => window.addEventListener(e, handleActivity));

    const handleVisibility = () => {
      if (document.hidden) {
        setIsIdle(true);
        if (videoRef.current) {
          videoRef.current.pause();
        }
      } else if (!isIdle) {
        handleActivity();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    handleActivity();
    return () => {
      events.forEach((e) => window.removeEventListener(e, handleActivity));
      document.removeEventListener("visibilitychange", handleVisibility);
      clearTimeout(idleTimeoutRef.current);
    };
  }, [isIdle]);

  const resumeLearning = () => {
    setIsIdle(false);
    handleActivity();
    if (videoRef.current) {
      videoRef.current
        .play()
        .catch((e) => console.log("Auto-play prevent:", e));
    }
  };

  // Tiến độ học tập
  const [tienDo, setTienDo] = useState({
    phanTram: 0,
    baiHoanThanh: 0,
    tongBai: 0,
    tiendoBaiHoc: {},
  });
  const [currentLessonId, setCurrentLessonId] = useState(null);
  const [markingDone, setMarkingDone] = useState(false);
  const [shuffledQuestions, setShuffledQuestions] = useState([]);

  // Face Verification State
  const [faceModal, setFaceModal] = useState({ isOpen: false, onVerified: null });
  const [quizUnlocked, setQuizUnlocked] = useState(false); // true sau khi xác thực lần 1

  // Hàm trộn mảng (Fisher-Yates Shuffle)
  const shuffleArray = (array) => {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
  };

  // Định nghĩa các biến dẫn xuất (Derived State) trước khi dùng trong useEffect
  const currentQuiz =
    course?.quizzes && course.quizzes.length > 0 ? course.quizzes[0] : null;
  const lessons = course?.lessons || [];
  const currentLessonIndex =
    lessons.findIndex((l) => l.id === currentLessonId) ?? -1;
  const isLastLesson =
    lessons.length > 0 && currentLessonIndex === lessons.length - 1;

  const questions = shuffledQuestions.filter((q) => {
    // Ưu tiên lọc theo lessonId nếu có, nếu không thì dùng lessonIndex (từ form Admin)
    if (q.lessonId) return q.lessonId === currentLessonId;
    return q.lessonIndex === currentLessonIndex;
  });

  const currentLesson = course?.lessons?.find((l) => l.id === currentLessonId);
  // Hỗ trợ cả cấu trúc mảng (mới) và thuộc tính videoUrl trực tiếp (cũ/fallback)
  const videoUrl = currentLesson?.videos?.[0]?.url || currentLesson?.videoUrl;
  const readingText = currentLesson?.content;
  const infographicUrl = currentLesson?.readingContents?.[0]?.content;

  // Hàm kiểm tra xem một bài học (theo ID hoặc Index) đã trả lời hết câu hỏi chưa
  const isLessonQuizDone = (lId, lIdx) => {
    const lessonQuestions = shuffledQuestions.filter(
      (q) => q.lessonId === lId || q.lessonIndex === lIdx,
    );
    if (lessonQuestions.length === 0) return true;
    return lessonQuestions.every(
      (q) => answers[q.id] && answers[q.id].length > 0,
    );
  };

  // Tính toán tiến độ thực tế (Real-time)
  const localBaiHoanThanh = lessons.filter((l, idx) =>
    isLessonQuizDone(l.id, idx),
  ).length;
  const localTongBai = lessons.length;
  const localPhanTram =
    localTongBai > 0 ? Math.round((localBaiHoanThanh / localTongBai) * 100) : 0;

  // Kiểm tra xem tất cả câu hỏi của bài hiện tại đã được trả lời chưa
  const isCurrentLessonAnswered =
    questions.length > 0 &&
    questions.every((q) => answers[q.id] && answers[q.id].length > 0);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const res = await api.get(`/courses/${id}`);
        setCourse(res.data);

        let draftFromDB = null;
        if (location.state?.mode !== "retake") {
          try {
            const quizId = res.data.quizzes?.[0]?.id;

            if (quizId) {
              const draftRes = await api.get(`/progress/quiz-draft/${quizId}`);

              if (draftRes.data && draftRes.data.duLieu) {
                draftFromDB = JSON.parse(draftRes.data.duLieu);
              }
            }
          } catch (e) {
            console.warn("Không thể nạp bản nháp từ máy chủ:", e.message);
          }
        }

        // Ưu tiên load chế độ Xem lại (Review) nếu có state truyền qua
        if (location.state?.mode === "review") {
          setAnswers(location.state.answers || {});
          setShuffledQuestions(location.state.shuffledQuestions || []);
          setFinished(true);
          setScore(location.state.score || 0);
          console.log("Đang ở chế độ xem lại bài làm");
        } else if (location.state?.mode === "retake") {
          // Nếu là mode thi lại, khởi tạo trống hoàn toàn
          setAnswers({});
          const questions = res.data.quizzes?.[0]?.questions || [];
          setShuffledQuestions(
            shuffleArray(
              questions.map((q) => ({
                ...q,
                options: shuffleArray(q.options),
              })),
            ),
          );
          if (res.data.lessons && res.data.lessons.length > 0) {
            setCurrentLessonId(res.data.lessons[0].id);
          }
          console.log(
            "QuizSession: Bat dau che do Thi lai - Xoa trang lich su state",
          );
          // Xóa state để tránh việc F5 lại kích hoạt mode retake một lần nữa
          navigate(location.pathname, { replace: true, state: {} });
        } else if (draftFromDB && draftFromDB.answers) {
          // Khôi phục từ Server
          console.log(
            "QuizSession: Bat dau khoi phuc tu Server...",
            draftFromDB,
          );

          const normalizedAnswers = {};
          Object.entries(draftFromDB.answers).forEach(([qId, optIds]) => {
            normalizedAnswers[String(qId)] = Array.isArray(optIds)
              ? optIds.map(String)
              : [String(optIds)];
          });

          if (
            draftFromDB.shuffledQuestionIds &&
            res.data.quizzes?.[0]?.questions
          ) {
            const allQ = res.data.quizzes[0].questions;
            const reconstructed = draftFromDB.shuffledQuestionIds
              .map((qid) => allQ.find((q) => String(q.id) === String(qid)))
              .filter(Boolean);
            setShuffledQuestions(reconstructed);
          } else {
            setShuffledQuestions(draftFromDB.shuffledQuestions || []);
          }

          setAnswers(normalizedAnswers);
          if (draftFromDB.currentLessonId)
            setCurrentLessonId(draftFromDB.currentLessonId);
          else if (res.data.lessons?.length > 0)
            setCurrentLessonId(res.data.lessons[0].id);

          message.success("Đã khôi phục tiến độ học tập từ máy chủ");
        } else {
          // Khôi phục từ Local hoặc khởi tạo mới
          const draftKey = `quiz_draft_${id}`;
          const savedDraft = localStorage.getItem(draftKey);
          if (savedDraft) {
            try {
              const draft = JSON.parse(savedDraft);
              const normalizedAnswers = {};
              if (draft.answers) {
                Object.entries(draft.answers).forEach(([qId, optIds]) => {
                  normalizedAnswers[String(qId)] = Array.isArray(optIds)
                    ? optIds.map(String)
                    : [String(optIds)];
                });
              }

              if (
                draft.shuffledQuestionIds &&
                res.data.quizzes?.[0]?.questions
              ) {
                const allQ = res.data.quizzes[0].questions;
                const reconstructed = draft.shuffledQuestionIds
                  .map((qid) => allQ.find((q) => String(q.id) === String(qid)))
                  .filter(Boolean);
                setShuffledQuestions(reconstructed);
              } else {
                setShuffledQuestions(draft.shuffledQuestions || []);
              }

              setAnswers(normalizedAnswers);
              if (draft.currentLessonId)
                setCurrentLessonId(draft.currentLessonId);
              else if (res.data.lessons?.length > 0)
                setCurrentLessonId(res.data.lessons[0].id);
            } catch (e) {
              initializeQuiz(res.data);
            }
          } else {
            initializeQuiz(res.data);
            if (res.data.lessons?.length > 0)
              setCurrentLessonId(res.data.lessons[0].id);
          }
        }

        setLoading(false);
        // Important: Wait a bit before enabling auto-save to ensure states are settled
        setTimeout(() => {
          setIsRestoring(false);
          hasLoadedRef.current = true;
          console.log("QuizSession: Restoration complete, checking sync...");
        }, 1500);
      } catch (err) {
        console.error(err);
        navigate("/");
      } finally {
        setLoading(false);
      }
    };

    const initializeQuiz = (courseData) => {
      if (courseData.quizzes?.[0]?.questions) {
        const originalQuestions = courseData.quizzes[0].questions;
        const randomized = shuffleArray(originalQuestions).map((q) => ({
          ...q,
          options: shuffleArray(q.options),
        }));
        setShuffledQuestions(randomized);
      }
    };

    console.log("QuizSession: Khoi tao voi COURSE_ID:", id);
    fetchCourse();
  }, [id, navigate]);

  const [saveStatus, setSaveStatus] = useState("synced"); // 'synced', 'saving', 'error'

  // Effect tự động lưu bản nháp khi có thay đổi (Local + Server)
  useEffect(() => {
    // KHÔNG LƯU nếu: đang nạp bài, chưa có bài học, hoặc đã kết thúc bài làm
    if (isRestoring || !hasLoadedRef.current || !course || finished) return;

    if (Object.keys(answers).length > 0 || shuffledQuestions.length > 0) {
      const quizId = currentQuiz?.id;

      if (!quizId) {
        console.warn("QuizSession: Chua co QUIZ_ID, tam dung tu dong luu.");
        return;
      }

      setSaveStatus("saving");
      const draftData = {
        answers,
        shuffledQuestionIds: shuffledQuestions.map((q) => q.id),
        currentLessonId,
        updatedAt: new Date().toISOString(),
      };

      console.log(`QuizSession: Dang luu nhap cho QUIZ_ID: ${quizId}`, {
        lessonId: currentLessonId,
        answersCount: Object.keys(answers).length,
      });

      // 1. Lưu LocalStorage (Dùng để offline tạm thời hoặc nhanh)
      const draftKey = `quiz_draft_${id}`;
      localStorage.setItem(draftKey, JSON.stringify(draftData));

      // 2. Đồng bộ lên Server (Database) - Hỗ trợ đa thiết bị
      const syncToDB = async () => {
        try {
          const syncRes = await api.post("/progress/quiz-draft", {
            quizId: quizId,
            duLieu: JSON.stringify(draftData),
          });
          console.log("QuizSession: Luu DB thanh cong:", syncRes.data);
          setSaveStatus("synced");
        } catch (e) {
          console.error(
            "QuizSession: LOI LUU DB:",
            e.response?.data || e.message,
          );
          setSaveStatus("error");
        }
      };

      // Debounce ngắn hơn để lưu kịp trước khi reload/đóng trình duyệt
      const timer = setTimeout(syncToDB, 1000);
      return () => clearTimeout(timer);
    }
  }, [
    answers,
    shuffledQuestions,
    currentLessonId,
    course,
    id,
    finished,
    currentQuiz,
  ]);

  // Tải tiến độ học khi có course
  useEffect(() => {
    if (course) fetchTienDo();
  }, [course]);

  const fetchTienDo = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return; // Chưa đăng nhập thì bỏ qua
      const res = await api.get(`/progress/course/${id}`);
      setTienDo(res.data);
    } catch (err) {
      // Không báo lỗi nếu chưa đăng nhập
      console.error("Không thể tải tiến độ:", err);
    }
  };

  const danhDauHoanThanh = async (lessonId) => {
    try {
      setMarkingDone(true);
      await api.post(`/progress/lesson/${lessonId}/watched`);
      await fetchTienDo(); // Load lại tiến độ
    } catch (err) {
      console.error(err);
    } finally {
      setMarkingDone(false);
    }
  };

  const logActivity = async (type, targetId, details) => {
    try {
      await api.post("/progress/activity", { type, targetId, details });
    } catch (err) {
      console.error("Failed to log activity:", err);
    }
  };

  const handleOptionToggle = (questionId, optionId, isMultiple) => {
    if (finished) return;
    const qIdStr = String(questionId);
    const oIdStr = String(optionId);

    setAnswers((prev) => {
      const current = prev[qIdStr] || [];
      if (isMultiple) {
        return {
          ...prev,
          [qIdStr]: current.includes(oIdStr)
            ? current.filter((a) => a !== oIdStr)
            : [...current, oIdStr],
        };
      } else {
        return { ...prev, [qIdStr]: [oIdStr] };
      }
    });
  };

  const [startTime] = useState(Date.now());

  // Kiểm tra course có yêu cầu xác thực khuôn mặt không
  const requireFace = !!course?.requireFaceVerification;

  // Xác thực khuôn mặt lần 1: khi bắt đầu làm bài
  const handleStartQuizSection = () => {
    if (!requireFace) {
      setQuizUnlocked(true);
      return;
    }
    setFaceModal({
      isOpen: true,
      onVerified: (ok) => {
        if (ok) {
          setQuizUnlocked(true);
          message.success("Xác thực thành công! Bạn có thể bắt đầu làm bài.");
        } else {
          message.error("Xác thực khuôn mặt thất bại. Vui lòng thử lại.");
        }
      },
    });
  };

  // Thực thi tính điểm + nộp bài (gọi sau khi xác thực lần 2)
  const doSubmit = async () => {
    // 1. Phân loại câu hỏi theo bài học
    const questionsByLesson = {};
    shuffledQuestions.forEach((q) => {
      const lId = q.lessonId || `idx-${q.lessonIndex}`;
      if (!questionsByLesson[lId]) questionsByLesson[lId] = [];
      questionsByLesson[lId].push(q);
    });

    const lessonIds = Object.keys(questionsByLesson);
    if (lessonIds.length === 0) {
      setScore(0);
      setFinished(true);
      return;
    }

    // 2. Tính điểm: Mỗi bài học chiếm tỉ trọng bằng nhau (Tổng 100 điểm)
    const weightPerLesson = 100 / lessonIds.length;
    let totalScore = 0;

    lessonIds.forEach((lId) => {
      const lessonQuestions = questionsByLesson[lId];
      let correctInLesson = 0;

      lessonQuestions.forEach((q) => {
        const selected = (answers[String(q.id)] || []).map(String);
        const correctIds = q.options
          .filter((o) => o.isCorrect)
          .map((o) => String(o.id));
        if (
          selected.length === correctIds.length &&
          selected.every((id) => correctIds.includes(String(id)))
        ) {
          correctInLesson++;
        }
      });

      const lessonPoints =
        (correctInLesson / lessonQuestions.length) * weightPerLesson;
      totalScore += lessonPoints;
    });

    const finalScore = Math.round(totalScore);
    const timeTaken = Math.round((Date.now() - startTime) / 1000);

    setScore(finalScore);
    setFinished(true);

    try {
      await api.post("/progress/submit-quiz", {
        quizId: currentQuiz?.id,
        lessonId: currentLessonId,
        score: parseFloat(finalScore),
        timeTaken: timeTaken,
      });
      await fetchTienDo();
    } catch (e) {
      console.error("Lỗi khi lưu kết quả bài thi:", e);
    }

    localStorage.removeItem(`quiz_draft_${id}`);

    setTimeout(() => {
      navigate(`/quiz-result/${id}`, {
        state: {
          score: finalScore,
          courseTitle: course?.title,
          answers: answers,
          shuffledQuestions: shuffledQuestions,
        },
      });
    }, 600);
  };

  // Xác thực khuôn mặt lần 2: khi nộp bài
  const handleSubmit = async () => {
    if (!requireFace) {
      await doSubmit();
      return;
    }
    setFaceModal({
      isOpen: true,
      onVerified: async (ok) => {
        if (ok) {
          await doSubmit();
        } else {
          message.error("Xác thực khuôn mặt thất bại. Bài chưa được nộp.");
        }
      },
    });
  };

  const toggleModule = (idx) =>
    setExpandedModules((prev) => ({ ...prev, [idx]: !prev[idx] }));

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-[#0050b3]" size={36} />
      </div>
    );
  if (!course) return null;

  // Syllabus dựa vào dữ liệu thật

  return (
    <>
    <div className="h-screen w-full flex flex-col bg-white font-sans text-[14px] text-[#333] overflow-hidden">
      {/* TOP HEADER */}
      <div className="flex-shrink-0 flex flex-col z-50">
        <header className="h-[50px] border-b border-[#e8e8e8] flex items-center justify-between px-4 bg-white">
          <div className="flex items-center gap-4 flex-1">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-1.5 text-[#0050b3] hover:text-[#003a8c] font-medium transition-colors"
            >
              <ArrowLeft size={18} /> Quay lại
            </button>
            <div className="text-gray-300">|</div>
            <div className="flex items-center gap-3">
              <div className="font-semibold text-[15px] text-[#333] truncate max-w-[500px]">
                {course.title}
              </div>
              {/* Cloud Sync Status Indicator */}
              {!finished && (
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-all ${
                    saveStatus === "saving"
                      ? "bg-blue-50 text-blue-500 border-blue-100"
                      : saveStatus === "error"
                        ? "bg-red-50 text-red-500 border-red-100"
                        : "bg-emerald-50 text-emerald-600 border-emerald-100"
                  }`}
                >
                  {saveStatus === "saving" ? (
                    <Loader2 size={10} className="animate-spin" />
                  ) : saveStatus === "error" ? (
                    <X size={10} />
                  ) : (
                    <CheckCircle2 size={10} />
                  )}
                  <span className="uppercase tracking-widest hidden sm:inline">
                    {saveStatus === "saving"
                      ? "Đang lưu..."
                      : saveStatus === "error"
                        ? "Lỗi lưu"
                        : "Đã đồng bộ"}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {/* Minh tiến độ nhỏ gọn ở Header */}
            <div className="hidden md:flex items-center gap-2 bg-[#f0f5ff] px-3 py-1.5 rounded-full">
              <div className="w-24 h-2 bg-[#d9d9d9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0050b3] rounded-full transition-all duration-500"
                  style={{ width: `${localPhanTram}%` }}
                />
              </div>
              <span className="text-[12px] font-bold text-[#0050b3]">
                {localPhanTram}%
              </span>
            </div>
            <button className="text-[#595959] hover:text-[#333]">
              <Search size={18} />
            </button>
          </div>
        </header>

        {/* Breadcrumb */}
        <div className="h-[36px] bg-white border-b flex items-center px-4 text-[#595959] text-[13px]">
          <span className="cursor-pointer hover:text-[#0050b3] font-medium">
            {course.title}
          </span>
          <span className="mx-2 text-gray-400">›</span>
          <span className="text-[#333] font-semibold">
            {lessons[0]?.title || "Bài giảng"}
          </span>
        </div>

        {/* Alert Banner */}
        <div className="bg-[#ffe8e8] text-[#d32f2f] text-center py-1.5 text-[13px] font-medium border-b border-[#ffccc7]">
          Bản quyền học liệu thuộc về Nền tảng Học tập Suốt đời cho Công nhân
          Khu công nghiệp
        </div>
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT SIDEBAR: Syllabus & Tiến độ */}
        <aside className="w-[290px] border-r border-[#e8e8e8] hidden md:flex flex-col bg-white shrink-0">
          <div className="p-3.5 font-bold text-[#333] border-b border-[#e8e8e8] text-[15px]">
            Hướng dẫn học tập
          </div>

          {/* Progress Summary Bar */}
          <div className="px-4 py-3 bg-[#f8f9ff] border-b border-[#e8e8e8]">
            <div className="flex justify-between mb-1.5 text-[12px] font-medium">
              <span className="text-[#595959]">Tiến độ hoàn thành</span>
              <span className="font-bold text-[#0050b3]">
                {localBaiHoanThanh}/{localTongBai} bài
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#e8e8e8] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0050b3] to-[#1890ff] transition-all duration-700"
                style={{ width: `${localPhanTram}%` }}
              />
            </div>
            <div className="text-right text-[11px] text-[#0050b3] font-bold mt-1">
              {localPhanTram}%
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto"
            style={{ scrollbarWidth: "thin" }}
          >
            {/* Module: Content */}
            <div className="border-b border-[#f0f0f0]">
              {expandedModules[0] && (
                <div>
                  <div className="pl-10 pr-4 py-2.5 border-l-2 border-[#0050b3] bg-[#e6f7ff]">
                    <div className="text-[13px] text-[#0050b3] font-semibold">
                      Giới thiệu khóa học
                    </div>
                    <div className="text-[11px] text-gray-400 uppercase mt-0.5">
                      VIDEO
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Module: Bài học thật từ DB */}
            <div className="border-b border-[#f0f0f0]">
              <div
                className="flex justify-between items-center px-4 py-3 cursor-pointer hover:bg-gray-50"
                onClick={() => toggleModule(1)}
              >
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 shrink-0 rounded-full border border-gray-300 mt-0.5 bg-white" />
                  <span className="text-[13px] font-bold uppercase text-[#333]">
                    NỘI DUNG HỌC TẬP
                  </span>
                </div>
                {expandedModules[1] ? (
                  <ChevronUp size={15} className="text-gray-400" />
                ) : (
                  <ChevronDown size={15} className="text-gray-400" />
                )}
              </div>
              {expandedModules[1] && (
                <div>
                  {lessons.map((lesson, idx) => {
                    const isCurrent = lesson.id === currentLessonId;

                    // Logic khóa bài: Bài 1 luôn mở, bài n mở nếu bài n-1 hoàn thành (Video + Quiz)
                    const prevLesson = idx > 0 ? lessons[idx - 1] : null;
                    const prevStatus = prevLesson
                      ? tienDo.tiendoBaiHoc?.[prevLesson.id]
                      : null;

                    const isPrevCompleted = prevLesson
                      ? isLessonQuizDone(prevLesson.id, idx - 1)
                      : true;

                    const isLocked = idx > 0 && !isPrevCompleted;
                    const isCompleted = isLessonQuizDone(lesson.id, idx);

                    return (
                      <div
                        key={lesson.id}
                        onClick={() => {
                          if (!isLocked) {
                            setCurrentLessonId(lesson.id);
                            logActivity(
                              "CLICK_LESSON",
                              lesson.id,
                              `Xem bài học: ${lesson.title}`,
                            );
                          }
                        }}
                        className={`pl-10 pr-4 py-2.5 transition-colors border-l-2 ${
                          isLocked
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer"
                        } ${
                          isCurrent
                            ? "bg-[#e6f7ff] border-[#0050b3]"
                            : "border-transparent hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {isCompleted ? (
                            <CheckCircle2
                              size={14}
                              className="text-[#52c41a] shrink-0 mt-0.5"
                              fill="#f6ffed"
                            />
                          ) : isLocked ? (
                            <GraduationCap
                              size={14}
                              className="text-gray-300 shrink-0 mt-0.5"
                            />
                          ) : (
                            <CircleDot
                              size={14}
                              className={`shrink-0 mt-0.5 ${isCurrent ? "text-[#0050b3]" : "text-gray-300"}`}
                            />
                          )}
                          <div>
                            <div
                              className={`text-[13px] leading-snug flex items-center gap-1.5 ${isCurrent ? "text-[#0050b3] font-semibold" : "text-[#333]"}`}
                            >
                              {lesson.title || `Bài ${idx + 1}`}
                              {isLocked && (
                                <span className="text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded">
                                  Khóa
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-400 uppercase mt-0.5 tracking-wide">
                              VIDEO + QUIZ
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Skills complete indicator */}
            {tienDo.phanTram === 100 && (
              <div className="mx-4 my-3 p-3 bg-[#f6ffed] border border-[#b7eb8f] rounded-lg flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[#52c41a] shrink-0" />
                <div>
                  <div className="text-[13px] font-bold text-[#389e0d]">
                    Hoàn thành khóa học!
                  </div>
                  <div className="text-[11px] text-[#52c41a]">
                    Bạn đã học xong tất cả bài
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER: Video & Quiz */}
        <main
          className="flex-1 overflow-y-auto bg-white"
          style={{ scrollbarWidth: "none" }}
        >
          <div className="max-w-[850px] mx-auto p-6 md:p-8">
            {/* Tabs */}
            <div className="flex justify-end mb-2">
              <div className="flex overflow-hidden rounded-md border border-[#0050b3]">
                {["video", "read"].map((tab, i) => (
                  <button
                    key={tab}
                    onClick={() => setActiveMediaTab(tab)}
                    className={`flex items-center gap-2 px-4 py-1.5 text-[13px] font-medium transition-colors ${i > 0 ? "border-l border-[#0050b3]" : ""} ${activeMediaTab === tab ? "bg-[#0050b3] text-white" : "bg-white text-[#0050b3] hover:bg-blue-50"}`}
                  >
                    {tab === "video" && <Video size={14} />}
                    {tab === "read" && <FileText size={14} />}
                    {tab === "video" ? "Xem video" : "Đọc"}
                  </button>
                ))}
              </div>
            </div>

            {/* Video / Content Rendering */}
            <div className="mb-4">
              <h3 className="text-[18px] font-bold text-[#333] mb-3 flex items-center gap-2">
                <PlayCircle size={22} className="text-[#0050b3]" />
                {currentLesson?.title || course.title}
              </h3>

              {activeMediaTab === "video" && (
                <div className="w-full aspect-[16/9] bg-[#111] relative shadow-md rounded-md overflow-hidden">
                  {videoUrl ? (
                    <div className="flex flex-col h-full w-full">
                      <video
                        ref={videoRef}
                        key={videoUrl}
                        src={videoUrl}
                        controls
                        className="w-full h-full object-contain bg-black"
                        onPlay={() =>
                          currentLesson &&
                          logActivity(
                            "WATCH_VIDEO",
                            currentLesson.videos?.[0]?.id || currentLesson.id,
                            `Xem video: ${currentLesson.title}`,
                          )
                        }
                        onEnded={() =>
                          currentLessonId && danhDauHoanThanh(currentLessonId)
                        }
                      >
                        Trình duyệt của bạn không hỗ trợ phát video.
                      </video>
                      {videoUrl && (
                        <div className="text-[10px] text-gray-400 mt-2 text-center break-all px-4 font-mono">
                          Video Source:{" "}
                          <a
                            href={videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#0050b3] underline"
                          >
                            {videoUrl}
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/50 bg-gray-900">
                      <PlayCircle size={56} />
                      <p className="text-sm">
                        Video bài giảng đang được cập nhật
                      </p>
                    </div>
                  )}
                </div>
              )}

              {isIdle && activeMediaTab === "video" && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 backdrop-blur-sm">
                  <div className="bg-white p-6 rounded-2xl text-center max-w-sm mx-4 transform scale-100 transition-all shadow-2xl border-4 border-[#0050b3]">
                    <div className="w-16 h-16 bg-[#fffbe6] rounded-full flex justify-center items-center mx-auto mb-4 border-2 border-[#ffe58f]">
                      <Loader2 className="w-8 h-8 text-[#faad14] animate-spin" />
                    </div>
                    <h3 className="text-xl font-black text-[#873800] mb-2 uppercase tracking-wide">
                      Bạn còn ở đó không?
                    </h3>
                    <p className="text-gray-600 font-medium mb-6 text-sm">
                      Video đã tạm dừng vì không thấy bạn thao tác, hoặc bạn đã
                      thu nhỏ / chuyển trang khác. Hãy xác nhận để học tiếp.
                    </p>
                    <button
                      onClick={resumeLearning}
                      className="w-full font-bold bg-gradient-to-r from-[#0050b3] to-[#003a8c] hover:scale-105 transition-transform text-white px-6 py-3 rounded-lg shadow-lg flex justify-center items-center gap-2"
                    >
                      <PlayCircle size={20} />
                      TÔI VẪN ĐANG HỌC
                    </button>
                  </div>
                </div>
              )}

              {activeMediaTab === "read" && (
                <div className="w-full min-h-[400px] bg-white border border-[#e8e8e8] p-8 rounded-md shadow-sm animate-in fade-in duration-500">
                  {readingText ? (
                    <div className="prose max-w-none text-[#333] leading-relaxed whitespace-pre-line">
                      {readingText}
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center py-20 text-gray-400">
                      <Search size={48} className="mb-4 opacity-20" />
                      <p>Nội dung tài liệu đang được soạn thảo</p>
                    </div>
                  )}
                </div>
              )}

              {/* Nút đánh dấu hoàn thành cho các loại nội dung không phải video */}
              {currentLessonId &&
                !tienDo.tiendoBaiHoc?.[currentLessonId]?.daXemVideo && (
                  <button
                    onClick={() => danhDauHoanThanh(currentLessonId)}
                    disabled={markingDone}
                    className="mt-6 flex items-center gap-2 px-6 py-3 bg-[#f6ffed] border border-[#b7eb8f] text-[#389e0d] rounded-xl hover:bg-[#d9f7be] transition-all font-bold text-[14px] shadow-sm active:scale-95"
                  >
                    {markingDone ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={18} strokeWidth={3} />
                    )}
                    Tôi đã học xong phần này
                  </button>
                )}
              {currentLessonId &&
                tienDo.tiendoBaiHoc?.[currentLessonId]?.daXemVideo && (
                  <div className="mt-6 flex items-center gap-2 px-6 py-3 bg-[#f6ffed] border border-[#b7eb8f] text-[#52c41a] rounded-xl text-[14px] font-bold">
                    <CheckCircle2 size={18} /> Bài học đã hoàn thành ✓
                  </div>
                )}
            </div>

            <hr className="border-[#f0f0f0] my-8" />

            {/* Quiz Section */}
            {finished && (
              <div className="mb-6 p-5 bg-[#e6f7ff] border border-[#91d5ff] rounded-xl text-center">
                <div className="text-3xl font-black text-[#0050b3] mb-1">
                  {score}/100
                </div>
                <div className="text-[#595959]">
                  điểm tổng kết — Tiến độ đã được ghi nhận!
                </div>
              </div>
            )}

            <h3 className="text-[20px] font-bold text-[#333] mb-6 border-b pb-3 flex items-center gap-2">
              Câu hỏi tương tác
              {requireFace && (
                <span className="ml-auto flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600">
                  <ScanFace size={13} /> Yêu cầu xác thực khuôn mặt
                </span>
              )}
            </h3>

            {/* Màn hình khoá quiz khi cần xác thực lần 1 */}
            {requireFace && !quizUnlocked && !finished && (
              <div className="flex flex-col items-center justify-center py-16 px-6 bg-gradient-to-br from-[#f0f5ff] to-[#e6f7ff] rounded-2xl border-2 border-dashed border-[#91caff] mb-8">
                <div className="w-20 h-20 rounded-full bg-[#003a8c] flex items-center justify-center mb-5 shadow-lg shadow-blue-200">
                  <ScanFace className="w-10 h-10 text-white" />
                </div>
                <h4 className="text-[18px] font-black text-[#003a8c] mb-2 text-center">
                  Xác thực danh tính để bắt đầu
                </h4>
                <p className="text-[#595959] text-[14px] text-center mb-6 max-w-[380px] leading-relaxed">
                  Khóa học này yêu cầu <strong>xác thực khuôn mặt</strong> trước khi làm bài kiểm tra,
                  để đảm bảo chính bạn là người thực hiện.
                </p>
                <button
                  onClick={handleStartQuizSection}
                  className="flex items-center gap-2.5 px-8 py-3.5 bg-[#003a8c] hover:bg-[#0050b3] text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all hover:scale-105 active:scale-95 text-[15px]"
                >
                  <ScanFace size={20} />
                  Xác thực khuôn mặt {"&"} Bắt đầu làm bài
                </button>

              </div>
            )}

            {/* Hiện câu hỏi chỉ khi đã unlock (hoặc không yêu cầu xác thực) */}
            {(!requireFace || quizUnlocked || finished) && (
              <>
              {!questions || questions.length === 0 ? (
              <div className="text-center py-10 text-[#8c8c8c] bg-gray-50 rounded-xl border-2 border-dashed">
                Chưa có câu hỏi tương tác nào được thiết lập cho khóa học này.
              </div>
            ) : (
              <div className="space-y-8">
                {questions.map((q, qIdx) => {
                  const isMulti = q.type === "MULTIPLE_CHOICE";
                  const isTrueFalse = q.type === "TRUE_FALSE";

                  // Text hướng dẫn dựa trên loại
                  let huongDan = "Chọn đáp án đúng nhất";
                  if (isMulti) huongDan = "Chọn nhiều ý đúng";
                  if (isTrueFalse) huongDan = "Chọn Đúng hoặc Sai";

                  return (
                    <div
                      key={q.id}
                      className="bg-white border border-[#e8e8e8] rounded-xl shadow-sm"
                    >
                      <div className="bg-[#f8f9ff] border-b px-5 py-3 rounded-t-xl">
                        <span className="font-bold text-[#333]">
                          {qIdx + 1}. {huongDan}
                        </span>
                      </div>
                      <div className="p-5">
                        <div className="text-[15px] text-[#333] mb-4 font-medium">
                          {q.text}
                        </div>
                        <div className="flex flex-col gap-2.5">
                          {q.options.map((opt) => {
                            const isSelected = (answers[String(q.id)] || [])
                              .map(String)
                              .includes(String(opt.id));
                            let cls =
                              "flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ";
                            if (!finished) {
                              cls += isSelected
                                ? "border-[#0050b3] bg-[#e6f7ff]"
                                : "border-[#e8e8e8] hover:bg-gray-50";
                            } else {
                              if (opt.isCorrect)
                                cls += "border-[#52c41a] bg-[#f6ffed]";
                              else if (isSelected)
                                cls += "border-[#ff4d4f] bg-[#fff1f0]";
                              else cls += "border-[#e8e8e8] opacity-50";
                            }
                            return (
                              <div key={opt.id} className="flex flex-col gap-1">
                                <label
                                  className={cls}
                                  onClick={() =>
                                    handleOptionToggle(
                                      String(q.id),
                                      String(opt.id),
                                      isMulti,
                                    )
                                  }
                                >
                                  <div className="pt-0.5 shrink-0">
                                    <div
                                      className={`w-4.5 h-4.5 border-2 flex items-center justify-center transition-all ${
                                        isMulti ? "rounded-md" : "rounded-full"
                                      } ${isSelected ? "bg-[#0050b3] border-[#0050b3]" : "border-[#d9d9d9] bg-white"}`}
                                    >
                                      {isSelected && (
                                        <Check
                                          size={12}
                                          className="text-white"
                                          strokeWidth={4}
                                        />
                                      )}
                                    </div>
                                  </div>
                                  <span
                                    className="text-[14px] text-[#333] leading-relaxed flex-1"
                                    dangerouslySetInnerHTML={{ __html: opt.text }}
                                  />
                                </label>
                                {finished && opt.explanation && (
                                  <div className={`text-[13px] px-3 py-2 ml-7 mt-1 rounded-md border-l-4 ${opt.isCorrect ? 'bg-[#f6ffed] border-[#52c41a] text-[#389e0d]' : 'bg-[#fff1f0] border-[#ff4d4f] text-[#cf1322]'}`}>
                                    <strong className="mr-1">Giải thích:</strong>
                                    {opt.explanation}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {!finished && (
                  <div className="text-center pt-8 pb-16">
                    {isLastLesson ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl mb-2 max-w-[500px]">
                          <p className="text-[#0050b3] font-bold text-[15px] mb-1">
                            🏁 Bạn đã đi đến câu hỏi cuối cùng!
                          </p>
                          <p className="text-[#64748b] text-[13px]">
                            Hãy kiểm tra kỹ các câu trả lời trước khi nhấn nộp
                            bài để kết thúc lộ trình học này.
                          </p>
                        </div>
                        <button
                          onClick={handleSubmit}
                          className="bg-[#1a73e8] hover:bg-[#1557b0] text-white font-black py-4 px-12 rounded-2xl shadow-xl shadow-blue-500/25 transition-all hover:scale-105 active:scale-95 flex items-center gap-3 mx-auto text-[16px] uppercase tracking-wider"
                        >
                          {requireFace ? <ScanFace size={24} /> : <CheckCircle2 size={24} />}
                          {requireFace ? "XÁC THỰC & NỘP BÀI" : "XÁC NHẬN NỘP BÀI"}
                        </button>
                      </div>
                    ) : isCurrentLessonAnswered ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="bg-[#f6ffed] border border-[#b7eb8f] p-4 rounded-xl inline-block w-full max-w-[500px]">
                          <p className="text-[#389e0d] font-bold text-[15px] mb-1">
                            {" "}
                            Tuyệt vời! Bạn đã trả lời xong phần này.
                          </p>
                          <p className="text-[#52c41a] text-[13px]">
                            Bản nháp đã được lưu. Bạn có thể tiếp tục sang nội
                            dung mới.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            const nextLesson = lessons[currentLessonIndex + 1];
                            if (nextLesson) setCurrentLessonId(nextLesson.id);
                            window.scrollTo(0, 0);
                          }}
                          className="bg-[#52c41a] hover:bg-[#389e0d] text-white font-bold py-3 px-12 rounded-xl shadow-lg transition-colors flex items-center gap-2"
                        >
                          Bài học tiếp theo <ChevronsRight size={20} />
                        </button>
                      </div>
                    ) : (
                      <div className="bg-[#f6ffed] border border-[#b7eb8f] p-4 rounded-xl inline-block">
                        <p className="text-[#389e0d] font-bold text-[15px] mb-1">
                          Cần hoàn thành các câu hỏi trên để mở bài tiếp theo
                        </p>
                        <p className="text-[#52c41a] text-[13px]">
                          Sau khi trả lời xong, hệ thống sẽ tự động lưu và mở
                          khóa bài mới ở thanh bên.
                        </p>
                      </div>
                    )}
                    <div className="flex flex-col items-center gap-1 mt-3">
                      <p className="text-[12px] text-[#8c8c8c]">
                        Tiến độ của bạn sẽ được cộng dồn đến bài cuối cùng
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#52c41a] font-medium bg-[#f6ffed] px-2 py-0.5 rounded-full border border-[#b7eb8f]">
                        <Check size={10} strokeWidth={4} />
                        Bản nháp được đồng bộ tự động
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            </>
            )}
          </div>
        </main>

        {/* RIGHT SIDEBAR: Notes */}
        <aside className="w-[280px] border-l border-[#e8e8e8] hidden xl:flex flex-col bg-white shrink-0">
          <div className="flex border-b border-[#e8e8e8]">
            <div className="border-b-2 border-[#0050b3] text-[#0050b3] px-4 py-3.5 font-bold flex items-center gap-2 text-[15px] relative top-[1px]">
              <ChevronsRight size={18} /> Ghi chép
            </div>
          </div>
          <div className="p-5 flex-1 flex flex-col">
            <p className="text-[13px] text-gray-500 italic mb-4 leading-relaxed">
              Ghi lại những điều quan trọng trong quá trình học tập
            </p>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Nhập ghi chú của bạn..."
              className="w-full h-[200px] border border-[#d9d9d9] rounded-lg p-3 text-[14px] resize-none outline-none focus:border-[#0050b3] hover:border-[#0050b3] transition-colors"
            />
            <button className="mt-3 w-full py-2 bg-[#fb8c00] hover:bg-[#e65100] text-white rounded-lg text-[14px] font-medium transition-colors flex items-center justify-center gap-2 shadow-sm">
              <Check size={16} /> Lưu ghi chép
            </button>
          </div>

          {/* Mini tiến độ trong sidebar phải */}
          <div className="border-t p-4">
            <div className="text-[12px] font-bold text-[#a3aed1] mb-2 uppercase tracking-wide">
              Tiến độ của bạn
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="flex-1 h-3 bg-[#f0f0f0] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0050b3] to-[#1890ff] transition-all duration-700"
                  style={{ width: `${localPhanTram}%` }}
                />
              </div>
              <span className="text-[13px] font-black text-[#0050b3] shrink-0">
                {localPhanTram}%
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              {localBaiHoanThanh} / {localTongBai} bài học đã hoàn thành
            </p>
          </div>
        </aside>
      </div>
    </div>
      {/* Face Auth Modal */}
      <FaceAuthModal
        isOpen={faceModal.isOpen}
        mode="verify"
        onClose={() => setFaceModal({ isOpen: false, onVerified: null })}
        onVerified={(ok) => {
          setFaceModal({ isOpen: false, onVerified: null });
          faceModal.onVerified?.(ok);
        }}
      />
    </>
  );
};

export default QuizSession;
