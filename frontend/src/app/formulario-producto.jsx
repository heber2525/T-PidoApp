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

const unidades = [
  'unidad',
  'kg',
  'litro',
  'caja',
  'paquete',
  'botella',
  'barril',
];

const productoVacio = {
  nombre: '',
  precio: '',
  unidad: 'unidad',
  formato: '',
  categoria: '',
  referencia: '',
  descripcion: '',
};

function formatearPrecio(precio) {
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleDateString('es-ES');
}

export default function FormularioProducto() {
  const { proveedorId, id } = useLocalSearchParams();
  const esEdicion = id !== undefined;
  const rutaBase = '/api/proveedores/' + proveedorId + '/productos';

  const [producto, setProducto] = useState(productoVacio);
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(esEdicion);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    if (esEdicion) {
      cargarProducto();
    }
  }, [id]);

  async function cargarProducto() {
    try {
      const datos = await peticionApi(rutaBase + '/' + id);
      setProducto({
        nombre: datos.nombre ?? '',
        precio: String(datos.precio).replace('.', ','),
        unidad: datos.unidad ?? 'unidad',
        formato: datos.formato ?? '',
        categoria: datos.categoria ?? '',
        referencia: datos.referencia ?? '',
        descripcion: datos.descripcion ?? '',
      });
      const cambios = await peticionApi(rutaBase + '/' + id + '/historial');
      setHistorial(cambios);
    } catch (error) {
      setMensajeError('No se ha podido cargar el producto');
    }
    setCargando(false);
  }

  function cambiarCampo(campo, valor) {
    setProducto({ ...producto, [campo]: valor });
  }

  async function guardar() {
    setMensajeError('');

    const precio = Number(producto.precio.replace(',', '.'));

    if (producto.nombre.trim() === '') {
      setMensajeError('El nombre es obligatorio');
      return;
    }
    if (producto.precio.trim() === '' || isNaN(precio) || precio < 0) {
      setMensajeError('Escribe un precio válido, por ejemplo 1,25');
      return;
    }

    const datos = { ...producto, precio: precio };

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
      setMensajeError('No se ha podido guardar. Revisa los datos.');
    }
    setGuardando(false);
  }

  function confirmarQuitar() {
    const mensaje = '¿Quitar ' + producto.nombre + ' del catálogo?';

    if (Platform.OS === 'web') {
      if (window.confirm(mensaje)) {
        quitar();
      }
      return;
    }

    Alert.alert('Quitar producto', mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: quitar },
    ]);
  }

  async function quitar() {
    try {
      await peticionApi(rutaBase + '/' + id, { method: 'DELETE' });
      router.back();
    } catch (error) {
      setMensajeError('No se ha podido quitar el producto');
    }
  }

  if (cargando) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  return (
    <View style={estilos.pantalla}>
      <Stack.Screen
        options={{ title: esEdicion ? 'Editar producto' : 'Nuevo producto' }}
      />

      <ScrollView
        contentContainerStyle={estilos.contenedor}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={estilos.etiqueta}>Nombre *</Text>
        <TextInput
          style={estilos.campo}
          value={producto.nombre}
          onChangeText={(valor) => cambiarCampo('nombre', valor)}
          placeholder="Coca-Cola lata"
        />

        <View style={estilos.fila}>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Precio (€) *</Text>
            <TextInput
              style={estilos.campo}
              value={producto.precio}
              onChangeText={(valor) => cambiarCampo('precio', valor)}
              keyboardType="decimal-pad"
              placeholder="1,25"
            />
          </View>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Formato</Text>
            <TextInput
              style={estilos.campo}
              value={producto.formato}
              onChangeText={(valor) => cambiarCampo('formato', valor)}
              placeholder="33 cl"
            />
          </View>
        </View>

        <Text style={estilos.etiqueta}>Unidad *</Text>
        <View style={estilos.opciones}>
          {unidades.map((unidad) => (
            <Pressable
              key={unidad}
              style={[
                estilos.opcion,
                producto.unidad === unidad && estilos.opcionElegida,
              ]}
              onPress={() => cambiarCampo('unidad', unidad)}
            >
              <Text
                style={[
                  estilos.textoOpcion,
                  producto.unidad === unidad && estilos.textoOpcionElegida,
                ]}
              >
                {unidad}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={estilos.fila}>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Categoría</Text>
            <TextInput
              style={estilos.campo}
              value={producto.categoria}
              onChangeText={(valor) => cambiarCampo('categoria', valor)}
              placeholder="Refrescos"
            />
          </View>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Referencia</Text>
            <TextInput
              style={estilos.campo}
              value={producto.referencia}
              onChangeText={(valor) => cambiarCampo('referencia', valor)}
            />
          </View>
        </View>

        <Text style={estilos.etiqueta}>Descripción</Text>
        <TextInput
          style={[estilos.campo, estilos.campoGrande]}
          value={producto.descripcion}
          onChangeText={(valor) => cambiarCampo('descripcion', valor)}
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
          <View style={estilos.bloqueHistorial}>
            <Text style={estilos.tituloHistorial}>Historial de precios</Text>
            {historial.length === 0 ? (
              <Text style={estilos.sinHistorial}>
                El precio no ha cambiado todavía
              </Text>
            ) : (
              historial.map((cambio) => {
                const subida =
                  Number(cambio.precioNuevo) > Number(cambio.precioAnterior);
                return (
                  <View key={cambio.id} style={estilos.filaHistorial}>
                    <Text style={estilos.fechaHistorial}>
                      {formatearFecha(cambio.fecha)}
                    </Text>
                    <Text style={estilos.preciosHistorial}>
                      {formatearPrecio(cambio.precioAnterior)} →{' '}
                      {formatearPrecio(cambio.precioNuevo)}
                    </Text>
                    <Text style={subida ? estilos.subida : estilos.bajada}>
                      {subida ? '▲' : '▼'}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        )}

        {esEdicion && (
          <Pressable style={estilos.botonQuitar} onPress={confirmarQuitar}>
            <Text style={estilos.textoQuitar}>Quitar producto</Text>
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
  contenedor: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  cargando: {
    marginTop: 40,
  },
  fila: {
    flexDirection: 'row',
    gap: 12,
  },
  columna: {
    flex: 1,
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
  opciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  opcion: {
    borderWidth: 1,
    borderColor: '#C9D2DC',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  opcionElegida: {
    backgroundColor: '#1E3A5F',
    borderColor: '#1E3A5F',
  },
  textoOpcion: {
    color: '#1E3A5F',
    fontSize: 14,
  },
  textoOpcionElegida: {
    color: '#fff',
    fontWeight: 'bold',
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 12,
  },
  boton: {
    backgroundColor: '#1E3A5F',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  bloqueHistorial: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginTop: 24,
  },
  tituloHistorial: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 8,
  },
  sinHistorial: {
    color: '#888',
  },
  filaHistorial: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  fechaHistorial: {
    color: '#666',
    width: 90,
  },
  preciosHistorial: {
    flex: 1,
    color: '#222',
  },
  subida: {
    color: '#C62828',
    fontWeight: 'bold',
  },
  bajada: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  botonQuitar: {
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  textoQuitar: {
    color: '#C62828',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
