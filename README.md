T-Pido

App para organizar los pedidos a proveedores de un negocio de hostelería.

Tengo un establecimiento de hostelería y hacer los pedidos sin una estructura es engorroso. Con T-Pido tengo a cada proveedor con lo que vende y sus precios, veo cuándo cambia un precio, sé si una oferta me compensa y hago el pedido por WhatsApp con un clic.

Proyecto final del ciclo de Desarrollo de Aplicaciones Móviles · Heber Baraybar · Tutor: Jorge Chaves Cristobal

Documentación
Memoria (PDF)
Memoria (Word)
Presentación
Diario de desarrollo
Qué hace
Proveedores con sus datos de contacto, WhatsApp y logo
Productos de cada proveedor con su historial de precios
Ofertas con el ahorro calculado y aviso cuando caducan
Pedidos por WhatsApp que quedan guardados como pendientes o enviados

Siguiente fase: escanear el albarán para ver si ha llegado todo y controlar las facturas pendientes de pagar.

Tecnologías
App: React Native con Expo (SDK 58)
Backend: Java 21 y Spring Boot (API REST)
Base de datos, login e imágenes: Supabase
Carpetas
frontend/ app de Expo
backend/ API en Spring Boot
supabase/migrations/ scripts SQL de la base de datos
docs/ memoria y presentación
Instalación

Hace falta Node.js, Java 21, una cuenta de Supabase y la app Expo Go en el móvil.

1. Base de datos

En el SQL Editor de Supabase, ejecutar en orden los scripts de supabase/migrations (del 001 al 007). En Storage, crear un bucket público llamado logos.

2. Backend

Crear backend/.env:

DB_URL=jdbc:postgresql://<servidor de Supabase>:5432/postgres
DB_USER=<usuario>
DB_PASSWORD=<contraseña>
SUPABASE_URL=https://<proyecto>.supabase.co
SUPABASE_SECRET_KEY=<clave secreta>

Arrancar:

cd backend
./mvnw spring-boot:run

Para comprobar que funciona: http://localhost:8080/api/estado

3. App

Crear frontend/.env:

EXPO_PUBLIC_API_URL=http://<IP del ordenador>:8080
EXPO_PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<clave pública>

Arrancar:

cd frontend
npm install
npx expo start

Escanear el código QR con el móvil (en la misma WiFi) o pulsar w para abrirla en el navegador.

Los archivos .env no se suben al repositorio.
