import React, { useState, useEffect } from 'react';
import { Modal, Button, Radio, Typography, Card, Flex, Tag, Space, Divider } from 'antd';
import { 
    RocketOutlined, ToolOutlined, SafetyOutlined, DollarOutlined, 
    HeartOutlined, StarOutlined, BookOutlined, MedicineBoxOutlined, 
    TeamOutlined, CoffeeOutlined, LaptopOutlined, MobileOutlined,
    CustomerServiceOutlined, BuildOutlined, ShopOutlined, BoxPlotOutlined
} from '@ant-design/icons';
import api from '../../api/axios';

const { Title, Text } = Typography;

const OnboardingModal = ({ visible, onComplete, user }) => {
    const [step, setStep] = useState(1);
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

    const goals = [
        { id: 'income', label: 'Tăng thu nhập & Thăng tiến', icon: <DollarOutlined /> },
        { id: 'skill', label: 'Nâng cao tay nghề chuyên môn', icon: <ToolOutlined /> },
        { id: 'safety', label: 'An toàn lao động & Sức khỏe', icon: <MedicineBoxOutlined /> },
        { id: 'life', label: 'Kỹ năng đời sống & Gia đình', icon: <HeartOutlined /> }
    ];

    const jobs = [
        { id: 'may', label: 'Công nhân May mặc' },
        { id: 'dagiai', label: 'Công nhân Da giày / Túi xách' },
        { id: 'dien', label: 'Công nhân Điện / Điện tử' },
        { id: 'cokhi', label: 'Công nhân Cơ khí / Hàn' },
        { id: 'xaydung', label: 'Công nhân Xây dựng / Gạch / Đá' },
        { id: 'thucpham', label: 'Công nhân Thực phẩm / Thủy sản' },
        { id: 'kho', label: 'Nhân viên Kho / Logistic / Vận chuyển' },
        { id: 'tudo', label: 'Lao động tự do / Kinh doanh nhỏ' },
        { id: 'khac', label: 'Lĩnh vực khác' }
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
        { id: 'tech_expert', label: 'Nâng cao trình độ Kỹ thuật chuyên sâu' },
        { id: 'digital_skills', label: 'Phát triển Kỹ năng số & AI' },
        { id: 'finance', label: 'Kỹ năng sống & Quản lý tài chính cá nhân' },
        { id: 'health', label: 'Sức khỏe lao động, Yoga & Dinh dưỡng' },
        { id: 'family', label: 'Nuôi dạy con cái & Hạnh phúc gia đình' },
        { id: 'startup', label: 'Khởi nghiệp & Bán hàng online' }
    ];

    const getDynamicList = (customString, defaultList, type) => {
        if (config && customString) {
            return customString.split(',').map(s => s.trim()).filter(s => s).map(s => {
                let icon = type === 'goal' ? <DollarOutlined /> : type === 'skill' ? <ToolOutlined /> : null;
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

            await api.put('/user/me', {
                job: currentJobs.find(j => j.id === job)?.label || job,
                goals: currentGoals.find(g => g.id === goal)?.label || goal,
                interests: interestLabels,
                skills: skillLabels,
                level: level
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
                    {[1, 2, 3, 4, 5].map(s => (
                        <div key={s} style={{ 
                            width: 40, height: 4, 
                            borderRadius: 2, 
                            backgroundColor: s <= step ? '#1890ff' : '#f0f0f0',
                            transition: 'all 0.3s'
                        }} />
                    ))}
                </div>

                {step === 1 ? (
                    <>
                        <Title level={3}>Chào mừng anh chị em!</Title>
                        <Text type="secondary">Mục tiêu học tập lớn nhất của bạn là gì?</Text>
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
                                            padding: '8px'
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
                        <Button 
                            type="primary" 
                            block 
                            size="large" 
                            disabled={!goal} 
                            onClick={() => setStep(2)}
                            style={{ marginTop: 32, borderRadius: 8, height: 45 }}
                        >
                            Tiếp theo
                        </Button>
                    </>
                ) : step === 2 ? (
                    <>
                        <Title level={3}>Nghề nghiệp hiện tại</Title>
                        <Text type="secondary">Vui lòng chọn lĩnh vực bạn đang làm việc</Text>
                        <div style={{ marginTop: 24, maxHeight: '350px', overflowY: 'auto', paddingRight: 8 }} className="custom-scrollbar">
                            <Radio.Group 
                                value={job} 
                                onChange={(e) => setJob(e.target.value)}
                                style={{ width: '100%' }}
                            >
                                <Flex vertical gap="small">
                                    {currentJobs.map(j => (
                                        <Radio.Button 
                                            key={j.id} 
                                            value={j.id} 
                                            style={{ 
                                                width: '100%', 
                                                height: 'auto', 
                                                padding: '10px 16px', 
                                                borderRadius: 8, 
                                                textAlign: 'left',
                                                marginBottom: 4
                                            }}
                                        >
                                            <Text strong={job === j.id}>{j.label}</Text>
                                        </Radio.Button>
                                    ))}
                                </Flex>
                            </Radio.Group>
                        </div>
                        <Flex style={{ marginTop: 24, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(1)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                disabled={!job} 
                                onClick={() => setStep(3)}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : step === 3 ? (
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
                            <Button type="default" onClick={() => setStep(2)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                onClick={() => setStep(4)}
                                disabled={skills.length === 0}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : step === 4 ? (
                    <>
                        <Title level={3}>Bạn quan tâm điều gì?</Title>
                        <Text type="secondary">Chúng tôi sẽ dùng thông tin này để gợi ý lộ trình phù hợp</Text>
                        <div style={{ marginTop: 24 }}>
                             <Flex wrap="wrap" gap="small" justify="center" style={{ gap: '12px' }}>
                                {currentInterests.map(i => (
                                    <Tag.CheckableTag 
                                        key={i.id}
                                        checked={interests.includes(i.id)}
                                        onChange={() => toggleInterest(i.id)}
                                        style={{ 
                                            padding: '10px 20px', 
                                            fontSize: 14, 
                                            borderRadius: 25, 
                                            border: '1px solid #d9d9d9',
                                            margin: 0,
                                            backgroundColor: interests.includes(i.id) ? '#1890ff' : 'white'
                                        }}
                                    >
                                        {i.label}
                                    </Tag.CheckableTag>
                                ))}
                             </Flex>
                        </div>
                        <Flex style={{ marginTop: 32, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(3)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
                            <Button 
                                type="primary" 
                                style={{ flex: 1, borderRadius: 8, height: 45 }}
                                size="large" 
                                onClick={() => setStep(5)}
                                disabled={interests.length === 0}
                            >
                                Tiếp theo
                            </Button>
                        </Flex>
                    </>
                ) : (
                    <>
                        <div style={{ padding: '0 10px' }}>
                            <Title level={3}>Tự đánh giá trình độ</Title>
                            <Text type="secondary">Anh/chị tự thấy mức độ am hiểu công nghệ của mình ở mức nào?</Text>
                            <div style={{ marginTop: 24 }}>
                                <Radio.Group 
                                    value={level} 
                                    onChange={(e) => setLevel(e.target.value)}
                                    style={{ width: '100%' }}
                                >
                                    <Flex vertical gap="small">
                                        <Radio.Button value="Cơ bản" style={{ height: 'auto', padding: '16px', borderRadius: 12, textAlign: 'left', marginBottom: 8 }}>
                                            <Flex align="center" gap="middle">
                                                <StarOutlined style={{ fontSize: 24, color: '#faad14' }} />
                                                <div>
                                                    <div style={{ fontWeight: 'bold', fontSize: 16 }}>Cơ bản / Mới bắt đầu</div>
                                                    <Text type="secondary">Mới bắt đầu làm quen, cần hướng dẫn chi tiết</Text>
                                                </div>
                                            </Flex>
                                        </Radio.Button>
                                        <Radio.Button value="Trung cấp" style={{ height: 'auto', padding: '16px', borderRadius: 12, textAlign: 'left', marginBottom: 8 }}>
                                            <Flex align="center" gap="middle">
                                                <StarOutlined style={{ fontSize: 24, color: '#faad14' }} /><StarOutlined style={{ fontSize: 24, color: '#faad14', marginLeft: -24 }} />
                                                <div>
                                                    <div style={{ fontWeight: 'bold', fontSize: 16 }}>Trung cấp / Khá tốt</div>
                                                    <Text type="secondary">Đã biết dùng smartphone/máy tính ổn định</Text>
                                                </div>
                                            </Flex>
                                        </Radio.Button>
                                        <Radio.Button value="Nâng cao" style={{ height: 'auto', padding: '16px', borderRadius: 12, textAlign: 'left' }}>
                                            <Flex align="center" gap="middle">
                                                <StarOutlined style={{ fontSize: 24, color: '#faad14' }} /><StarOutlined style={{ fontSize: 24, color: '#faad14', marginLeft: -24 }} /><StarOutlined style={{ fontSize: 24, color: '#faad14', marginLeft: -24 }} />
                                                <div>
                                                    <div style={{ fontWeight: 'bold', fontSize: 16 }}>Nâng cao / Chuyên gia</div>
                                                    <Text type="secondary">Thành thạo ứng dụng công nghệ & AI vào công việc</Text>
                                                </div>
                                            </Flex>
                                        </Radio.Button>
                                    </Flex>
                                </Radio.Group>
                            </div>
                        </div>
                        <Flex style={{ marginTop: 32, width: '100%' }} gap="small">
                            <Button type="default" onClick={() => setStep(4)} style={{ width: '35%', borderRadius: 8, height: 45 }}>Quay lại</Button>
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
