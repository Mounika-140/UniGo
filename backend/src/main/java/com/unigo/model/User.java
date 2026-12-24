package com.unigo.model;

import jakarta.persistence.*;
import java.util.Locale;

@Entity
@Table(
  name = "users",
  uniqueConstraints = @UniqueConstraint(
    name = "one_admin_per_college",
    columnNames = "admin_college_key"
  )
)
public class User {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @org.hibernate.annotations.CreationTimestamp
  private java.time.Instant createdAt;

  @org.hibernate.annotations.UpdateTimestamp
  private java.time.Instant updatedAt;

  @Column(nullable = false, length = 100)
  private String name;

  @Column(nullable = false, unique = true, length = 150)
  private String email;

  @Column(nullable = false, length = 100)
  private String password;

  @Column(nullable = false, length = 150)
  private String college;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private Role role;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private Approval approval;

  // NULL for students and platform admin. A pending/approved college admin reserves its college.
  @Column(name = "admin_college_key", length = 150)
  private String adminCollegeKey;

  public enum Role {
    STUDENT,
    COLLEGE_ADMIN,
    SUPER_ADMIN,
  }

  public enum Approval {
    PENDING,
    APPROVED,
    REJECTED,
  }

  public static String collegeKey(String college) {
    return college.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
  }

  public void rename(String value) {
    name = value.strip();
  }

  protected User() {}

  public User(
    String name,
    String email,
    String password,
    String college,
    Role role
  ) {
    this.name = name;
    this.email = email;
    this.password = password;
    this.college = college.trim().replaceAll("\\s+", " ");
    this.role = role;
    this.approval =
      role == Role.COLLEGE_ADMIN ? Approval.PENDING : Approval.APPROVED;
    this.adminCollegeKey =
      role == Role.COLLEGE_ADMIN ? collegeKey(college) : null;
  }

  public void approve() {
    approval = Approval.APPROVED;
  }

  public void reject() {
    approval = Approval.REJECTED;
    adminCollegeKey = null;
  }

  public Long getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public String getEmail() {
    return email;
  }

  public String getPassword() {
    return password;
  }

  public String getCollege() {
    return college;
  }

  public Role getRole() {
    return role;
  }

  public Approval getApproval() {
    return approval;
  }
  public void renameCollege(String name) {
    college = name.strip().replaceAll("\\s+", " ");
    adminCollegeKey = collegeKey(college);
  }
}
