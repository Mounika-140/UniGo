package com.unigo.controller;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiErrors {

  @ExceptionHandler(ResponseStatusException.class)
  public ResponseEntity<Map<String, String>> response(
    ResponseStatusException ex
  ) {
    return ResponseEntity.status(ex.getStatusCode()).body(
      Map.of(
        "message",
        ex.getReason() == null
          ? "Request could not be completed."
          : ex.getReason()
      )
    );
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<Map<String, String>> validation(
    MethodArgumentNotValidException ex
  ) {
    var field = ex.getBindingResult().getFieldError();
    return ResponseEntity.badRequest().body(
      Map.of(
        "message",
        field == null
          ? "Check the form."
          : field.getField() + ": " + field.getDefaultMessage()
      )
    );
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<Map<String, String>> conflict(
    DataIntegrityViolationException ex
  ) {
    return ResponseEntity.status(HttpStatus.CONFLICT).body(
      Map.of(
        "message",
        "This record already exists or is linked to other data."
      )
    );
  }
}
