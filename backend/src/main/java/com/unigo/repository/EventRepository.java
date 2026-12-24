package com.unigo.repository;

import com.unigo.model.Event;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRepository extends JpaRepository<Event, Long> {
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select e from Event e where e.id = :id")
  Optional<Event> lockById(@Param("id") Long id);

  List<Event> findAllByOrderByEventDateAsc();
  List<Event> findByOrganizerIdOrderByEventDateAsc(Long organizerId);
}
