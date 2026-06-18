import React, { useState, useEffect } from 'react';
import { Modal, Button, Card, Flex, Typography } from 'antd';
import { 
    RocketOutlined, ToolOutlined, SafetyOutlined, DollarOutlined, 
    HeartOutlined, StarOutlined, BookOutlined, MedicineBoxOutlined, 
    TeamOutlined, CoffeeOutlined, LaptopOutlined, MobileOutlined,
    CustomerServiceOutlined, BuildOutlined, ShopOutlined, BoxPlotOutlined,
    UserOutlined
} from '@ant-design/icons';
import api from '../../api/axios';

const { Title, Text } = Typography;

const OnboardingModal = ({ visible, onComplete, user }) => {
    const [step, setStep] = useState(1);
    const [ageGroup, setAgeGroup] = useState('');
    const [goal, setGoal] = useState('');
    const [job, setJob] = useState('');
    const [skills, setSkills] = useState([]);
    const [interests, setInterests] = useState([]);
    const [level, setLevel] = useState('Cơ bản');
    const [loading, setLoading] = useState(false);
    const [config, setConfig] = useState(null);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const res = await api.get('/company/onboarding-config');
                if (res.data && Object.keys(res.data).length > 0) {
                    setConfig(res.data);
                }
            } catch (err) {
                console.error("No custom config or error", err);
            }
        };
        fetchConfig();
    }, []);

    const ageGroups = [
        { id: 'under_25', label: 'Dưới 25 tuổi', desc: 'Trẻ trung, mong muốn phát triển nhanh kỹ năng số và công nghệ', icon: <RocketOutlined /> },
        { id: '25_40', label: '25 - 40 tuổi', desc: 'Tập trung phát triển sự nghiệp, kỹ năng sống và tài chính gia đình', icon: <TeamOutlined /> },
        { id: 'above_40', label: 'Trên 40 tuổi', desc: 'Nhiều kinh nghiệm, ưu tiên sức khỏe lao động và công việc ổn định', icon: <CoffeeOutlined /> }
    ];

    const goals = [
        { id: 'income', label: 'Tăng thu nhập & Thăng tiến', icon: <DollarOutlined /> },
        { id: 'skill', label: 'Nâng cao tay nghề chuyên môn', icon: <ToolOutlined /> },
        { id: 'safety', label: 'An toàn lao động & Sức khỏe', icon: <MedicineBoxOutlined /> },
        { id: 'life', label: 'Kỹ năng đời sống & Gia đình', icon: <HeartOutlined /> }
    ];

    const jobs = [
        { id: 'may', label: 'Công nhân May mặc', icon: <ToolOutlined /> },
        { id: 'dagiai', label: 'Công nhân Da giày / Túi xách', icon: <ShopOutlined /> },
        { id: 'dien', label: 'Công nhân Điện / Điện tử', icon: <LaptopOutlined /> },
        { id: 'cokhi', label: 'Công nhân Cơ khí / Hàn', icon: <BuildOutlined /> },
        { id: 'xaydung', label: 'Công nhân Xây dựng / Gạch / Đá', icon: <BuildOutlined /> },
        { id: 'thucpham', label: 'Công nhân Thực phẩm / Thủy sản', icon: <ShopOutlined /> },
        { id: 'kho', label: 'Nhân viên Kho / Logistic / Vận chuyển', icon: <BoxPlotOutlined /> },
        { id: 'tudo', label: 'Lao động tự do / Kinh doanh nhỏ', icon: <UserOutlined /> },
        { id: 'khac', label: 'Lĩnh vực khác', icon: <StarOutlined /> }
    ];

    const skillList = [
        { id: 'smartphone', label: 'Smartphone (Zalo, YouTube, Search)', icon: <MobileOutlined /> },
        { id: 'office', label: 'Tin học văn phòng (Word, Excel)', icon: <LaptopOutlined /> },
        { id: 'comm', label: 'Giao tiếp & Lắng nghe', icon: <CustomerServiceOutlined /> },
        { id: 'teamwork', label: 'Làm việc nhóm (Teamwork)', icon: <TeamOutlined /> },
        { id: 'maintenance', label: 'Sửa chữa / Bảo trì máy móc', icon: <BuildOutlined /> },
        { id: 'english', label: 'Tiếng Anh giao tiếp cơ bản', icon: <BookOutlined /> },
        { id: 'forklift', label: 'Lái xe nâng / Vận hành máy', icon: <BoxPlotOutlined /> },
        { id: 'firstaid', label: 'Sơ cứu & An toàn lao động', icon: <SafetyOutlined /> },
        { id: 'time', label: 'Quản lý thời gian & Công việc', icon: <CoffeeOutlined /> }
    ];

    const interestList = [
        { id: 'tech_expert', label: 'Nâng cao trình độ Kỹ thuật chuyên sâu', icon: <ToolOutlined /> },
        { id: 'digital_skills', label: 'Phát triển Kỹ năng số & AI', icon: <LaptopOutlined /> },
        { id: 'finance', label: 'Kỹ năng sống & Quản lý tài chính cá nhân', icon: <DollarOutlined /> },
        { id: 'health', label: 'Sức khỏe lao động, Yoga & Dinh dưỡng', icon: <MedicineBoxOutlined /> },
        { id: 'family', label: 'Nuôi dạy con cái & Hạnh phúc gia đình', icon: <HeartOutlined /> },
        { id: 'startup', label: 'Khởi nghiệp & Bán hàng online', icon: <ShopOutlined /> }
    ];

    const getDynamicList = (customString, defaultList, type) => {
        if (config && customString) {
            return customString.split(',').map(s => s.trim()).filter(s => s).map(s => {
                let icon = type === 'goal' ? <DollarOutlined /> : type === 'skill' ? <ToolOutlined /> : type === 'interest' ? <StarOutlined /> : <UserOutlined />;
                return { id: s, label: s, icon };
            });
        }
        return defaultList;
    };

    const currentGoals = getDynamicList(config?.customGoals, goals, 'goal');
    const currentJobs = getDynamicList(config?.customJobs, jobs, 'job');
    const currentSkills = getDynamicList(config?.customSkills, skillList, 'skill');
    const currentInterests = getDynamicList(config?.customInterests, interestList, 'interest');

    const toggleSkill = (id) => {
        if (skills.includes(id)) {
            setSkills(skills.filter(item => item !== id));
        } else {
            setSkills([...skills, id]);
        }
    };

    const toggleInterest = (id) => {
        if (interests.includes(id)) {
            setInterests(interests.filter(item => item !== id));
        } else {
            setInterests([...interests, id]);
        }
    };

    const handleFinish = async () => {
        setLoading(true);
        try {
            const interestLabels = currentInterests
                .filter(i => interests.includes(i.id))
                .map(i => i.label)
                .join(', ');

            const skillLabels = currentSkills
                .filter(s => skills.includes(s.id))
                .map(s => s.label)
                .join(', ');

            const ageLabel = ageGroups.find(a => a.id === ageGroup)?.label || ageGroup;
            const jobLabel = currentJobs.find(j => j.id === job)?.label || job;
            const goalLabel = currentGoals.find(g => g.id === goal)?.label || goal;

            await api.put('/user/me', {
                job: jobLabel,
                goals: goalLabel,
                interests: interestLabels,
                skills: skillLabels,
                level: level,
                ageGroup: ageLabel
            });
            onComplete();
        } catch (err) {
            console.error('Failed to update profile during onboarding', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            open={visible}
            footer={null}
            closable={false}
            centered
            width={650}
            styles={{ body: { padding: '32px 24px' } }}
        >
            <div style={{ textAlign: 'center' }}>
                <RocketOutlined style={{ fontSize: 48, color: '#1890ff', marginBottom: 16 }} />
                
                {/* Progress Indicators */}
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 24 }}>
                    {[1, 2, 3, 4, 5, 6].map(s => (
                        <div key={s} style={{ 
                            width: 35, height: 4, 
                            borderRadius: 2, 
                            backgroundColor: s <= step ? '#1890ff' : '#f0f0f0',
                            transition: 'all 0.3s'
                        }} />
                    ))}
                </div>

                {step === 1 ? (
                    <>
                        <Title level={3}>Chào mừng bạn đến với Nền tảng học tập!</Title>
                        <Text type="secondary">Vui lòng chọn nhóm tuổi của bạn</Text>
                        <div style={{ marginTop: 24 }}>
                            <Flex vertical gap="small">
                                {ageGroups.map(a => (
                                    <Card 
                                        key={a.id}
                                        hoverable 
                                        size="small"
                                        onClick={() => setAgeGroup(a.id)}
                                        style={{ 
                                            textAlign: 'left', 
                                            borderColor: ageGroup === a.id ? '#1890ff' : '#f0f0f0',
                                            background: ageGroup === a.id ? '#f0f7ff' : '#fff',
                                            padding: '8px 16px',
                                            borderRadius: 12
                                        }}
                                    >
                                        <Flex align="center" gap="middle">
                                            <span style={{ fontSize: 24, color: '#1890ff' }}>{a.icon}</span>
                                            <div>
                                                <div style={{ fontWeight: 'bold', fontSize: 15 }}>{a.label}</div>
                                                <Text type="secondary" style={{ fontSize: 12 }}>{a.desc}</Text>
                                            </div>
                                        </Flex>
                                    </Card>
                                ))}
                            </Flex>
                        </div>
                        <Button 
                            type="primary" 
                            block 
                            size="large" 
                            disabled={!ageGroup} 
                            onClick={() => setStep(2)}
                            style={{ marginTop: 32, borderRadius: 8, height: 45 }}
                        >
                            Tiếp theo
                        </Button>
                    </>
                ) : step === 2 ? (
                    <>
                        <Title level={3}>Mục tiêu học tập lớn nhất của bạn là gì?</Title>
                        <Text type="secondary">Chọn mục tiêu để hệ thống cá nhân hóa gợi ý</Text>
                        <div style={{ marginTop: 24 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                {currentGoals.map(g => (
                                    <Card 
                                        key={g.id}
                                        hoverable 
                                        size="small"
                                        onClick={() => setGoal(g.id)}
                                        style={{ 
                                            textAlign: 'left', 
                                            borderColor: goal === g.id ? '#1890ff' : '#f0f0f0',
                                            background: goal === g.id ? '#f0f7ff' : '#fff',
                                            padding: '8px',
                                            borderRadius: 12
                                        }}
                                    >
                                        <Flex vertical align="center" gap="small">
                                            <span style={{ fontSize: 28, color: '#1890ff' }}>{g.icon}</span>
                                            <Text strong style={{ textAlign: 'center', fontSize: 13 }}>{g.label}</Text>
                                        </Flex>
                                    </Card>
                                ))}
                            </div>
                        </div>
                        <Flex style={{ marginTop: 32, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(1)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                disabled={!goal} 
                                onClick={() => setStep(3)}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : step === 3 ? (
                    <>
                        <Title level={3}>Nghề nghiệp / Lĩnh vực công việc</Title>
                        <Text type="secondary">Chọn lĩnh vực bạn đang làm việc để AI định hướng khóa học tốt hơn</Text>
                        <div style={{ marginTop: 24, maxHeight: '320px', overflowY: 'auto', paddingRight: 8 }} className="custom-scrollbar">
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                {currentJobs.map(j => (
                                    <Card 
                                        key={j.id}
                                        hoverable 
                                        size="small"
                                        onClick={() => setJob(j.id)}
                                        style={{ 
                                            textAlign: 'left', 
                                            borderColor: job === j.id ? '#1890ff' : '#f0f0f0',
                                            background: job === j.id ? '#f0f7ff' : '#fff',
                                            borderRadius: 10,
                                            padding: '8px'
                                        }}
                                    >
                                        <Flex align="center" gap="small" style={{ minHeight: '34px' }}>
                                            <span style={{ fontSize: 18, color: '#1890ff' }}>{j.icon}</span>
                                            <Text strong style={{ fontSize: 12 }}>{j.label}</Text>
                                        </Flex>
                                    </Card>
                                ))}
                            </div>
                        </div>
                        <Flex style={{ marginTop: 24, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(2)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                disabled={!job} 
                                onClick={() => setStep(4)}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : step === 4 ? (
                    <>
                        <Title level={3}>Kỹ năng sẵn có</Title>
                        <Text type="secondary">Bạn đã thuần thục những kỹ năng nào? (Chọn nhiều mục)</Text>
                        <div style={{ marginTop: 24 }}>
                             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                {currentSkills.map(s => (
                                    <div 
                                        key={s.id}
                                        onClick={() => toggleSkill(s.id)}
                                        style={{ 
                                            padding: '12px', 
                                            borderRadius: 12, 
                                            border: '1px solid',
                                            borderColor: skills.includes(s.id) ? '#1890ff' : '#e8e8e8',
                                            background: skills.includes(s.id) ? '#f0f7ff' : '#fff',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 10,
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        <span style={{ fontSize: 18, color: skills.includes(s.id) ? '#1890ff' : '#8c8c8c' }}>{s.icon}</span>
                                        <Text style={{ fontSize: 13, textAlign: 'left' }} strong={skills.includes(s.id)}>{s.label}</Text>
                                    </div>
                                ))}
                             </div>
                        </div>
                        <Flex style={{ marginTop: 32, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(3)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                onClick={() => setStep(5)}
                                disabled={skills.length === 0}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : step === 5 ? (
                    <>
                        <Title level={3}>Bạn quan tâm điều gì nhất?</Title>
                        <Text type="secondary">Chọn các chủ đề khiến bạn thấy hứng thú học hỏi (Chọn nhiều mục)</Text>
                        <div style={{ marginTop: 24 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                {currentInterests.map(i => (
                                    <div 
                                        key={i.id}
                                        onClick={() => toggleInterest(i.id)}
                                        style={{ 
                                            padding: '14px 12px', 
                                            borderRadius: 12, 
                                            border: '1px solid',
                                            borderColor: interests.includes(i.id) ? '#1890ff' : '#e8e8e8',
                                            background: interests.includes(i.id) ? '#f0f7ff' : '#fff',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 10,
                                            transition: 'all 0.2s',
                                            textAlign: 'left'
                                        }}
                                    >
                                        <span style={{ fontSize: 20, color: interests.includes(i.id) ? '#1890ff' : '#8c8c8c' }}>{i.icon}</span>
                                        <Text style={{ fontSize: 12.5 }} strong={interests.includes(i.id)}>{i.label}</Text>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <Flex style={{ marginTop: 32, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(4)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                onClick={() => setStep(6)}
                                disabled={interests.length === 0}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : (
                    <>
                        <div style={{ padding: '0 10px' }}>
                            <Title level={3}>Tự đánh giá trình độ hiện tại</Title>
                            <Text type="secondary">Anh/chị tự thấy mức độ am hiểu công nghệ của mình ở mức nào?</Text>
                            <div style={{ marginTop: 24 }}>
                                <Flex vertical gap="small">
                                    <Card 
                                        hoverable 
                                        size="small"
                                        onClick={() => setLevel("Cơ bản")}
                                        style={{ 
                                            textAlign: 'left', 
                                            borderColor: level === "Cơ bản" ? '#1890ff' : '#f0f0f0',
                                            background: level === "Cơ bản" ? '#f0f7ff' : '#fff',
                                            padding: '10px 16px',
                                            borderRadius: 12
                                        }}
                                    >
                                        <Flex align="center" gap="middle">
                                            <StarOutlined style={{ fontSize: 24, color: '#faad14' }} />
                                            <div>
                                                <div style={{ fontWeight: 'bold', fontSize: 16 }}>Cơ bản / Mới bắt đầu</div>
                                                <Text type="secondary" style={{ fontSize: 12 }}>Mới bắt đầu làm quen, cần hướng dẫn chi tiết từng bước</Text>
                                            </div>
                                        </Flex>
                                    </Card>
                                    <Card 
                                        hoverable 
                                        size="small"
                                        onClick={() => setLevel("Trung cấp")}
                                        style={{ 
                                            textAlign: 'left', 
                                            borderColor: level === "Trung cấp" ? '#1890ff' : '#f0f0f0',
                                            background: level === "Trung cấp" ? '#f0f7ff' : '#fff',
                                            padding: '10px 16px',
                                            borderRadius: 12
                                        }}
                                    >
                                        <Flex align="center" gap="middle">
                                            <Flex gap={2}>
                                                <StarOutlined style={{ fontSize: 22, color: '#faad14' }} />
                                                <StarOutlined style={{ fontSize: 22, color: '#faad14' }} />
                                            </Flex>
                                            <div>
                                                <div style={{ fontWeight: 'bold', fontSize: 16 }}>Trung cấp / Khá tốt</div>
                                                <Text type="secondary" style={{ fontSize: 12 }}>Đã biết sử dụng các phần mềm, Zalo, ứng dụng cơ bản</Text>
                                            </div>
                                        </Flex>
                                    </Card>
                                    <Card 
                                        hoverable 
                                        size="small"
                                        onClick={() => setLevel("Nâng cao")}
                                        style={{ 
                                            textAlign: 'left', 
                                            borderColor: level === "Nâng cao" ? '#1890ff' : '#f0f0f0',
                                            background: level === "Nâng cao" ? '#f0f7ff' : '#fff',
                                            padding: '10px 16px',
                                            borderRadius: 12
                                        }}
                                    >
                                        <Flex align="center" gap="middle">
                                            <Flex gap={2}>
                                                <StarOutlined style={{ fontSize: 20, color: '#faad14' }} />
                                                <StarOutlined style={{ fontSize: 20, color: '#faad14' }} />
                                                <StarOutlined style={{ fontSize: 20, color: '#faad14' }} />
                                            </Flex>
                                            <div>
                                                <div style={{ fontWeight: 'bold', fontSize: 16 }}>Nâng cao / Chuyên gia</div>
                                                <Text type="secondary" style={{ fontSize: 12 }}>Thành thạo công nghệ, tự tin ứng dụng AI vào học tập & làm việc</Text>
                                            </div>
                                        </Flex>
                                    </Card>
                                </Flex>
                            </div>
                        </div>
                        <Flex style={{ marginTop: 32, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(5)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                loading={loading}
                                onClick={handleFinish}
                            >
                                Hoàn tất & Khám phá ngay
                            </Button>
                        </Flex>
                    </>
                )}
            </div>
            
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #d9d9d9;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #bfbfbf;
                }
            `}</style>
        </Modal>
    );
};

export default OnboardingModal;
