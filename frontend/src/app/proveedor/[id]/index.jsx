import {
  Link,
  router,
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

function Dato({ etiqueta, valor }) {
  if (!valor) {
    return null;
  }
  return (
    <View style={estilos.dato}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Text style={estilos.valor}>{valor}</Text>
    </View>
  );
}

export default function Datos() {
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

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <Text style={estilos.nombre}>{proveedor.nombreComercial}</Text>
      {proveedor.categoria ? (
        <Text style={estilos.categoria}>{proveedor.categoria}</Text>
      ) : null}

      <View style={estilos.filaBotones}>
        {proveedor.telefono ? (
          <Pressable
            style={estilos.botonContacto}
            onPress={() => Linking.openURL('tel:' + proveedor.telefono)}
          >
            <Text style={estilos.textoBotonContacto}>Llamar</Text>
          </Pressable>
        ) : null}
        {proveedor.whatsapp ? (
          <Pressable
            style={[estilos.botonContacto, estilos.botonWhatsapp]}
            onPress={() =>
              Linking.openURL('https://wa.me/' + proveedor.whatsapp)
            }
          >
            <Text style={estilos.textoBotonContacto}>WhatsApp</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={estilos.tarjeta}>
        <Dato etiqueta="Empresa" valor={proveedor.nombreEmpresa} />
        <Dato etiqueta="CIF / NIF" valor={proveedor.cif} />
        <Dato
          etiqueta="Persona de contacto"
          valor={proveedor.personaContacto}
        />
        <Dato etiqueta="Teléfono" valor={proveedor.telefono} />
        <Dato etiqueta="WhatsApp" valor={proveedor.whatsapp} />
        <Dato etiqueta="Email" valor={proveedor.email} />
        <Dato etiqueta="Dirección" valor={proveedor.direccion} />
        <Dato etiqueta="Observaciones" valor={proveedor.observaciones} />
      </View>

      <Link href={'/formulario-proveedor?id=' + id} asChild>
        <Pressable style={estilos.botonEditar}>
          <Text style={estilos.textoBotonEditar}>Editar</Text>
        </Pressable>
      </Link>

      <Pressable style={estilos.botonBorrar} onPress={confirmarBorrado}>
        <Text style={estilos.textoBotonBorrar}>Borrar proveedor</Text>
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
  nombre: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  categoria: {
    fontSize: 15,
    color: '#666',
    marginTop: 4,
  },
  filaBotones: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  botonContacto: {
    flex: 1,
    backgroundColor: '#1E3A5F',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  botonWhatsapp: {
    backgroundColor: '#25A244',
  },
  textoBotonContacto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  tarjeta: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginTop: 20,
  },
  dato: {
    marginBottom: 12,
  },
  etiqueta: {
    fontSize: 13,
    color: '#888',
  },
  valor: {
    fontSize: 16,
    color: '#222',
    marginTop: 2,
  },
  botonEditar: {
    borderWidth: 2,
    borderColor: '#1E3A5F',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  textoBotonEditar: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    fontSize: 16,
  },
  botonBorrar: {
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  textoBotonBorrar: {
    color: '#C62828',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
