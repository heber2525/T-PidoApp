package com.tpido.backend.servicio;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AlmacenamientoServicio {

    private final HttpClient cliente = HttpClient.newHttpClient();
    private final String urlSupabase;
    private final String claveSecreta;

    public AlmacenamientoServicio(@Value("${supabase.url}") String urlSupabase,
                                  @Value("${supabase.clave-secreta}") String claveSecreta) {
        this.urlSupabase = urlSupabase;
        this.claveSecreta = claveSecreta;
    }

    public void subir(String bucket, String ruta, byte[] contenido, String tipo) {
        HttpRequest peticion = HttpRequest.newBuilder()
                .uri(URI.create(urlSupabase + "/storage/v1/object/" + bucket + "/" + ruta))
                .header("apikey", claveSecreta)
                .header("Content-Type", tipo)
                .header("x-upsert", "true")
                .POST(HttpRequest.BodyPublishers.ofByteArray(contenido))
                .build();
        enviar(peticion, "No se ha podido subir el archivo");
    }

    public void borrar(String bucket, String ruta) {
        HttpRequest peticion = HttpRequest.newBuilder()
                .uri(URI.create(urlSupabase + "/storage/v1/object/" + bucket + "/" + ruta))
                .header("apikey", claveSecreta)
                .DELETE()
                .build();
        enviar(peticion, "No se ha podido borrar el archivo");
    }

    public String crearUrlFirmada(String bucket, String ruta, int segundos) {
        HttpRequest peticion = HttpRequest.newBuilder()
                .uri(URI.create(urlSupabase + "/storage/v1/object/sign/" + bucket + "/" + ruta))
                .header("apikey", claveSecreta)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"expiresIn\":" + segundos + "}"))
                .build();
        String cuerpo = enviar(peticion, "No se ha podido abrir el archivo");

        Matcher encontrado = Pattern.compile("\"signedURL\"\\s*:\\s*\"([^\"]+)\"").matcher(cuerpo);
        if (!encontrado.find()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se ha podido abrir el archivo");
        }
        return urlSupabase + "/storage/v1" + encontrado.group(1);
    }

    private String enviar(HttpRequest peticion, String mensajeError) {
        try {
            HttpResponse<String> respuesta = cliente.send(peticion, HttpResponse.BodyHandlers.ofString());
            if (respuesta.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        mensajeError + ": " + respuesta.body());
            }
            return respuesta.body();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se ha podido conectar con el almacenamiento");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Subida interrumpida");
        }
    }
}