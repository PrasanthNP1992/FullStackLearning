package com.enterprise.portal.user;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * The bridge between OUR users table and Spring Security.
 *
 * Spring Security doesn't know about app_users. Whenever it needs a user (at login, or when a
 * JWT arrives), it calls loadUserByUsername(). We read our table and hand back Spring's
 * UserDetails object: username + password hash + roles.
 */
@Service
public class AppUserDetailsService implements UserDetailsService {

    private final AppUserRepository userRepository;

    public AppUserDetailsService(AppUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        AppUser user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("No user " + username));

        return User.withUsername(user.getUsername())
                .password(user.getPasswordHash())
                .roles(user.getRole().name()) // stored by Spring as the authority "ROLE_ADMIN" / "ROLE_USER"
                .build();
    }
}
