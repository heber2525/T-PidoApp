## Sesión 1 – 4/10/2026 · Horas: (pon las tuyas)

Hecho:

- Proyecto creado con create-expo-app (plantilla por defecto, TypeScript, Expo Router)
- Repo local ya inicializado por Expo → conectado y subido a GitHub (heber2525/T-PidoApp)
- App de ejemplo funcionando en iPhone con Expo Go

Decisiones:

- Expo/React Native en vez de Java: sin Mac, pruebas en iPhone, multiplataforma
- Albarán con IA para comparar recibido vs pedido (no para stock)

Alcance:

- Núcleo: login, proveedores y productos, pedidos + WhatsApp, albarán con IA, facturas con estado de pago
- Extra: exportar a Excel
- Futuro: stock, facturas por email

Navegación:
Proveedores → Proveedor [Productos | Pedidos (pendientes/historial) | Facturas (pendientes/pagadas)]
Pedido pendiente → comprobar → cámara → revisión

Hecho:

- Esqueleto de navegación funcionando:
  - index raíz: lista de proveedores de prueba con Link a /proveedor/1, 2, 3
  - proveedor/[id]/\_layout con Tabs
  - Pestañas vacías: index (Productos), pedidos, facturas

Decisiones:

- Ids numéricos en las rutas, no nombres
- Primero esqueleto de navegación, después diseño de BD, después componentes

Problemas:

- Confusión entre los dos index.tsx → mirar la ruta en las migas de pan del editor
- "Element type is invalid" → archivos de [id] vacíos sin export default
- Commit accidental de todo junto → mirar git status antes de cada commit
