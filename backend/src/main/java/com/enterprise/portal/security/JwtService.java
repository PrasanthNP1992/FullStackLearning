package com.enterprise.portal.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.List;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

/**
 * Creates and checks JWT tokens.
 *
 * A JWT has 3 parts separated by dots:  HEADER . PAYLOAD . SIGNATURE
 *   payload   = { "sub": "admin", "roles": ["ADMIN"], "iat": 1764400000, "exp": 1764428800 }
 *   signature = made with our SECRET key. If anyone changes the payload, the signature no longer
 *               matches, so a fake or edited token is rejected.
 * The payload is only encoded (readable by anyone), NOT encrypted — never put passwords in it.
 */
@Service
public class JwtService {

    private final SecretKey key;
    private final Duration expiration;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.expiration-minutes}") long expirationMinutes) {
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        this.expiration = Duration.ofMinutes(expirationMinutes);
    }

    /** Called at login: builds a signed token for this user. */
    public String generateToken(String username, List<String> roles) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(username)                             // "sub": who this token belongs to
                .claim("roles", roles)                         // extra info we want to carry
                .issuedAt(Date.from(now))                      // "iat": created at
                .expiration(Date.from(now.plus(expiration)))   // "exp": invalid after this time
                .signWith(key)                                 // HMAC-SHA512 signature with our secret
                .compact();
    }

    /**
     * Called on every request: checks the signature and expiry, then returns the username.
     * Throws JwtException if the token is fake, edited, or expired.
     */
    public String extractUsername(String token) throws JwtException {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }
}
