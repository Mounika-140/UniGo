package com.unigo.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
  name = "registrations",
  indexes = @Index(columnList = "event_id,registered_at"),
  uniqueConstraints = @UniqueConstraint(
    columnNames = { "student_id", "event_id" }
  )
)
public class Registration {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @org.hibernate.annotations.CreationTimestamp
  private java.time.Instant createdAt;

  @org.hibernate.annotations.UpdateTimestamp
  private java.time.Instant updatedAt;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "student_id")
  private User student;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "event_id")
  private Event event;

  @Column(nullable = false)
  private LocalDateTime registeredAt;

  public enum PaymentStatus {
    NOT_REQUIRED,
    PENDING,
    VERIFIED,
    REJECTED,
  }

  // Existing free registrations have null values and are treated as NOT_REQUIRED.
  @Enumerated(EnumType.STRING)
  @Column(length = 20)
  private PaymentStatus paymentStatus;

  @Column(length = 40, unique = true)
  private String paymentReference;

  @Column(unique = true)
  private String passId;

  private LocalDateTime checkedIn;

  @Column(unique = true)
  private String certificateId;

  public String getPassId() {
    return passId;
  }

  public LocalDateTime getCheckedIn() {
    return checkedIn;
  }

  public String getCertificateId() {
    return certificateId;
  }

  public boolean confirmed() {
    return (
      getPaymentStatus() == PaymentStatus.NOT_REQUIRED ||
      getPaymentStatus() == PaymentStatus.VERIFIED
    );
  }

  public void issuePass() {
    if (confirmed() && passId == null) passId =
      java.util.UUID.randomUUID().toString();
  }

  public void checkIn() {
    checkedIn = LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata"));
  }

  private LocalDateTime issuedAt;

  public LocalDateTime getIssuedAt() {
    return issuedAt;
  }

  public void issueCertificate() {
    if (issuedAt == null) regenerate();
    if (certificateId == null) certificateId =
      java.util.UUID.randomUUID().toString();
  }

  public void regenerate() {
    issuedAt = LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata"));
  }

  public void demoTime(LocalDateTime time, boolean attended) {
    registeredAt = time;
    if (attended) checkedIn = event.getEventDate().atTime(10, 0);
  }

  protected Registration() {}

  public Registration(User student, Event event, String reference) {
    this.student = student;
    this.event = event;
    this.registeredAt = LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata"));
    this.paymentReference = reference;
    this.paymentStatus = event.isPaid()
      ? PaymentStatus.PENDING
      : PaymentStatus.NOT_REQUIRED;
    issuePass();
  }

  public PaymentStatus getPaymentStatus() {
    return paymentStatus == null ? PaymentStatus.NOT_REQUIRED : paymentStatus;
  }

  public String getPaymentReference() {
    return paymentReference;
  }

  public void reviewPayment(PaymentStatus decision) {
    this.paymentStatus = decision;
    issuePass();
  }

  public void resubmitPayment(String reference) {
    this.paymentReference = reference;
    this.paymentStatus = PaymentStatus.PENDING;
  }

  public Long getId() {
    return id;
  }

  public User getStudent() {
    return student;
  }

  public Event getEvent() {
    return event;
  }

  public LocalDateTime getRegisteredAt() {
    return registeredAt;
  }
}
