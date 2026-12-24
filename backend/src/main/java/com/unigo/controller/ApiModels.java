package com.unigo.controller;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class ApiModels {

  private ApiModels() {}

  public record Signup(
    @NotBlank @Size(max = 100) String name,
    @NotBlank @Email @Size(max = 150) String email,
    @NotBlank @Size(min = 8, max = 72) String password,
    @NotBlank @Size(max = 150) String college,
    @NotBlank @Pattern(regexp = "STUDENT|COLLEGE_ADMIN") String role
  ) {}

  public record Account(
    Long id,
    String name,
    String email,
    String college,
    String role,
    String approval
  ) {}

  public record Session(
    Account user,
    String csrfToken,
    String csrfHeader,
    boolean demo
  ) {}

  public record EventInput(
    @NotBlank @Size(max = 120) String title,
    @NotBlank
    @Pattern(regexp = "Technical|Workshop|Cultural|Sports|Seminar|Other")
    String category,
    @NotBlank @Size(max = 2000) String description,
    @NotBlank @Size(max = 180) String venue,
    @NotNull LocalDate eventDate,
    @NotNull LocalDate endDate,
    @NotBlank @Pattern(regexp = "FREE|PAID") String entryType,
    @DecimalMin("0.00") @Digits(integer = 6, fraction = 2) BigDecimal fee,
    @Size(max = 10) String paymentPhone,
    @Size(max = 2900000) String cover
  ) {}

  public record EventView(
    Long id,
    String title,
    String category,
    String description,
    String venue,
    String college,
    LocalDate eventDate,
    LocalDate endDate,
    boolean joined,
    boolean closed,
    boolean registrationClosed,
    boolean ongoing,
    boolean paid,
    BigDecimal fee,
    String paymentPhone,
    String registrationStatus,
    Long organizerId,
    String cover
  ) {}

  public record RegistrationView(
    Long id,
    EventView event,
    LocalDateTime registeredAt,
    String paymentStatus,
    String paymentReference,
    LocalDateTime checkedIn,
    String certificateId,
    LocalDateTime issuedAt
  ) {}

  public record Participant(
    Long id,
    String name,
    String email,
    String college,
    String paymentStatus,
    String paymentReference,
    LocalDateTime checkedIn,
    String certificateId,
    LocalDateTime issuedAt
  ) {}

  public record RegistrationInput(@Size(max = 40) String paymentReference) {}

  public record PaymentReview(
    @NotBlank @Pattern(regexp = "VERIFIED|REJECTED") String decision
  ) {}

  public record ApprovalInput(
    @NotBlank @Pattern(regexp = "APPROVED|REJECTED") String decision
  ) {}

  public record Message(String message) {}
}
