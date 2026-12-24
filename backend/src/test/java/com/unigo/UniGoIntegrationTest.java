package com.unigo;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(
  properties = {
    "spring.datasource.url=jdbc:h2:mem:approval-test;DB_CLOSE_DELAY=-1",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "campus.demo=false",
    "campus.admin.email=admin@test.example",
    "campus.admin.password=TestAdmin123!",
    "campus.admin.college=Sample College",
  }
)
@AutoConfigureMockMvc
class UniGoIntegrationTest {

  @Autowired
  MockMvc mvc;

  @Autowired
  ObjectMapper json;

  private static final String PASSWORD = "Password123!";

  private ResultActions register(
    String email,
    String role,
    String college
  ) throws Exception {
    return mvc.perform(
      post("/api/register")
        .with(csrf())
        .contentType("application/json")
        .content(
          json.writeValueAsString(
            Map.of(
              "name",
              email,
              "email",
              email,
              "password",
              PASSWORD,
              "college",
              college,
              "role",
              role
            )
          )
        )
    );
  }

  private MockHttpSession login(
    String email,
    String password,
    String role
  ) throws Exception {
    return (MockHttpSession) mvc
      .perform(
        post("/api/login")
          .with(csrf())
          .param("email", email)
          .param("password", password)
          .param("role", role)
      )
      .andExpect(status().isNoContent())
      .andReturn()
      .getRequest()
      .getSession(false);
  }

  private long userId(MockHttpSession session) throws Exception {
    return json
      .readTree(
        mvc
          .perform(get("/api/session").session(session))
          .andExpect(status().isOk())
          .andReturn()
          .getResponse()
          .getContentAsString()
      )
      .path("user")
      .path("id")
      .asLong();
  }

  @Test
  void oneAdminPerCollegeAndApprovedEventWorkflow() throws Exception {
    register("a@test.example", "COLLEGE_ADMIN", "Alpha College").andExpect(
      status().isCreated()
    );
    register(
      "duplicate@test.example",
      "COLLEGE_ADMIN",
      "  alpha   college "
    ).andExpect(status().isConflict());
    register("b@test.example", "COLLEGE_ADMIN", "Beta College").andExpect(
      status().isCreated()
    );
    register("student@test.example", "STUDENT", "Alpha College").andExpect(
      status().isCreated()
    );
    register("forged@test.example", "SUPER_ADMIN", "Fake College").andExpect(
      status().isBadRequest()
    );

    mvc
      .perform(
        post("/api/login")
          .with(csrf())
          .param("email", "student@test.example")
          .param("password", PASSWORD)
          .param("role", "COLLEGE_ADMIN")
      )
      .andExpect(status().isUnauthorized());

    MockHttpSession student = login(
      "student@test.example",
      PASSWORD,
      "STUDENT"
    );
    MockHttpSession adminA = login("a@test.example", PASSWORD, "COLLEGE_ADMIN");
    MockHttpSession adminB = login("b@test.example", PASSWORD, "COLLEGE_ADMIN");
    MockHttpSession demo = login(
      "admin@test.example",
      "TestAdmin123!",
      "SUPER_ADMIN"
    );
    mvc
      .perform(get("/api/session").session(adminA))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.user.approval").value("PENDING"));
    mvc
      .perform(get("/api/admin/events").session(adminA))
      .andExpect(status().isForbidden());
    mvc
      .perform(get("/api/review/admins").session(adminA))
      .andExpect(status().isForbidden());
    mvc
      .perform(get("/api/review/admins").session(demo))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$[0].college").value("Alpha College"));

    long a = userId(adminA),
      b = userId(adminB);
    mvc
      .perform(
        patch("/api/review/admins/" + a)
          .session(demo)
          .with(csrf())
          .contentType("application/json")
          .content("{\"decision\":\"APPROVED\"}")
      )
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.approval").value("APPROVED"));
    mvc
      .perform(
        patch("/api/review/admins/" + b)
          .session(demo)
          .with(csrf())
          .contentType("application/json")
          .content("{\"decision\":\"APPROVED\"}")
      )
      .andExpect(status().isOk());
    mvc
      .perform(get("/api/session").session(adminA))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.user.approval").value("APPROVED"));
    register(
      "duplicate2@test.example",
      "COLLEGE_ADMIN",
      "ALPHA COLLEGE"
    ).andExpect(status().isConflict());

    String date = LocalDate.now(ZoneId.of("Asia/Kolkata"))
      .plusDays(7)
      .toString();
    String endDate = LocalDate.parse(date).plusDays(2).toString();
    String event = json.writeValueAsString(
      Map.of(
        "title",
        "Java Workshop",
        "category",
        "Workshop",
        "description",
        "A practical workshop",
        "venue",
        "Lab",
        "eventDate",
        date,
        "endDate",
        endDate,
        "entryType",
        "FREE"
      )
    );
    String invalidDates = json.writeValueAsString(
      Map.of(
        "title",
        "Invalid dates",
        "category",
        "Workshop",
        "description",
        "Date validation",
        "venue",
        "Lab",
        "eventDate",
        date,
        "endDate",
        LocalDate.parse(date).minusDays(1).toString(),
        "entryType",
        "FREE"
      )
    );
    mvc
      .perform(
        post("/api/admin/events")
          .session(adminA)
          .with(csrf())
          .contentType("application/json")
          .content(invalidDates)
      )
      .andExpect(status().isBadRequest());
    var created = mvc
      .perform(
        post("/api/admin/events")
          .session(adminA)
          .with(csrf())
          .contentType("application/json")
          .content(event)
      )
      .andExpect(status().isCreated())
      .andReturn();
    long id = json
      .readTree(created.getResponse().getContentAsString())
      .get("id")
      .asLong();
    mvc
      .perform(get("/api/events/" + id))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.college").value("Alpha College"))
      .andExpect(jsonPath("$.eventDate").value(date))
      .andExpect(jsonPath("$.endDate").value(endDate));
    mvc
      .perform(
        put("/api/admin/events/" + id)
          .session(adminB)
          .with(csrf())
          .contentType("application/json")
          .content(event)
      )
      .andExpect(status().isForbidden());
    mvc
      .perform(
        post("/api/student/events/" + id + "/register")
          .session(student)
          .with(csrf())
      )
      .andExpect(status().isCreated());
    mvc
      .perform(
        post("/api/student/events/" + id + "/register")
          .session(student)
          .with(csrf())
      )
      .andExpect(status().isConflict());
    mvc
      .perform(get("/api/admin/events/" + id + "/participants").session(adminA))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$[0].email").value("student@test.example"));
    mvc
      .perform(get("/api/admin/events/" + id + "/participants").session(adminB))
      .andExpect(status().isForbidden());

    String paidEvent = json.writeValueAsString(
      Map.of(
        "title",
        "Paid Workshop",
        "category",
        "Workshop",
        "description",
        "A practical paid workshop",
        "venue",
        "Lab",
        "eventDate",
        date,
        "endDate",
        endDate,
        "entryType",
        "PAID",
        "fee",
        150,
        "paymentPhone",
        "6000000000"
      )
    );
    String invalidFee = paidEvent.replace("\"fee\":150", "\"fee\":0");
    mvc
      .perform(
        post("/api/admin/events")
          .session(adminA)
          .with(csrf())
          .contentType("application/json")
          .content(invalidFee)
      )
      .andExpect(status().isBadRequest());
    var paidCreated = mvc
      .perform(
        post("/api/admin/events")
          .session(adminA)
          .with(csrf())
          .contentType("application/json")
          .content(paidEvent)
      )
      .andExpect(status().isCreated())
      .andExpect(jsonPath("$.paid").value(true))
      .andExpect(jsonPath("$.fee").value(150))
      .andReturn();
    long paidId = json
      .readTree(paidCreated.getResponse().getContentAsString())
      .get("id")
      .asLong();
    mvc
      .perform(get("/api/events/" + paidId))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.paymentPhone").doesNotExist());
    mvc
      .perform(get("/api/events/" + paidId).session(student))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.paymentPhone").value("6000000000"));
    mvc
      .perform(
        post("/api/student/events/" + paidId + "/register")
          .session(student)
          .with(csrf())
      )
      .andExpect(status().isBadRequest());
    var submitted = mvc
      .perform(
        post("/api/student/events/" + paidId + "/register")
          .session(student)
          .with(csrf())
          .contentType("application/json")
          .content("{\"paymentReference\":\"TESTREF12345\"}")
      )
      .andExpect(status().isCreated())
      .andExpect(jsonPath("$.paymentStatus").value("PENDING"))
      .andReturn();
    long registrationId = json
      .readTree(submitted.getResponse().getContentAsString())
      .get("id")
      .asLong();
    String reviewUrl =
      "/api/admin/events/" +
      paidId +
      "/participants/" +
      registrationId +
      "/payment";
    mvc
      .perform(
        patch(reviewUrl)
          .session(adminB)
          .with(csrf())
          .contentType("application/json")
          .content("{\"decision\":\"VERIFIED\"}")
      )
      .andExpect(status().isForbidden());
    mvc
      .perform(
        patch(reviewUrl)
          .session(adminA)
          .with(csrf())
          .contentType("application/json")
          .content("{\"decision\":\"VERIFIED\"}")
      )
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.paymentStatus").value("VERIFIED"));
    mvc
      .perform(get("/api/events/" + paidId).session(student))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.registrationStatus").value("VERIFIED"));

    register("c@test.example", "COLLEGE_ADMIN", "Gamma College").andExpect(
      status().isCreated()
    );
    MockHttpSession c = login("c@test.example", PASSWORD, "COLLEGE_ADMIN");
    mvc
      .perform(
        patch("/api/review/admins/" + userId(c))
          .session(demo)
          .with(csrf())
          .contentType("application/json")
          .content("{\"decision\":\"REJECTED\"}")
      )
      .andExpect(status().isOk());
    mvc
      .perform(get("/api/admin/events").session(c))
      .andExpect(status().isForbidden());
    register(
      "replacement@test.example",
      "COLLEGE_ADMIN",
      "Gamma College"
    ).andExpect(status().isCreated());
  }
}
