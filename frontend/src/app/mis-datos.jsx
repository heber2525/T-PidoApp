import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';

import { peticionApi } from '../lib/api';

export default function MisDatos() {
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    try {
      const datos = await peticionApi('/api/establecimiento');
      setNombre(datos.nombre ?? '');
      setDireccion(datos.direccion ?? '');
      setTelefono(datos.telefono ?? '');
    } catch (error) {
      setMensajeError('No se han podido cargar tus datos');
    }
    setCargando(false);
  }

  async function guardar() {
    if (nombre.trim() === '') {
      setMensajeError('El nombre es obligatorio');
      return;
    }
    try {
      await peticionApi('/api/establecimiento', {
        method: 'PUT',
        body: JSON.stringify({ nombre, direccion, telefono }),
      });
      router.back();
    } catch (error) {
      setMensajeError('No se han podido guardar los datos');
    }
  }

  if (cargando) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  return (
    <ScrollView
      contentContainerStyle={estilos.contenido}
      automaticallyAdjustKeyboardInsets
    >
      <Text style={estilos.etiqueta}>Nombre de tu establecimiento *</Text>
      <TextInput
        style={estilos.campo}
        value={nombre}
        onChangeText={setNombre}
      />

      <Text style={estilos.etiqueta}>Dirección</Text>
      <TextInput
        style={estilos.campo}
        value={direccion}
        onChangeText={setDireccion}
      />

      <Text style={estilos.etiqueta}>Teléfono</Text>
      <TextInput
        style={estilos.campo}
        value={telefono}
        onChangeText={setTelefono}
        keyboardType="phone-pad"
      />

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      <Pressable style={estilos.boton} onPress={guardar}>
        <Text style={estilos.textoBoton}>Guardar</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    marginTop: 40,
  },
  contenido: {
    padding: 16,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  etiqueta: {
    fontSize: 14,
    color: '#444',
    marginTop: 12,
    marginBottom: 4,
  },
  campo: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 16,
  },
  boton: {
    backgroundColor: '#1E3A5F',
    padding: 16,
    borderRadius: 10,
    marginTop: 24,
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
