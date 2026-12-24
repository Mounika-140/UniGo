package com.unigo.repository;

import com.unigo.model.Registration;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RegistrationRepository
  extends JpaRepository<Registration, Long>
{
  @Query(
    "select r.id from Registration r where r.checkedIn is not null and r.certificateId is null and coalesce(r.event.endDate,r.event.eventDate) < :day order by r.id"
  )
  List<Long> due(@Param("day") java.time.LocalDate day);

  boolean existsByEventIdAndCheckedInIsNotNull(Long eventId);
  List<Registration> findByEventOrganizerId(Long id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<Registration> findByPassId(String passId);

  Optional<Registration> findByCertificateId(String certificateId);
  Optional<Registration> findByStudentIdAndEventId(
    Long studentId,
    Long eventId
  );
  boolean existsByPaymentReference(String reference);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from Registration r where r.id = :id")
  Optional<Registration> lockById(@Param("id") Long id);

  boolean existsByEventId(Long eventId);
  boolean existsByStudentIdAndEventId(Long studentId, Long eventId);
  List<Registration> findByStudentIdOrderByRegisteredAtDesc(Long studentId);
  List<Registration> findByEventIdOrderByRegisteredAtDesc(Long eventId);
}
