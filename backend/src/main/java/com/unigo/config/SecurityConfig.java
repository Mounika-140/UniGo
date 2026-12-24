package com.unigo.config;

import com.unigo.model.User;
import com.unigo.repository.UserRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class SecurityConfig {

  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  // Validate the selected role on the server, not just in the frontend.
  @Bean
  AuthenticationProvider roleAuthentication(
    UserRepository repository,
    PasswordEncoder encoder
  ) {
    final String dummyHash = encoder.encode("not-an-account-password");
    return new AuthenticationProvider() {
      @Override
      public Authentication authenticate(Authentication authentication) {
        String email = authentication.getName().trim().toLowerCase(Locale.ROOT);
        String password = String.valueOf(authentication.getCredentials());
        User user = repository.findByEmail(email).orElse(null);
        String hash = user == null ? dummyHash : user.getPassword();
        boolean matches =
          password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <=
            72 &&
          encoder.matches(password, hash);
        if (
          user == null ||
          !matches ||
          !user.getRole().name().equals(authentication.getDetails())
        ) throw new BadCredentialsException(
          "Incorrect email, password or selected role"
        );
        return UsernamePasswordAuthenticationToken.authenticated(
          user.getEmail(),
          null,
          List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
      }

      @Override
      public boolean supports(Class<?> type) {
        return UsernamePasswordAuthenticationToken.class.isAssignableFrom(type);
      }
    };
  }

  @Bean
  SecurityFilterChain security(
    HttpSecurity http,
    AuthenticationProvider roleAuthentication
  ) throws Exception {
    return http
      .authenticationProvider(roleAuthentication)
      .authorizeHttpRequests(auth ->
        auth
          .requestMatchers("/", "/error")
          .permitAll()
          .requestMatchers(
            org.springframework.http.HttpMethod.GET,
            "/index.html",
            "/images/**",
            "/assets/**",
            "/favicon.ico"
          )
          .permitAll()
          .requestMatchers(
            org.springframework.http.HttpMethod.HEAD,
            "/index.html",
            "/images/**",
            "/assets/**",
            "/favicon.ico"
          )
          .permitAll()
          .requestMatchers(
            "/api/session",
            "/api/register",
            "/api/events",
            "/api/login"
          )
          .permitAll()
          .requestMatchers(
            org.springframework.http.HttpMethod.GET,
            "/api/events/**",
            "/api/verify/**",
            "/api/health",
            "/api/stats"
          )
          .permitAll()
          .requestMatchers("/api/review/**")
          .hasRole("SUPER_ADMIN")
          .requestMatchers("/api/admin/**")
          .hasAnyRole("COLLEGE_ADMIN", "SUPER_ADMIN")
          .requestMatchers("/api/student/**")
          .hasRole("STUDENT")
          .anyRequest()
          .authenticated()
      )
      .formLogin(form ->
        form
          .loginPage("/")
          .loginProcessingUrl("/api/login")
          .usernameParameter("email")
          .authenticationDetailsSource(request -> request.getParameter("role"))
          .successHandler((req, res, auth) -> res.setStatus(204))
          .failureHandler((req, res, ex) ->
            res.sendError(401, "Incorrect email, password or selected role")
          )
          .permitAll()
      )
      .logout(logout ->
        logout
          .logoutUrl("/api/logout")
          .logoutSuccessHandler((req, res, auth) -> res.setStatus(204))
      )
      .exceptionHandling(ex ->
        ex.authenticationEntryPoint(
          new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)
        )
      )
      .build();
  }
}
