package com.unigo.controller;

import com.google.zxing.*;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.qrcode.QRCodeWriter;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import com.unigo.model.*;
import com.unigo.repository.*;
import java.io.*;
import java.security.Principal;
import java.time.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AdvancedController {

  private final RegistrationRepository regs;
  private final UserRepository users;
  private final EventRepository events;

  public AdvancedController(
    RegistrationRepository r,
    UserRepository u,
    EventRepository e
  ) {
    regs = r;
    users = u;
    events = e;
  }

  private LocalDate today() {
    return LocalDate.now(ZoneId.of("Asia/Kolkata"));
  }

  private ResponseStatusException fail(HttpStatus s, String m) {
    return new ResponseStatusException(s, m);
  }

  private User user(Principal p) {
    return users.findByEmail(p.getName()).orElseThrow();
  }

  private void owner(User u, Event e) {
    if (
      u.getRole() == User.Role.STUDENT ||
      u.getApproval() != User.Approval.APPROVED ||
      !e.getOrganizer().getId().equals(u.getId())
    ) throw fail(HttpStatus.FORBIDDEN, "Not your event");
  }

  private Registration student(Principal p, Long id) {
    Registration r = regs
      .lockById(id)
      .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Registration not found"));
    if (
      !r.getStudent().getId().equals(user(p).getId()) || !r.confirmed()
    ) throw fail(HttpStatus.FORBIDDEN, "Confirmed registration required");
    return r;
  }

  private boolean eligible(Registration r) {
    return (
      r.confirmed() &&
      r.getCheckedIn() != null &&
      r.getEvent().getEndDate().isBefore(today())
    );
  }

  private byte[] qr(String value) throws Exception {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    MatrixToImageWriter.writeToStream(
      new QRCodeWriter().encode(value, BarcodeFormat.QR_CODE, 320, 320),
      "PNG",
      out
    );
    return out.toByteArray();
  }

  @GetMapping("/stats")
  @Transactional(readOnly = true)
  public Map<String, Object> stats() {
    return Map.of(
      "Colleges",
      users
        .findAll()
        .stream()
        .filter(
          u ->
            u.getRole() == User.Role.COLLEGE_ADMIN &&
            u.getApproval() == User.Approval.APPROVED
        )
        .map(User::getCollege)
        .distinct()
        .count(),
      "Events",
      events.count(),
      "Students",
      users
        .findAll()
        .stream()
        .filter(u -> u.getRole() == User.Role.STUDENT)
        .count(),
      "Certificates",
      regs
        .findAll()
        .stream()
        .filter(r -> r.getCertificateId() != null)
        .count()
    );
  }

  @org.springframework.scheduling.annotation.Scheduled(fixedDelay = 60000)
  @Transactional
  public void issueEligible() {
    for (Long id : regs.due(today())) {
      Registration r = regs.lockById(id).orElseThrow();
      if (eligible(r) && r.getCertificateId() == null) r.issueCertificate();
    }
  }

  @GetMapping("/health")
  public Map<String, String> health() {
    return Map.of("status", "UP");
  }

  @GetMapping("/student/pass/{id}")
  @Transactional
  public Map<String, Object> pass(Principal p, @PathVariable Long id) {
    Registration r = student(p, id);
    r.issuePass();
    return Map.of(
      "passId",
      r.getPassId(),
      "attended",
      r.getCheckedIn() != null,
      "eligible",
      eligible(r),
      "certificateId",
      r.getCertificateId() == null ? "" : r.getCertificateId()
    );
  }

  @GetMapping(value = "/student/pass/{id}/qr", produces = "image/png")
  @Transactional
  public byte[] image(Principal p, @PathVariable Long id) throws Exception {
    Registration r = student(p, id);
    r.issuePass();
    return qr(r.getPassId());
  }

  @PostMapping("/admin/checkin/{eventId}")
  @Transactional
  public Map<String, Object> checkin(
    Principal p,
    @PathVariable Long eventId,
    @RequestBody Map<String, String> body
  ) {
    Event e = events
      .lockById(eventId)
      .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Event not found"));
    owner(user(p), e);
    String token = body.get("passId");
    if (token == null || token.isBlank()) throw fail(
      HttpStatus.BAD_REQUEST,
      "Enter a pass ID"
    );
    Registration r = regs
      .findByPassId(token.trim())
      .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Invalid pass"));
    if (!r.getEvent().getId().equals(eventId) || !r.confirmed()) throw fail(
      HttpStatus.BAD_REQUEST,
      "Wrong event or unconfirmed registration"
    );
    if (
      today().isBefore(e.getEventDate()) || today().isAfter(e.getEndDate())
    ) throw fail(HttpStatus.BAD_REQUEST, "Outside event dates");
    if (r.getCheckedIn() != null) throw fail(
      HttpStatus.CONFLICT,
      "Already checked in"
    );
    r.checkIn();
    return Map.of(
      "student",
      r.getStudent().getName(),
      "college",
      r.getStudent().getCollege(),
      "registration",
      r.getId(),
      "checkedIn",
      r.getCheckedIn()
    );
  }

  @GetMapping("/verify/{id}")
  @Transactional(readOnly = true)
  public Map<String, Object> verify(@PathVariable String id) {
    Registration r = regs
      .findByCertificateId(id)
      .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Certificate not found"));
    return Map.of(
      "student",
      r.getStudent().getName(),
      "event",
      r.getEvent().getTitle(),
      "college",
      r.getEvent().getOrganizer().getCollege(),
      "id",
      id,
      "start",
      r.getEvent().getEventDate(),
      "end",
      r.getEvent().getEndDate(),
      "issued",
      String.valueOf(r.getIssuedAt())
    );
  }

  @GetMapping("/admin/report")
  @Transactional(readOnly = true)
  public ResponseEntity<byte[]> report(Principal p) {
    User u = user(p);
    if (u.getApproval() != User.Approval.APPROVED) throw fail(
      HttpStatus.FORBIDDEN,
      "Approval required"
    );
    StringBuilder csv = new StringBuilder(
      "Registration,Payment,Attendance,Certificate\n"
    );
    for (Registration r : regs.findAll()) {
      if (
        u.getRole() != User.Role.SUPER_ADMIN &&
        !r.getEvent().getOrganizer().getId().equals(u.getId())
      ) continue;
      csv
        .append(r.getId())
        .append(',')
        .append(r.getPaymentStatus())
        .append(',')
        .append(r.getCheckedIn() != null)
        .append(',')
        .append(r.getCertificateId() == null ? "" : r.getCertificateId())
        .append("\n");
    }
    return ResponseEntity.ok()
      .header("Content-Disposition", "attachment; filename=unigo-report.csv")
      .contentType(MediaType.parseMediaType("text/csv"))
      .body(csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
  }

  @GetMapping("/admin/analytics")
  @Transactional(readOnly = true)
  public Map<String, Object> analytics(Principal p) {
    User u = user(p);
    if (u.getApproval() != User.Approval.APPROVED) throw fail(
      HttpStatus.FORBIDDEN,
      "Approval required"
    );
    var es = events
      .findAll()
      .stream()
      .filter(
        e ->
          u.getRole() == User.Role.SUPER_ADMIN ||
          e.getOrganizer().getId().equals(u.getId())
      )
      .toList();
    var rs = regs
      .findAll()
      .stream()
      .filter(
        r ->
          u.getRole() == User.Role.SUPER_ADMIN ||
          r.getEvent().getOrganizer().getId().equals(u.getId())
      )
      .toList();
    return Map.of(
      "Events",
      es.size(),
      "Registrations",
      rs.size(),
      "Confirmed",
      rs.stream().filter(Registration::confirmed).count(),
      "Attendance",
      rs
        .stream()
        .filter(r -> r.getCheckedIn() != null)
        .count(),
      "Certificates",
      rs
        .stream()
        .filter(r -> r.getCertificateId() != null)
        .count(),
      "Verified revenue",
      rs
        .stream()
        .filter(
          r -> r.getPaymentStatus() == Registration.PaymentStatus.VERIFIED
        )
        .map(r -> r.getEvent().getFee())
        .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add)
    );
  }

  @PostMapping("/admin/issue/{id}")
  @Transactional
  public void issue(Principal p, @PathVariable Long id) {
    Registration r = regs
      .lockById(id)
      .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Registration missing"));
    owner(user(p), r.getEvent());
    if (!eligible(r)) throw fail(
      HttpStatus.BAD_REQUEST,
      "Attendance and completion required"
    );
    r.issueCertificate();
    r.regenerate();
  }

  @GetMapping({ "/student/certificate/{id}", "/admin/certificate/{id}" })
  @Transactional
  public ResponseEntity<byte[]> certificate(
    Principal p,
    @PathVariable Long id
  ) throws Exception {
    User u = user(p);
    Registration r = regs
      .lockById(id)
      .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Registration missing"));
    if (u.getRole() == User.Role.STUDENT) {
      if (!r.getStudent().getId().equals(u.getId())) throw fail(
        HttpStatus.FORBIDDEN,
        "Private certificate"
      );
    } else if (u.getRole() != User.Role.SUPER_ADMIN) owner(u, r.getEvent());
    if (!eligible(r) || r.getCertificateId() == null) throw fail(
      HttpStatus.BAD_REQUEST,
      "Certificate not issued"
    );
    String base =
      org.springframework.web.servlet.support.ServletUriComponentsBuilder.fromCurrentContextPath()
        .build()
        .toUriString();
    String link = base + "/#/verify/" + r.getCertificateId();
    return ResponseEntity.ok()
      .contentType(MediaType.APPLICATION_PDF)
      .header(
        "Content-Disposition",
        "attachment; filename=UniGo-" + id + ".pdf"
      )
      .body(CertificatePdf.render(r, link, qr(link)));
  }

  @GetMapping("/student/pass/{id}/ticket")
  @Transactional
  public ResponseEntity<byte[]> ticket(
    Principal p,
    @PathVariable Long id
  ) throws Exception {
    Registration r = student(p, id);
    r.issuePass();
    return ResponseEntity.ok()
      .contentType(MediaType.APPLICATION_PDF)
      .header(
        "Content-Disposition",
        "attachment; filename=UniGo-pass-" + id + ".pdf"
      )
      .body(CertificatePdf.ticket(r, qr(r.getPassId())));
  }
}
