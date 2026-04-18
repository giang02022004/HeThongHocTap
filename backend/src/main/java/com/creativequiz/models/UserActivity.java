package com.creativequiz.models;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import java.sql.Timestamp;

@Entity
@Table(name = "hoat_dong_nguoi_dung")
@Data
@NoArgsConstructor
@ToString(exclude = "user")
public class UserActivity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "loai_hoat_dong")
    private String activityType; // CLICK_COURSE, WATCH_VIDEO, TAKE_QUIZ, etc.

    @Column(name = "doi_tuong_id")
    private Long targetId; // ID của Course, Lesson, hoặc Quiz

    @Column(name = "chi_tiet", columnDefinition = "TEXT")
    private String details;

    @Column(name = "thoi_gian")
    private Timestamp timestamp;

    public UserActivity(User user, String activityType, Long targetId, String details) {
        this.user = user;
        this.activityType = activityType;
        this.targetId = targetId;
        this.details = details;
        this.timestamp = new Timestamp(System.currentTimeMillis());
    }
}
