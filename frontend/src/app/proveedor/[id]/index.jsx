import { Link, Stack, useFocusEffect } from 'expo-router';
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

import LogoProveedor from '../componentes/LogoProveedor';
import { peticionApi } from '../lib/api';
import { supabase } from '../lib/supabase';

export default function Index() {
  const [proveedores, setProveedores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  async function cargarProveedores(texto) {
    setMensajeError('');
    try {
      let ruta = '/api/proveedores';
      if (texto.trim() !== '') {
        ruta = ruta + '?buscar=' + encodeURIComponent(texto.trim());
      }
      const datos = await peticionApi(ruta);
      setProveedores(datos);
    } catch (error) {
      setMensajeError('No se han podido cargar los proveedores');
    }
    setCargando(false);
  }

  useFocusEffect(
    useCallback(() => {
      cargarProveedores(busqueda);
    }, [busqueda])
  );

  async function cerrarSesion() {
    await supabase.auth.signOut();
  }

  return (
    <View style={estilos.contenedor}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={cerrarSesion}>
              <Text style={estilos.salir}>Salir</Text>
            </Pressable>
          ),
        }}
      />

      <TextInput
        style={estilos.buscador}
        placeholder="Buscar proveedor..."
        value={busqueda}
        onChangeText={setBusqueda}
      />

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      {cargando ? (
        <ActivityIndicator size="large" style={estilos.cargando} />
      ) : (
        <FlatList
          data={proveedores}
          keyExtractor={(proveedor) => proveedor.id.toString()}
          renderItem={({ item }) => (
            <Link href={'/proveedor/' + item.id} asChild>
              <Pressable style={estilos.tarjeta}>
                <LogoProveedor
                  rutaLogo={item.rutaLogo}
                  nombre={item.nombreComercial}
                  tamano={48}
                />
                <View style={estilos.textos}>
                  <Text style={estilos.nombre}>{item.nombreComercial}</Text>
                  {item.categoria ? (
                    <Text style={estilos.categoria}>{item.categoria}</Text>
                  ) : null}
                </View>
              </Pressable>
            </Link>
          )}
          ListEmptyComponent={
            <Text style={estilos.vacio}>Todavía no tienes proveedores</Text>
          }
        />
      )}

      <Link href="/formulario-proveedor" asChild>
        <Pressable style={estilos.botonNuevo}>
          <Text style={estilos.textoBotonNuevo}>+ Nuevo proveedor</Text>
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
  salir: {
    color: '#C62828',
    fontWeight: 'bold',
    fontSize: 16,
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
    gap: 14,
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  textos: {
    flex: 1,
  },
  nombre: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  categoria: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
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
