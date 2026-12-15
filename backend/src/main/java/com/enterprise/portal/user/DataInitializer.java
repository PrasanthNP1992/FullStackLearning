package com.enterprise.portal.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.enterprise.portal.user.AppUser.Role;

/**
 * CommandLineRunner = code that runs ONCE, right after the app has started.
 *
 * If the app_users table is empty, it creates two starter users so you can log in.
 * Their passwords are hashed with BCrypt before saving — the database never sees "Admin@123".
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin.username}") private String adminUsername;
    @Value("${app.seed.admin.password}") private String adminPassword;
    @Value("${app.seed.viewer.username}") private String viewerUsername;
    @Value("${app.seed.viewer.password}") private String viewerPassword;

    public DataInitializer(AppUserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return; // users already exist — never overwrite them
        }

        userRepository.save(new AppUser(adminUsername, passwordEncoder.encode(adminPassword),
                "Admin User", "admin@company.com", Role.ADMIN));
        userRepository.save(new AppUser(viewerUsername, passwordEncoder.encode(viewerPassword),
                "Viewer User", "viewer@company.com", Role.USER));

        log.info("Created starter users '{}' (ADMIN) and '{}' (USER)", adminUsername, viewerUsername);
    }
}
