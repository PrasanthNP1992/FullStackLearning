package com.enterprise.portal.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    /**
     * Spring writes the SQL just from the METHOD NAME ("derived query"):
     *   findByUsername -> SELECT * FROM app_users WHERE username = ?
     */
    Optional<AppUser> findByUsername(String username);
}
