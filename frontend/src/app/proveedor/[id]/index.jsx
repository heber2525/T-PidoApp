import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Link,
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { peticionApi } from '../../../lib/api';

function BotonSeccion({ icono, titulo, ruta }) {
  return (
    <Link href={ruta} asChild>
      <Pressable style={estilos.botonSeccion}>
        <Ionicons name={icono} size={26} color="#1E3A5F" />
        <Text style={estilos.tituloSeccion}>{titulo}</Text>
      </Pressable>
    </Link>
  );
}

export default function FichaProveedor() {
  const { id } = useLocalSearchParams();
  const [proveedor, setProveedor] = useState(null);
  const [mensajeError, setMensajeError] = useState('');

  useFocusEffect(
    useCallback(() => {
      cargarProveedor();
    }, [id])
  );

  async function cargarProveedor() {
    try {
      const datos = await peticionApi('/api/proveedores/' + id);
      setProveedor(datos);
    } catch (error) {
      setMensajeError('No se ha podido cargar el proveedor');
    }
  }

  function confirmarBorrado() {
    const mensaje =
      '¿Seguro que quieres borrar ' +
      proveedor.nombreComercial +
      '? También se borrarán sus productos, pedidos y facturas.';

    if (Platform.OS === 'web') {
      if (window.confirm(mensaje)) {
        borrar();
      }
      return;
    }

    Alert.alert('Borrar proveedor', mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: borrar },
    ]);
  }

  async function borrar() {
    try {
      await peticionApi('/api/proveedores/' + id, { method: 'DELETE' });
      router.dismissTo('/');
    } catch (error) {
      setMensajeError('No se ha podido borrar el proveedor');
    }
  }

  if (mensajeError !== '') {
    return <Text style={estilos.error}>{mensajeError}</Text>;
  }

  if (proveedor === null) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  const subtitulo = [proveedor.categoria, proveedor.personaContacto]
    .filter(Boolean)
    .join(' · ');

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <Stack.Screen
        options={{
          title: proveedor.nombreComercial,
          headerRight: () => (
            <Link href={'/formulario-proveedor?id=' + id} asChild>
              <Pressable>
                <Text style={estilos.editar}>Editar</Text>
              </Pressable>
            </Link>
          ),
        }}
      />

      <Text style={estilos.nombre}>{proveedor.nombreComercial}</Text>
      {subtitulo !== '' ? (
        <Text style={estilos.subtitulo}>{subtitulo}</Text>
      ) : null}

      <View style={estilos.fila}>
        {proveedor.telefono ? (
          <Pressable
            style={estilos.botonContacto}
            onPress={() => Linking.openURL('tel:' + proveedor.telefono)}
          >
            <Ionicons name="call-outline" size={18} color="#1E3A5F" />
            <Text style={estilos.textoContacto}>Llamar</Text>
          </Pressable>
        ) : null}
        {proveedor.whatsapp ? (
          <Pressable
            style={[estilos.botonContacto, estilos.botonWhatsapp]}
            onPress={() =>
              Linking.openURL('https://wa.me/' + proveedor.whatsapp)
            }
          >
            <Ionicons name="logo-whatsapp" size={18} color="#1B7A34" />
            <Text style={[estilos.textoContacto, estilos.textoWhatsapp]}>
              WhatsApp
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Link href={'/proveedor/' + id + '/nuevo-pedido'} asChild>
        <Pressable style={estilos.botonPedido}>
          <Ionicons name="cart-outline" size={22} color="#fff" />
          <Text style={estilos.textoPedido}>Hacer pedido</Text>
        </Pressable>
      </Link>

      <View style={estilos.cuadricula}>
        <BotonSeccion
          icono="cube-outline"
          titulo="Productos"
          ruta={'/proveedor/' + id + '/productos'}
        />
        <BotonSeccion
          icono="time-outline"
          titulo="Pedidos"
          ruta={'/proveedor/' + id + '/pedidos'}
        />
        <BotonSeccion
          icono="document-text-outline"
          titulo="Facturas"
          ruta={'/proveedor/' + id + '/facturas'}
        />
        <BotonSeccion
          icono="pricetag-outline"
          titulo="Ofertas"
          ruta={'/proveedor/' + id + '/ofertas'}
        />
      </View>

      <Pressable style={estilos.botonBorrar} onPress={confirmarBorrado}>
        <Text style={estilos.textoBorrar}>Borrar proveedor</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    padding: 24,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  cargando: {
    marginTop: 40,
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 40,
  },
  editar: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    fontSize: 16,
  },
  nombre: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  subtitulo: {
    fontSize: 15,
    color: '#666',
    marginTop: 4,
  },
  fila: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  botonContacto: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#C9D2DC',
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
  },
  botonWhatsapp: {
    borderColor: '#BFE3C8',
    backgroundColor: '#EAF7EE',
  },
  textoContacto: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    fontSize: 15,
  },
  textoWhatsapp: {
    color: '#1B7A34',
  },
  botonPedido: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1E3A5F',
    padding: 18,
    borderRadius: 12,
    marginTop: 20,
  },
  textoPedido: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cuadricula: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  botonSeccion: {
    width: '48%',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E1E5EA',
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  tituloSeccion: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 8,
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
