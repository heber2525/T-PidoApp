package com.tpido.backend.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record NuevoAlbaran(
        @NotEmpty @Size(max = 5) List<@Valid ArchivoBase64> paginas) {
}