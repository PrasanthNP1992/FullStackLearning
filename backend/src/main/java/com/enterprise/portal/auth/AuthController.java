package com.enterprise.portal.auth;

import java.util.List;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.enterprise.portal.auth.AuthDtos.LoginRequest;
import com.enterprise.portal.auth.AuthDtos.LoginResponse;
import com.enterprise.portal.auth.AuthDtos.UserDto;
import com.enterprise.portal.common.error.ResourceNotFoundException;
import com.enterprise.portal.security.JwtService;
import com.enterprise.portal.user.AppUser;
import com.enterprise.portal.user.AppUserRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final AppUserRepository userRepository;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, AppUserRepository userRepository,
                          JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    /**
     * POST /api/auth/login   { "username": "admin", "password": "Admin@123" }
     *
     *   1. authenticate(): loads the user (AppUserDetailsService) and compares the password with the
     *      BCrypt hash. Wrong username or password -> BadCredentialsException -> 401 (GlobalExceptionHandler).
     *   2. Create a signed JWT for this user.
     *   3. Send back { token, user }.
     */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        AppUser user = userRepository.findByUsername(request.username()).orElseThrow();
        String token = jwtService.generateToken(user.getUsername(), List.of(user.getRole().name()));
        return new LoginResponse(token, toDto(user));
    }

    /**
     * GET /api/auth/me  (needs a token) -> who am I?
     * @AuthenticationPrincipal = "give me the user that JwtAuthenticationFilter put into the SecurityContext".
     */
    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal UserDetails principal) {
        return userRepository.findByUsername(principal.getUsername())
                .map(AuthController::toDto)
                .orElseThrow(() -> new ResourceNotFoundException("User", null));
    }

    private static UserDto toDto(AppUser user) {
        return new UserDto(user.getId(), user.getUsername(), user.getFullName(), user.getEmail(),
                List.of(user.getRole().name()));
    }
}
