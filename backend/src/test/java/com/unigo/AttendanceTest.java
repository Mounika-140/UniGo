package com.unigo;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.unigo.controller.AdvancedController;
import com.unigo.model.*;
import com.unigo.repository.*;
import java.math.BigDecimal;
import java.time.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
  properties = {
    "spring.datasource.url=jdbc:h2:mem:passes",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "campus.demo=false",
    "campus.admin.email=admin@test.example",
    "campus.admin.password=TestAdmin123!",
    "campus.admin.college=Sample College",
  }
)
@AutoConfigureMockMvc
@Transactional
class AttendanceTest {

  @Autowired
  MockMvc mvc;

  @Autowired
  UserRepository users;

  @Autowired
  EventRepository events;

  @Autowired
  RegistrationRepository registrations;

  @Autowired
  AdvancedController job;

  LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));

  Registration fixture(int offset, boolean paid) {
    User admin = users.findByEmail("admin@test.example").orElseThrow();
    User student = users.save(
      new User(
        "Asha",
        "asha@test.example",
        "unused",
        "University",
        User.Role.STUDENT
      )
    );
    Event event = events.save(
      new Event(
        "Physics",
        "Seminar",
        "Relativity",
        "Hall",
        today.plusDays(offset),
        today.plusDays(offset),
        paid ? BigDecimal.TEN : BigDecimal.ZERO,
        paid ? "9000000000" : null,
        admin
      )
    );
    return registrations.saveAndFlush(
      new Registration(student, event, paid ? "TEST123" : null)
    );
  }

  @Test
  void onlyConfirmedPassChecksInOnce() throws Exception {
    var r = fixture(0, true);
    assertNull(r.getPassId());
    r.reviewPayment(Registration.PaymentStatus.VERIFIED);
    assertNotNull(r.getPassId());
    var path = "/api/admin/checkin/" + r.getEvent().getId();
    var admin = user("admin@test.example").roles("SUPER_ADMIN");
    String body = "{\"passId\":\"" + r.getPassId() + "\"}";
    mvc
      .perform(
        post(path).with(admin).contentType("application/json").content(body)
      )
      .andExpect(status().isForbidden());
    mvc
      .perform(
        post(path)
          .with(admin)
          .with(csrf())
          .contentType("application/json")
          .content(body)
      )
      .andExpect(status().isOk());
    mvc
      .perform(
        post(path)
          .with(admin)
          .with(csrf())
          .contentType("application/json")
          .content(body)
      )
      .andExpect(status().isConflict());
    job.issueEligible();
    assertNull(r.getCertificateId());
    mvc
      .perform(
        get("/api/student/pass/" + r.getId() + "/ticket").with(
          user("asha@test.example").roles("STUDENT")
        )
      )
      .andExpect(status().isOk())
      .andExpect(content().contentType("application/pdf"));
  }

  @Test
  void unattendedCannotEarnCertificate() throws Exception {
    var r = fixture(-1, false);
    job.issueEligible();
    assertNull(r.getCertificateId());
    mvc
      .perform(
        post("/api/admin/issue/" + r.getId())
          .with(user("admin@test.example").roles("SUPER_ADMIN"))
          .with(csrf())
      )
      .andExpect(status().isBadRequest());
  }

  @Test
  void automaticAndManualIssueAreIdempotent() throws Exception {
    var r = fixture(-2, false);
    r.demoTime(today.minusDays(4).atStartOfDay(), true);
    job.issueEligible();
    String id = r.getCertificateId();
    assertNotNull(id);
    job.issueEligible();
    mvc
      .perform(
        post("/api/admin/issue/" + r.getId())
          .with(user("admin@test.example").roles("SUPER_ADMIN"))
          .with(csrf())
      )
      .andExpect(status().isOk());
    assertEquals(id, r.getCertificateId());
    mvc
      .perform(get("/api/verify/" + id))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.student").value("Asha"))
      .andExpect(jsonPath("$.email").doesNotExist());
    mvc
      .perform(
        get("/api/student/certificate/" + r.getId()).with(
          user("asha@test.example").roles("STUDENT")
        )
      )
      .andExpect(status().isOk())
      .andExpect(content().contentType("application/pdf"));
  }
}
