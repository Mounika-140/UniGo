package com.unigo.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
  name = "events",
  indexes = @Index(columnList = "organizer_id,event_date")
)
public class Event {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @org.hibernate.annotations.CreationTimestamp
  private java.time.Instant createdAt;

  @org.hibernate.annotations.UpdateTimestamp
  private java.time.Instant updatedAt;

  @Column(nullable = false, length = 120)
  private String title;

  @Column(nullable = false, length = 30)
  private String category;

  @Column(nullable = false, length = 2000)
  private String description;

  @Column(nullable = false, length = 180)
  private String venue;

  @Column(nullable = false)
  private LocalDate eventDate;

  // Nullable for compatibility with existing single-day events. New events always set it.
  @Column(name = "end_date")
  private LocalDate endDate;

  // Nullable for existing events; null is treated as zero (free entry).
  @Column(precision = 10, scale = 2)
  private BigDecimal fee;

  @Column(length = 10)
  private String paymentPhone;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "organizer_id")
  private User organizer;

  @Column(length = 3000000)
  private String cover;

  public String getCover() {
    return cover;
  }

  public void setCover(String value) {
    cover = value;
  }

  protected Event() {}

  public Event(
    String title,
    String category,
    String description,
    String venue,
    LocalDate eventDate,
    LocalDate endDate,
    BigDecimal fee,
    String paymentPhone,
    User organizer
  ) {
    this.organizer = organizer;
    update(
      title,
      category,
      description,
      venue,
      eventDate,
      endDate,
      fee,
      paymentPhone
    );
  }

  public void update(
    String title,
    String category,
    String description,
    String venue,
    LocalDate eventDate,
    LocalDate endDate,
    BigDecimal fee,
    String paymentPhone
  ) {
    this.title = title;
    this.category = category;
    this.description = description;
    this.venue = venue;
    this.eventDate = eventDate;
    this.endDate = endDate;
    this.fee = fee;
    this.paymentPhone = paymentPhone;
  }

  public Long getId() {
    return id;
  }

  public String getTitle() {
    return title;
  }

  public String getCategory() {
    return category;
  }

  public String getDescription() {
    return description;
  }

  public String getVenue() {
    return venue;
  }

  public LocalDate getEventDate() {
    return eventDate;
  }

  public LocalDate getEndDate() {
    return endDate == null ? eventDate : endDate;
  }

  public BigDecimal getFee() {
    return fee == null ? BigDecimal.ZERO : fee;
  }

  public boolean isPaid() {
    return getFee().signum() > 0;
  }

  public String getPaymentPhone() {
    return paymentPhone;
  }

  public User getOrganizer() {
    return organizer;
  }
}
