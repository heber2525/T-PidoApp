CREATE TABLE establecimientos (
    id SERIAL PRIMARY KEY,
    usuario_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    direccion VARCHAR(200),
    telefono VARCHAR(20),
    fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE proveedores (
    id SERIAL PRIMARY KEY,
    establecimiento_id INTEGER NOT NULL REFERENCES establecimientos(id) ON DELETE CASCADE,
    nombre_comercial VARCHAR(100) NOT NULL,
    nombre_empresa VARCHAR(100),
    cif VARCHAR(15),
    persona_contacto VARCHAR(100),
    telefono VARCHAR(20),
    whatsapp VARCHAR(20),
    email VARCHAR(100),
    direccion VARCHAR(200),
    categoria VARCHAR(50),
    observaciones TEXT,
    fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE productos (
    id SERIAL PRIMARY KEY,
    proveedor_id INTEGER NOT NULL REFERENCES proveedores(id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    categoria VARCHAR(50),
    referencia VARCHAR(50),
    precio DECIMAL(10,2) NOT NULL,
    unidad VARCHAR(20) NOT NULL,
    formato VARCHAR(50),
    ruta_imagen VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE,
    fecha_precio TIMESTAMP DEFAULT NOW()
);