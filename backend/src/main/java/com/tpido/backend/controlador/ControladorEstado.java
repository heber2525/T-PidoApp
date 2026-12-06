package com.tpido.backend.controlador;

import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ControladorEstado {

    @GetMapping("/estado")
    public Map<String, String> estado() {
        return Map.of("estado", "ok");
    }

    @GetMapping("/me")
    public Map<String, String> usuarioActual(@AuthenticationPrincipal Jwt token) {
        return Map.of(
                "id", token.getSubject(),
                "email", token.getClaimAsString("email"));
    }
}