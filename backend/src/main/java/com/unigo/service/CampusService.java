package com.unigo.service;

import com.unigo.controller.ApiModels.*;
import com.unigo.model.*;
import com.unigo.repository.*;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CampusService {

  private final UserRepository users;
  private final EventRepository events;
  private final RegistrationRepository registrations;
  private final PasswordEncoder encoder;

  // Spring injects repositories and the password encoder.
  public CampusService(
    UserRepository users,
    EventRepository events,
    RegistrationRepository registrations,
    PasswordEncoder encoder
  ) {
    this.users = users;
    this.events = events;
    this.registrations = registrations;
    this.encoder = encoder;
  }

  private LocalDate today() {
    return LocalDate.now(ZoneId.of("Asia/Kolkata"));
  }

  private User user(String email) {
    return users
      .findByEmail(email)
      .orElseThrow(() ->
        new ResponseStatusException(
          HttpStatus.UNAUTHORIZED,
          "Please sign in again."
        )
      );
  }

  private User eventAdmin(String email) {
    User admin = user(email);
    if (admin.getRole() == User.Role.SUPER_ADMIN) return admin;
    if (
      admin.getRole() != User.Role.COLLEGE_ADMIN ||
      admin.getApproval() != User.Approval.APPROVED
    ) {
      throw new ResponseStatusException(
        HttpStatus.FORBIDDEN,
        "Your college admin account must be approved by the super admin first."
      );
    }
    return admin;
  }

  private void requireSuperAdmin(String email) {
    if (
      user(email).getRole() != User.Role.SUPER_ADMIN
    ) throw new ResponseStatusException(
      HttpStatus.FORBIDDEN,
      "Super admin access required."
    );
  }

  @Transactional(readOnly = true)
  public List<Account> adminRequests(String email) {
    requireSuperAdmin(email);
    return users
      .findByRoleOrderByCollegeAsc(User.Role.COLLEGE_ADMIN)
      .stream()
      .map(this::accountView)
      .toList();
  }

  @Transactional
  public Account decideAdmin(String email, Long id, ApprovalInput input) {
    requireSuperAdmin(email);
    User admin = users
      .lockById(id)
      .orElseThrow(() ->
        new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found.")
      );
    if (
      admin.getRole() != User.Role.COLLEGE_ADMIN ||
      admin.getApproval() != User.Approval.PENDING
    ) throw new ResponseStatusException(
      HttpStatus.CONFLICT,
      "This request has already been reviewed."
    );
    if (input.decision().equals("APPROVED")) admin.approve();
    else admin.reject();
    return accountView(users.saveAndFlush(admin));
  }

  private Event event(Long id) {
    return events
      .findById(id)
      .orElseThrow(() ->
        new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found.")
      );
  }

  private Event lockEvent(Long id) {
    return events
      .lockById(id)
      .orElseThrow(() ->
        new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found.")
      );
  }

  private void checkOwner(Event event, User admin) {
    if (!event.getOrganizer().getId().equals(admin.getId())) {
      throw new ResponseStatusException(
        HttpStatus.FORBIDDEN,
        "You can manage only your own events."
      );
    }
  }

  // DTOs expose only the information required by the frontend.
  private Account accountView(User u) {
    return new Account(
      u.getId(),
      u.getName(),
      u.getEmail(),
      u.getCollege(),
      u.getRole().name(),
      u.getApproval().name()
    );
  }

  private EventView eventView(Event e, User viewer) {
    Registration registration =
      viewer != null && viewer.getRole() == User.Role.STUDENT
        ? registrations
            .findByStudentIdAndEventId(viewer.getId(), e.getId())
            .orElse(null)
        : null;
    boolean joined = registration != null;
    return new EventView(
      e.getId(),
      e.getTitle(),
      e.getCategory(),
      e.getDescription(),
      e.getVenue(),
      e.getOrganizer().getCollege(),
      e.getEventDate(),
      e.getEndDate(),
      joined,
      e.getEndDate().isBefore(today()),
      e.getEventDate().isBefore(today()),
      !e.getEventDate().isAfter(today()) && !e.getEndDate().isBefore(today()),
      e.isPaid(),
      e.getFee(),
      viewer == null ? null : e.getPaymentPhone(),
      registration == null ? null : registration.getPaymentStatus().name(),
      e.getOrganizer().getId(),
      e.getCover() != null && e.getCover().startsWith("data:")
        ? "uploaded"
        : e.getCover()
    );
  }

  private RegistrationView registrationView(Registration r) {
    return new RegistrationView(
      r.getId(),
      eventView(r.getEvent(), r.getStudent()),
      r.getRegisteredAt(),
      r.getPaymentStatus().name(),
      r.getPaymentReference(),
      r.getCheckedIn(),
      r.getCertificateId(),
      r.getIssuedAt()
    );
  }

  @Transactional(readOnly = true)
  public Account account(String email) {
    return email == null ? null : accountView(user(email));
  }

  @Transactional
  public Account signup(Signup input) {
    String email = input.email().trim().toLowerCase(Locale.ROOT);
    if (input.password().getBytes(StandardCharsets.UTF_8).length > 72) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Password is too long."
      );
    }
    if (users.existsByEmail(email)) {
      throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "This email is already registered."
      );
    }
    User.Role role = User.Role.valueOf(input.role());
    if (
      role == User.Role.COLLEGE_ADMIN &&
      users.existsByAdminCollegeKey(User.collegeKey(input.college()))
    ) {
      throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "This college already has an admin or pending admin request."
      );
    }
    User newUser = new User(
      input.name().trim(),
      email,
      encoder.encode(input.password()),
      input.college().trim(),
      role
    );
    return accountView(users.saveAndFlush(newUser));
  }

  @Transactional(readOnly = true)
  public List<EventView> browse(String email) {
    User viewer = email == null ? null : user(email);
    return events
      .findAllByOrderByEventDateAsc()
      .stream()
      .map(e -> eventView(e, viewer))
      .toList();
  }

  @Transactional(readOnly = true)
  public EventView details(Long id, String email) {
    return eventView(event(id), email == null ? null : user(email));
  }

  @Transactional(readOnly = true)
  public List<EventView> ownEvents(String email) {
    User admin = eventAdmin(email);
    return events
      .findByOrganizerIdOrderByEventDateAsc(admin.getId())
      .stream()
      .map(e -> eventView(e, admin))
      .toList();
  }

  private void validateDate(LocalDate date) {
    if (date.isBefore(today())) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Select today's date or a future date."
      );
    }
  }

  private void validateDateRange(LocalDate start, LocalDate end) {
    if (end.isBefore(start)) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "End date must be on or after the start date."
      );
    }
  }

  private BigDecimal validateFee(EventInput input) {
    if ("FREE".equals(input.entryType())) return BigDecimal.ZERO;
    if (input.fee() == null || input.fee().signum() <= 0) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Enter a positive registration fee for a paid event."
      );
    }
    if (
      input.paymentPhone() == null ||
      !input.paymentPhone().matches("[6-9][0-9]{9}")
    ) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Enter a valid 10-digit Indian PhonePe payment number."
      );
    }
    return input.fee();
  }

  private String paymentPhone(EventInput input, BigDecimal fee) {
    return fee.signum() > 0 ? input.paymentPhone() : null;
  }

  @Transactional
  public EventView create(String email, EventInput input) {
    User admin = eventAdmin(email);
    validateDate(input.eventDate());
    validateDateRange(input.eventDate(), input.endDate());
    BigDecimal fee = validateFee(input);
    Event e = new Event(
      input.title().trim(),
      input.category(),
      input.description().trim(),
      input.venue().trim(),
      input.eventDate(),
      input.endDate(),
      fee,
      paymentPhone(input, fee),
      admin
    );
    cover(e, input.cover());
    return eventView(events.save(e), admin);
  }

  @Transactional
  public EventView update(String email, Long id, EventInput input) {
    User admin = eventAdmin(email);
    Event e = lockEvent(id);
    checkOwner(e, admin);
    if (
      !input.eventDate().equals(e.getEventDate()) &&
      registrations.existsByEventIdAndCheckedInIsNotNull(id)
    ) throw new ResponseStatusException(
      HttpStatus.CONFLICT,
      "The start date cannot change after check-in."
    );
    if (
      e.getEndDate().isBefore(today()) ||
      (e.getEventDate().isBefore(today()) &&
        !input.eventDate().equals(e.getEventDate()))
    ) throw new ResponseStatusException(
      HttpStatus.CONFLICT,
      "Past dates are locked."
    );
    cover(e, input.cover());
    if (!e.getEventDate().equals(input.eventDate())) {
      validateDate(input.eventDate());
    }
    validateDateRange(input.eventDate(), input.endDate());
    BigDecimal fee = validateFee(input);
    String phone = paymentPhone(input, fee);
    if (
      registrations.existsByEventId(id) &&
      (e.getFee().compareTo(fee) != 0 ||
        !Objects.equals(e.getPaymentPhone(), phone))
    ) {
      throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "Price and payment number cannot change after students register."
      );
    }
    e.update(
      input.title().trim(),
      input.category(),
      input.description().trim(),
      input.venue().trim(),
      input.eventDate(),
      input.endDate(),
      fee,
      phone
    );
    return eventView(e, admin);
  }

  @Transactional
  public void delete(String email, Long id) {
    Event e = lockEvent(id);
    checkOwner(e, eventAdmin(email));
    if (e.getEndDate().isBefore(today())) throw new ResponseStatusException(
      HttpStatus.CONFLICT,
      "Completed events are archived."
    );
    if (registrations.existsByEventId(id)) {
      throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "An event with participants cannot be deleted."
      );
    }
    events.delete(e);
  }

  @Transactional
  public RegistrationView join(String email, Long id, RegistrationInput input) {
    User student = user(email);
    Event e = lockEvent(id);
    if (e.getEventDate().isBefore(today())) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Registration closes after the event start date."
      );
    }
    Registration previous = registrations
      .findByStudentIdAndEventId(student.getId(), id)
      .orElse(null);
    if (
      previous != null &&
      previous.getPaymentStatus() != Registration.PaymentStatus.REJECTED
    ) {
      throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "You already submitted a registration for this event."
      );
    }
    String reference = null;
    if (e.isPaid()) {
      reference =
        input == null || input.paymentReference() == null
          ? ""
          : input.paymentReference().trim().toUpperCase(Locale.ROOT);
      if (!reference.matches("[A-Z0-9-]{6,40}")) {
        throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST,
          "Enter your payment transaction reference (6–40 letters, digits or hyphens)."
        );
      }
      if (registrations.existsByPaymentReference(reference)) {
        throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "That payment reference is already in use."
        );
      }
    }
    if (previous != null) {
      previous.resubmitPayment(reference);
      return registrationView(registrations.saveAndFlush(previous));
    }
    // A unique database constraint also protects against duplicate registration.
    return registrationView(
      registrations.saveAndFlush(new Registration(student, e, reference))
    );
  }

  @Transactional(readOnly = true)
  public List<RegistrationView> myRegistrations(String email) {
    return registrations
      .findByStudentIdOrderByRegisteredAtDesc(user(email).getId())
      .stream()
      .map(this::registrationView)
      .toList();
  }

  private Participant participantView(Registration r) {
    return new Participant(
      r.getId(),
      r.getStudent().getName(),
      r.getStudent().getEmail(),
      r.getStudent().getCollege(),
      r.getPaymentStatus().name(),
      r.getPaymentReference(),
      r.getCheckedIn(),
      r.getCertificateId(),
      r.getIssuedAt()
    );
  }

  @Transactional
  public Participant reviewPayment(
    String email,
    Long id,
    Long registrationId,
    PaymentReview input
  ) {
    Event e = lockEvent(id);
    checkOwner(e, eventAdmin(email));
    if (e.getEndDate().isBefore(today())) throw new ResponseStatusException(
      HttpStatus.CONFLICT,
      "Completed events are archived."
    );
    Registration r = registrations
      .lockById(registrationId)
      .orElseThrow(() ->
        new ResponseStatusException(
          HttpStatus.NOT_FOUND,
          "Registration not found."
        )
      );
    if (!r.getEvent().getId().equals(id)) throw new ResponseStatusException(
      HttpStatus.NOT_FOUND,
      "Registration not found for this event."
    );
    if (
      r.getPaymentStatus() != Registration.PaymentStatus.PENDING
    ) throw new ResponseStatusException(
      HttpStatus.CONFLICT,
      "This payment reference is not awaiting review."
    );
    // The organizer checks the actual payment externally before marking it verified.
    r.reviewPayment(Registration.PaymentStatus.valueOf(input.decision()));
    return participantView(registrations.saveAndFlush(r));
  }

  @Transactional(readOnly = true)
  public List<Participant> participants(String email, Long id) {
    checkOwner(event(id), eventAdmin(email));
    return registrations
      .findByEventIdOrderByRegisteredAtDesc(id)
      .stream()
      .map(this::participantView)
      .toList();
  }

  private void cover(Event e, String value) {
    if ("uploaded".equals(value) && e.getCover() != null) return;
    if (
      value == null ||
      value.matches(
        "Technical|Workshop|Seminar|Sports|Other|Cultural|music|code"
      )
    ) {
      e.setCover(value);
      return;
    }
    try {
      if (
        !value.matches("data:image/(png|jpeg);base64,[a-zA-Z0-9+/=]+")
      ) throw new IllegalArgumentException();
      byte[] bytes = java.util.Base64.getDecoder().decode(value.split(",")[1]);
      if (bytes.length > 2097152) throw new IllegalArgumentException();
      try (
        var in = new javax.imageio.stream.MemoryCacheImageInputStream(
          new java.io.ByteArrayInputStream(bytes)
        )
      ) {
        var reader = javax.imageio.ImageIO.getImageReaders(in).next();
        try {
          reader.setInput(in);
          if (
            !value.startsWith(
              "data:image/" +
                reader.getFormatName().toLowerCase(Locale.ROOT) +
                ";"
            ) ||
            (long) reader.getWidth(0) * reader.getHeight(0) > 16000000
          ) throw new IllegalArgumentException();
          reader.read(0);
        } finally {
          reader.dispose();
        }
      }
      e.setCover(value);
    } catch (Exception ex) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Use a valid PNG or JPEG under 2 MiB and 16 megapixels."
      );
    }
  }

  @Transactional(readOnly = true)
  public org.springframework.http.ResponseEntity<byte[]> image(Long id) {
    String value = event(id).getCover();
    if (
      value == null || !value.startsWith("data:")
    ) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    return org.springframework.http.ResponseEntity.ok()
      .contentType(
        org.springframework.http.MediaType.parseMediaType(
          value.substring(5, value.indexOf(';'))
        )
      )
      .body(java.util.Base64.getDecoder().decode(value.split(",")[1]));
  }

  @Transactional
  public Account rename(String email, String name) {
    User u = user(email);
    u.rename(name);
    return accountView(u);
  }

  public List<Account> directory(String email) {
    requireSuperAdmin(email);
    return users.findAll().stream().map(this::accountView).toList();
  }

  @Transactional(readOnly = true)
  public List<Row> records(String email) {
    User admin = eventAdmin(email);
    var rows =
      admin.getRole() == User.Role.SUPER_ADMIN
        ? registrations.findAll()
        : registrations.findByEventOrganizerId(admin.getId());
    return rows
      .stream()
      .map(r ->
        new Row(r.getEvent().getId(), r.getRegisteredAt(), participantView(r))
      )
      .toList();
  }

  public record Row(
    Long eventId,
    java.time.LocalDateTime date,
    Participant participant
  ) {}
  @Transactional
  public Account renameCollege(String email, Long id, String name) {
    requireSuperAdmin(email);
    User admin = users.lockById(id).orElseThrow(() ->
      new ResponseStatusException(HttpStatus.NOT_FOUND, "College not found."));
    if (admin.getRole() != User.Role.COLLEGE_ADMIN || admin.getApproval() != User.Approval.APPROVED)
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select an approved college.");
    String key = User.collegeKey(name);
    if (!key.equals(User.collegeKey(admin.getCollege())) && users.existsByAdminCollegeKey(key))
      throw new ResponseStatusException(HttpStatus.CONFLICT, "College name already reserved.");
    admin.renameCollege(name);
    return accountView(users.saveAndFlush(admin));
  }
}
