import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { peticionApi } from '../lib/api';

function formatearPrecio(precio) {
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

function fechaATexto(fecha) {
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return dia + '/' + mes + '/' + fecha.getFullYear();
}

function isoATexto(iso) {
  const [anio, mes, dia] = iso.split('-');
  return dia + '/' + mes + '/' + anio;
}

function textoAIso(texto) {
  const partes = texto.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!partes) {
    return null;
  }
  return partes[3] + '-' + partes[2] + '-' + partes[1];
}

function dentroDeDias(dias) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha;
}

export default function FormularioOferta() {
  const { proveedorId, id } = useLocalSearchParams();
  const esEdicion = id !== undefined;
  const rutaBase = '/api/proveedores/' + proveedorId + '/ofertas';

  const [productos, setProductos] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precioPaquete, setPrecioPaquete] = useState('');
  const [fechaInicio, setFechaInicio] = useState(fechaATexto(new Date()));
  const [fechaFin, setFechaFin] = useState(fechaATexto(dentroDeDias(30)));
  const [condiciones, setCondiciones] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, [id]);

  async function cargarDatos() {
    try {
      const datosProductos = await peticionApi(
        '/api/proveedores/' + proveedorId + '/productos'
      );
      setProductos(datosProductos);

      if (esEdicion) {
        const oferta = await peticionApi(rutaBase + '/' + id);
        setNombre(oferta.nombre);
        setDescripcion(oferta.descripcion ?? '');
        setPrecioPaquete(String(oferta.precioPaquete).replace('.', ','));
        setFechaInicio(isoATexto(oferta.fechaInicio));
        setFechaFin(isoATexto(oferta.fechaFin));
        setCondiciones(oferta.condiciones ?? '');

        const cantidadesOferta = {};
        for (const linea of oferta.productos) {
          cantidadesOferta[linea.producto.id] = Number(linea.cantidad);
        }
        setCantidades(cantidadesOferta);
      }
    } catch (error) {
      setMensajeError('No se han podido cargar los datos');
    }
    setCargando(false);
  }

  function cambiarCantidad(productoId, diferencia) {
    const actual = cantidades[productoId] ?? 0;
    setCantidades({
      ...cantidades,
      [productoId]: Math.max(0, actual + diferencia),
    });
  }

  const lineas = productos.filter(
    (producto) => (cantidades[producto.id] ?? 0) > 0
  );
  const precioSeparado = lineas.reduce(
    (suma, producto) =>
      suma + cantidades[producto.id] * Number(producto.precio),
    0
  );
  const precioNumero = Number(precioPaquete.replace(',', '.'));
  const ahorro = precioSeparado - (isNaN(precioNumero) ? 0 : precioNumero);

  async function guardar() {
    setMensajeError('');

    const inicioIso = textoAIso(fechaInicio);
    const finIso = textoAIso(fechaFin);

    if (nombre.trim() === '') {
      setMensajeError('El nombre es obligatorio');
      return;
    }
    if (
      precioPaquete.trim() === '' ||
      isNaN(precioNumero) ||
      precioNumero < 0
    ) {
      setMensajeError('Escribe un precio válido, por ejemplo 35,00');
      return;
    }
    if (inicioIso === null || finIso === null) {
      setMensajeError('Escribe las fechas con el formato dd/mm/aaaa');
      return;
    }
    if (finIso < inicioIso) {
      setMensajeError('La fecha de fin no puede ser anterior a la de inicio');
      return;
    }
    if (lineas.length === 0) {
      setMensajeError('Añade al menos un producto a la oferta');
      return;
    }

    const datos = {
      nombre: nombre,
      descripcion: descripcion,
      precioPaquete: precioNumero,
      fechaInicio: inicioIso,
      fechaFin: finIso,
      condiciones: condiciones,
      productos: lineas.map((producto) => ({
        productoId: producto.id,
        cantidad: cantidades[producto.id],
      })),
    };

    setGuardando(true);
    try {
      if (esEdicion) {
        await peticionApi(rutaBase + '/' + id, {
          method: 'PUT',
          body: JSON.stringify(datos),
        });
      } else {
        await peticionApi(rutaBase, {
          method: 'POST',
          body: JSON.stringify(datos),
        });
      }
      router.back();
    } catch (error) {
      setMensajeError('No se ha podido guardar la oferta. ' + error.message);
    }
    setGuardando(false);
  }

  function confirmarBorrado() {
    const mensaje = '¿Borrar la oferta ' + nombre + '?';

    if (Platform.OS === 'web') {
      if (window.confirm(mensaje)) {
        borrar();
      }
      return;
    }

    Alert.alert('Borrar oferta', mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: borrar },
    ]);
  }

  async function borrar() {
    try {
      await peticionApi(rutaBase + '/' + id, { method: 'DELETE' });
      router.back();
    } catch (error) {
      setMensajeError('No se ha podido borrar la oferta');
    }
  }

  if (cargando) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  return (
    <View style={estilos.pantalla}>
      <Stack.Screen
        options={{ title: esEdicion ? 'Editar oferta' : 'Nueva oferta' }}
      />

      <ScrollView
        contentContainerStyle={estilos.contenedor}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={estilos.etiqueta}>Nombre de la oferta *</Text>
        <TextInput
          style={estilos.campo}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Pack Verano"
        />

        <Text style={estilos.etiqueta}>Descripción</Text>
        <TextInput
          style={estilos.campo}
          value={descripcion}
          onChangeText={setDescripcion}
          placeholder="Refrescos para la terraza"
        />

        <View style={estilos.fila}>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Desde *</Text>
            <TextInput
              style={estilos.campo}
              value={fechaInicio}
              onChangeText={setFechaInicio}
              placeholder="dd/mm/aaaa"
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Hasta *</Text>
            <TextInput
              style={estilos.campo}
              value={fechaFin}
              onChangeText={setFechaFin}
              placeholder="dd/mm/aaaa"
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </View>

        <Text style={estilos.titulo}>Productos del pack *</Text>
        {productos.length === 0 && (
          <Text style={estilos.aviso}>
            Este proveedor no tiene productos. Añádelos primero.
          </Text>
        )}
        {productos.map((producto) => {
          const cantidad = cantidades[producto.id] ?? 0;
          return (
            <View
              key={producto.id}
              style={[
                estilos.filaProducto,
                cantidad > 0 && estilos.filaElegida,
              ]}
            >
              <View style={estilos.info}>
                <Text style={estilos.nombreProducto}>{producto.nombre}</Text>
                <Text style={estilos.aviso}>
                  {formatearPrecio(producto.precio)} / {producto.unidad}
                </Text>
              </View>
              <Pressable
                style={estilos.botonCantidad}
                onPress={() => cambiarCantidad(producto.id, -1)}
              >
                <Text style={estilos.textoCantidad}>−</Text>
              </Pressable>
              <Text style={estilos.cantidad}>{cantidad}</Text>
              <Pressable
                style={estilos.botonCantidad}
                onPress={() => cambiarCantidad(producto.id, 1)}
              >
                <Text style={estilos.textoCantidad}>+</Text>
              </Pressable>
            </View>
          );
        })}

        <Text style={estilos.etiqueta}>Precio del pack (€) *</Text>
        <TextInput
          style={estilos.campo}
          value={precioPaquete}
          onChangeText={setPrecioPaquete}
          keyboardType="decimal-pad"
          placeholder="35,00"
        />

        {lineas.length > 0 && (
          <View style={estilos.tarjetaCalculo}>
            <View style={estilos.filaCalculo}>
              <Text>Comprando por separado</Text>
              <Text>{formatearPrecio(precioSeparado)}</Text>
            </View>
            <View style={estilos.filaCalculo}>
              <Text>Precio del pack</Text>
              <Text>
                {formatearPrecio(isNaN(precioNumero) ? 0 : precioNumero)}
              </Text>
            </View>
            <View style={[estilos.filaCalculo, estilos.filaResultado]}>
              <Text style={ahorro >= 0 ? estilos.ahorro : estilos.masCaro}>
                {ahorro >= 0 ? 'Te ahorras' : 'Te cuesta de más'}
              </Text>
              <Text style={ahorro >= 0 ? estilos.ahorro : estilos.masCaro}>
                {formatearPrecio(Math.abs(ahorro))}
              </Text>
            </View>
          </View>
        )}

        <Text style={estilos.etiqueta}>Condiciones</Text>
        <TextInput
          style={[estilos.campo, estilos.campoGrande]}
          value={condiciones}
          onChangeText={setCondiciones}
          placeholder="Pedido mínimo de 2 packs"
          multiline
        />

        {mensajeError !== '' && (
          <Text style={estilos.error}>{mensajeError}</Text>
        )}

        <Pressable style={estilos.boton} onPress={guardar} disabled={guardando}>
          {guardando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={estilos.textoBoton}>Guardar</Text>
          )}
        </Pressable>

        {esEdicion && (
          <Pressable style={estilos.botonBorrar} onPress={confirmarBorrado}>
            <Text style={estilos.textoBorrar}>Borrar oferta</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  cargando: {
    marginTop: 40,
  },
  contenedor: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  etiqueta: {
    fontSize: 13,
    color: '#444',
    marginBottom: 4,
    marginTop: 10,
  },
  campo: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 15,
  },
  campoGrande: {
    height: 60,
    textAlignVertical: 'top',
  },
  fila: {
    flexDirection: 'row',
    gap: 12,
  },
  columna: {
    flex: 1,
  },
  titulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 20,
    marginBottom: 8,
  },
  aviso: {
    fontSize: 13,
    color: '#666',
  },
  filaProducto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  filaElegida: {
    borderColor: '#1E3A5F',
  },
  info: {
    flex: 1,
  },
  nombreProducto: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  botonCantidad: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E8EDF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCantidad: {
    fontSize: 20,
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
  cantidad: {
    width: 34,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tarjetaCalculo: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 14,
    marginTop: 12,
  },
  filaCalculo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  filaResultado: {
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    marginTop: 6,
    paddingTop: 8,
  },
  ahorro: {
    fontWeight: 'bold',
    color: '#1B7A34',
    fontSize: 16,
  },
  masCaro: {
    fontWeight: 'bold',
    color: '#C62828',
    fontSize: 16,
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 12,
  },
  boton: {
    backgroundColor: '#1E3A5F',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botonBorrar: {
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  textoBorrar: {
    color: '#C62828',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
