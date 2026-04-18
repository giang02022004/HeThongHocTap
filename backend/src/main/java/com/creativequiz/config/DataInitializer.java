package com.creativequiz.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializer {

    /**
     * DataInitializer đã được làm rỗng hoàn toàn theo yêu cầu.
     * Hệ thống sẽ không nạp bất kỳ dữ liệu mẫu nào (kể cả user8).
     * Mọi dữ liệu phải được quản lý trực tiếp từ Cơ sở dữ liệu.
     */
    @Bean
    public CommandLineRunner initDatabase() {
        return args -> {
            System.out.println("[DataInitializer] No initialization performed. System is using existing database records only.");
        };
    }
}
