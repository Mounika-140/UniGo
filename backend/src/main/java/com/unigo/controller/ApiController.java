package com.unigo.controller;

import com.unigo.controller.ApiModels.*;
import com.unigo.service.CampusService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ApiController {

  private final CampusService service;

  @Value("${campus.demo:false}")
  private boolean demo;

  public ApiController(CampusService service) {
    this.service = service;
  }

  private String email(Principal principal) {
    return principal == null ? null : principal.getName();
  }

  @GetMapping("/session")
  public Session session(Principal principal, CsrfToken csrf) {
    return new Session(
      service.account(email(principal)),
      csrf.getToken(),
      csrf.getHeaderName(),
      demo
    );
  }

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.CREATED)
  public Message signup(@Valid @RequestBody Signup input) {
    service.signup(input);
    return new Message(
      input.role().equals("COLLEGE_ADMIN")
        ? "College admin request submitted. Sign in to check approval status."
        : "Account created. Please sign in."
    );
  }

  @GetMapping("/review/admins")
  public List<Account> adminRequests(Principal principal) {
    return service.adminRequests(email(principal));
  }

  @PatchMapping("/review/admins/{id}")
  public Account decideAdmin(
    Principal principal,
    @PathVariable Long id,
    @Valid @RequestBody ApprovalInput input
  ) {
    return service.decideAdmin(email(principal), id, input);
  }

  @GetMapping("/events")
  public List<EventView> events(Principal principal) {
    return service.browse(email(principal));
  }

  @GetMapping("/events/{id}")
  public EventView event(@PathVariable Long id, Principal principal) {
    return service.details(id, email(principal));
  }

  @GetMapping("/student/registrations")
  public List<RegistrationView> myRegistrations(Principal principal) {
    return service.myRegistrations(email(principal));
  }

  @PostMapping("/student/events/{id}/register")
  @ResponseStatus(HttpStatus.CREATED)
  public RegistrationView join(
    Principal principal,
    @PathVariable Long id,
    @Valid @RequestBody(required = false) RegistrationInput input
  ) {
    return service.join(email(principal), id, input);
  }

  @GetMapping("/admin/events")
  public List<EventView> mine(Principal principal) {
    return service.ownEvents(email(principal));
  }

  @PostMapping("/admin/events")
  @ResponseStatus(HttpStatus.CREATED)
  public EventView create(
    Principal principal,
    @Valid @RequestBody EventInput input
  ) {
    return service.create(email(principal), input);
  }

  @PutMapping("/admin/events/{id}")
  public EventView update(
    Principal principal,
    @PathVariable Long id,
    @Valid @RequestBody EventInput input
  ) {
    return service.update(email(principal), id, input);
  }

  @DeleteMapping("/admin/events/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(Principal principal, @PathVariable Long id) {
    service.delete(email(principal), id);
  }

  @PatchMapping("/admin/events/{id}/participants/{registrationId}/payment")
  public Participant reviewPayment(
    Principal principal,
    @PathVariable Long id,
    @PathVariable Long registrationId,
    @Valid @RequestBody PaymentReview input
  ) {
    return service.reviewPayment(email(principal), id, registrationId, input);
  }

  @GetMapping("/admin/events/{id}/participants")
  public List<Participant> participants(
    Principal principal,
    @PathVariable Long id
  ) {
    return service.participants(email(principal), id);
  }

  @GetMapping("/events/{id}/cover")
  public org.springframework.http.ResponseEntity<byte[]> image(
    @PathVariable Long id
  ) {
    return service.image(id);
  }

  public record Profile(
    @jakarta.validation.constraints.NotBlank
    @jakarta.validation.constraints.Size(max = 100)
    String name
  ) {}

  @PatchMapping("/profile")
  public Account profile(Principal p, @Valid @RequestBody Profile profile) {
    return service.rename(p.getName(), profile.name());
  }

  @GetMapping("/review/users")
  public List<Account> users(Principal p) {
    return service.directory(p.getName());
  }

  @GetMapping("/admin/records")
  public List<CampusService.Row> records(Principal p) {
    return service.records(p.getName());
  }
  public record CollegeName(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=150) String name) {}

  @PatchMapping("/review/colleges/{id}")
  public Account renameCollege(Principal p, @PathVariable Long id, @Valid @RequestBody CollegeName body) {
    return service.renameCollege(p.getName(), id, body.name());
  }
}
