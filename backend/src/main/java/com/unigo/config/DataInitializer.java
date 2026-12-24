package com.unigo.config;

import com.unigo.model.*;
import com.unigo.repository.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

  private final UserRepository users;
  private final EventRepository events;
  private final PasswordEncoder encoder;

  @Value("${campus.seed-events:${campus.demo:false}}")
  private boolean seedEvents;

  @Value("${campus.demo:false}")
  private boolean demo;

  @Value("${campus.admin.email:}")
  private String email;

  @Value("${campus.admin.password:}")
  private String password;

  @Value("${campus.admin.college:}")
  private String college;

  public DataInitializer(
    UserRepository users,
    EventRepository events,
    PasswordEncoder encoder
  ) {
    this.users = users;
    this.events = events;
    this.encoder = encoder;
  }

  @org.springframework.beans.factory.annotation.Autowired
  RegistrationRepository regs;

  @org.springframework.transaction.annotation.Transactional
  @Override
  public void run(String... args) {
    if (email.isBlank() && password.isBlank() && college.isBlank()) return;
    if (
      email.isBlank() ||
      password.isBlank() ||
      college.isBlank() ||
      password.length() < 8 ||
      password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72
    ) throw new IllegalStateException(
      "Configure ADMIN_EMAIL, ADMIN_PASSWORD (8+ characters, <=72 UTF-8 bytes), and ADMIN_COLLEGE."
    );
    String normalized = email.trim().toLowerCase(Locale.ROOT);
    if (users.existsByRole(User.Role.SUPER_ADMIN)) return;
    if (users.existsByEmail(normalized)) throw new IllegalStateException(
      "The configured super admin email is already in use."
    );
    User admin = users.save(
      new User(
        "Super Admin",
        normalized,
        encoder.encode(password),
        college,
        User.Role.SUPER_ADMIN
      )
    );
    if (!seedEvents || !demo) return;
    LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
    User a = account(
      "Aditi Rao",
      "college",
      "Riverdale Institute of Technology",
      true
    );
    User b = account("Sam Joseph", "arts", "Lakeside College", true);
    account("Isha Sen", "pending", "Hillview University", false);
    User s = account("Mira Shah", "student", "Lakeside College", false);
    User t = account("Kabir Ali", "kabir", "Hillview University", false);
    User v = account(
      "Priya Roy",
      "priya",
      "Riverdale Institute of Technology",
      false
    );
    Event code = seed(
      "CodeSprint",
      "Technical",
      "Build an accessible campus app with a team of three. Bring a laptop for the afternoon mentor sessions.",
      3,
      150,
      a,
      null
    );
    Event live = seed(
      "Robotics Lab",
      "Workshop",
      "Assemble a line-following robot and race it through a maze. Kits provided.",
      0,
      0,
      a,
      null
    );
    Event past = seed(
      "Future Cities Forum",
      "Seminar",
      "A student symposium on sustainable transport and housing.",
      -6,
      200,
      a,
      null
    );
    Event fest = seed(
      "Afterglow",
      "Cultural",
      "Live bands, dance showcases and open mic performances on the lawn.",
      7,
      0,
      b,
      null
    );
    seed(
      "Hoops Invitational",
      "Sports",
      "Enter the inter-college three-on-three basketball tournament.",
      10,
      0,
      admin,
      null
    );
    seed(
      "Creative Coding",
      "Technical",
      "Design interactive visual art with JavaScript.",
      12,
      80,
      b,
      "code"
    );
    seed(
      "Student Leadership Circle",
      "Other",
      "Meet club presidents and plan your next society launch.",
      15,
      0,
      a,
      null
    );
    seed(
      "Soundcheck",
      "Cultural",
      "An evening of independent music and acoustic sets.",
      -3,
      0,
      b,
      "music"
    );
    enroll(s, past, 7, "VERIFIED", true);
    enroll(t, past, 9, "VERIFIED", true);
    enroll(s, live, 1, null, false);
    enroll(t, live, 2, null, true);
    enroll(s, code, 2, "REJECTED", false);
    enroll(t, code, 1, "PENDING", false);
    enroll(v, code, 0, "VERIFIED", false);
    enroll(s, fest, 0, null, false);
  }

  User account(String name, String key, String campus, boolean approved) {
    User u = new User(
      name,
      key + "@unigo.demo",
      encoder.encode(password),
      campus,
      approved || key.equals("pending")
        ? User.Role.COLLEGE_ADMIN
        : User.Role.STUDENT
    );
    if (approved) u.approve();
    return users.save(u);
  }

  LocalDate day(int n) {
    return LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")).plusDays(n);
  }

  Event seed(
    String title,
    String category,
    String description,
    int offset,
    int fee,
    User owner,
    String cover
  ) {
    Event e = new Event(
      title,
      category,
      description,
      category.equals("Sports")
        ? "North Court"
        : category.equals("Workshop")
          ? "Engineering Lab"
          : "Central Hall",
      day(offset),
      day(offset + 1),
      BigDecimal.valueOf(fee),
      fee == 0 ? null : "9000000000",
      owner
    );
    e.setCover(cover);
    return events.save(e);
  }

  void enroll(User s, Event e, int days, String status, boolean attended) {
    Registration r = new Registration(
      s,
      e,
      status == null ? null : "DEMO-" + s.getId() + "-" + e.getId()
    );
    r.demoTime(day(-days).atTime(8, 30), attended);
    if (status != null) r.reviewPayment(
      Registration.PaymentStatus.valueOf(status)
    );
    if (
      attended && e.getEndDate().isBefore(day(0)) && days == 7
    ) r.issueCertificate();
    regs.save(r);
  }
}
