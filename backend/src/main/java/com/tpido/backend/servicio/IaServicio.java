package com.tpido.backend.servicio;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.tpido.backend.dto.ArchivoBase64;

import tools.jackson.databind.json.JsonMapper;

@Service
public class IaServicio {

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Parte(String text, DatosImagen inlineData) {}
    public record DatosImagen(String mimeType, String data) {}
    public record Contenido(List<Parte> parts) {}
    public record Configuracion(String responseMimeType) {}
    public record PeticionGemini(List<Contenido> contents, Configuracion generationConfig) {}
    public record Candidato(Contenido content) {}
    public record RespuestaGemini(List<Candidato> candidates) {}
    public record LineaLeida(Integer productoId, String descripcion, BigDecimal cantidad, BigDecimal precio) {}
    public record LecturaAlbaran(String numero, String fecha, List<LineaLeida> lineas) {}
    public record LineaEsperada(Integer productoId, String nombre, BigDecimal cantidad, BigDecimal precio) {}
    public record LecturaFactura(String numero, String fecha, BigDecimal baseImponible,
                                 BigDecimal total, String numeroAlbaran) {}

    private final RestClient cliente = RestClient.create();
    private final JsonMapper jsonMapper;
    private final String clave;
    private final String modelo;

    public IaServicio(JsonMapper jsonMapper,
                      @Value("${gemini.clave}") String clave,
                      @Value("${gemini.modelo}") String modelo) {
        this.jsonMapper = jsonMapper;
        this.clave = clave;
        this.modelo = modelo;
    }

    public LecturaAlbaran leerAlbaran(List<ArchivoBase64> paginas, List<LineaEsperada> esperadas) {
        List<Parte> partes = new ArrayList<>();
        partes.add(new Parte(instruccionesAlbaran(esperadas, paginas.size()), null));
        for (ArchivoBase64 pagina : paginas) {
            partes.add(new Parte(null, new DatosImagen(pagina.tipo(), pagina.contenido())));
        }
        String texto = preguntar(partes);
        try {
            return jsonMapper.readValue(texto, LecturaAlbaran.class);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se ha podido entender el albarán");
        }
    }

    public LecturaFactura leerFactura(ArchivoBase64 archivo) {
        List<Parte> partes = List.of(
                new Parte(instruccionesFactura(), null),
                new Parte(null, new DatosImagen(archivo.tipo(), archivo.contenido())));
        String texto = preguntar(partes);
        try {
            return jsonMapper.readValue(texto, LecturaFactura.class);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se ha podido entender la factura");
        }
    }

    private String preguntar(List<Parte> partes) {
        PeticionGemini peticion = new PeticionGemini(
                List.of(new Contenido(partes)),
                new Configuracion("application/json"));

        RespuestaGemini respuesta;
        try {
            respuesta = cliente.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/" + modelo + ":generateContent")
                    .header("x-goog-api-key", clave)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(peticion)
                    .retrieve()
                    .body(RespuestaGemini.class);
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se ha podido conectar con la IA: " + e.getMessage());
        }

        if (respuesta == null || respuesta.candidates() == null || respuesta.candidates().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "La IA no ha devuelto respuesta");
        }

        String texto = respuesta.candidates().get(0).content().parts().get(0).text();
        return texto.replace("```json", "").replace("```", "").trim();
    }

    private String instruccionesAlbaran(List<LineaEsperada> esperadas, int numeroPaginas) {
        StringBuilder pedido = new StringBuilder();
        for (LineaEsperada linea : esperadas) {
            pedido.append("- productoId ").append(linea.productoId())
                    .append(": ").append(linea.nombre())
                    .append(" (pedidas ").append(linea.cantidad())
                    .append(", precio ").append(linea.precio()).append(")\n");
        }
        String paginas = numeroPaginas == 1
                ? "La imagen es un albarán de un proveedor de hostelería."
                : "Las " + numeroPaginas + " imágenes son las páginas de un mismo albarán de un proveedor de hostelería. Léelas todas como un único albarán y no repitas líneas.";
        return paginas + """

                Lee todas las líneas de productos que aparecen en el albarán.

                Estos son los productos del pedido:
                %s
                Para cada línea del albarán, si corresponde a uno de esos productos
                (aunque el nombre no sea exactamente igual), pon su productoId.
                Si no corresponde a ninguno, pon productoId null.

                Responde solo con este JSON, sin texto adicional:
                {"numero": "número del albarán o null",
                 "fecha": "fecha del albarán en formato dd/mm/aaaa o null",
                 "lineas": [{"productoId": 1, "descripcion": "texto de la línea",
                             "cantidad": 3, "precio": 24.00}]}
                La cantidad es el número de unidades o cajas, y el precio es el
                precio por unidad o caja, sin IVA, con punto decimal.
                """.formatted(pedido);
    }

    private String instruccionesFactura() {
        return """
                El archivo es una factura de un proveedor de hostelería.
                Responde solo con este JSON, sin texto adicional:
                {"numero": "número de la factura o null",
                 "fecha": "fecha de la factura en formato dd/mm/aaaa o null",
                 "baseImponible": 120.00,
                 "total": 132.00,
                 "numeroAlbaran": "número del albarán al que se refiere la factura o null"}
                La base imponible es el importe sin IVA y el total es con IVA.
                Usa punto decimal. Si un dato no aparece, pon null.
                """;
    }
}