import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { peticionApi } from '../../../lib/api';

function formatearPrecio(precio) {
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

export default function Productos() {
  const { id } = useLocalSearchParams();
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  async function cargarProductos(texto) {
    setMensajeError('');
    try {
      let ruta = '/api/proveedores/' + id + '/productos';
      if (texto.trim() !== '') {
        ruta = ruta + '?buscar=' + encodeURIComponent(texto.trim());
      }
      const datos = await peticionApi(ruta);
      setProductos(datos);
    } catch (error) {
      setMensajeError('No se han podido cargar los productos');
    }
    setCargando(false);
  }

  useFocusEffect(
    useCallback(() => {
      cargarProductos(busqueda);
    }, [id, busqueda])
  );

  return (
    <View style={estilos.contenedor}>
      <TextInput
        style={estilos.buscador}
        placeholder="Buscar producto..."
        value={busqueda}
        onChangeText={setBusqueda}
      />

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      {cargando ? (
        <ActivityIndicator size="large" style={estilos.cargando} />
      ) : (
        <FlatList
          data={productos}
          keyExtractor={(producto) => producto.id.toString()}
          renderItem={({ item }) => (
            <Link
              href={'/formulario-producto?proveedorId=' + id + '&id=' + item.id}
              asChild
            >
              <Pressable style={estilos.tarjeta}>
                <View style={estilos.info}>
                  <Text style={estilos.nombre}>{item.nombre}</Text>
                  {item.formato ? (
                    <Text style={estilos.detalle}>{item.formato}</Text>
                  ) : null}
                </View>
                <View style={estilos.zonaPrecio}>
                  <Text style={estilos.precio}>
                    {formatearPrecio(item.precio)}
                  </Text>
                  <Text style={estilos.detalle}>/ {item.unidad}</Text>
                </View>
              </Pressable>
            </Link>
          )}
          ListEmptyComponent={
            <Text style={estilos.vacio}>
              Este proveedor todavía no tiene productos
            </Text>
          }
        />
      )}

      <Link href={'/formulario-producto?proveedorId=' + id} asChild>
        <Pressable style={estilos.botonNuevo}>
          <Text style={estilos.textoBotonNuevo}>+ Nuevo producto</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F5F6F8',
  },
  buscador: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginBottom: 12,
  },
  cargando: {
    marginTop: 40,
  },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 10,
  },
  info: {
    flex: 1,
  },
  nombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  detalle: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  zonaPrecio: {
    alignItems: 'flex-end',
  },
  precio: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222',
  },
  vacio: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
  },
  botonNuevo: {
    backgroundColor: '#1E3A5F',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  textoBotonNuevo: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
