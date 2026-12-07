import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { peticionApi } from '../lib/api';

const proveedorVacio = {
  nombreComercial: '',
  nombreEmpresa: '',
  cif: '',
  personaContacto: '',
  telefono: '',
  whatsapp: '',
  email: '',
  direccion: '',
  categoria: '',
  observaciones: '',
};

const patronEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const patronTelefono = /^\+?[0-9 ]{9,15}$/;
const patronWhatsapp = /^[0-9]{11,15}$/;

function limpiarWhatsapp(numero) {
  let limpio = numero.replace(/[\s\-()]/g, '');
  if (limpio.startsWith('+')) {
    limpio = limpio.slice(1);
  }
  if (limpio.startsWith('00')) {
    limpio = limpio.slice(2);
  }
  if (/^[6789][0-9]{8}$/.test(limpio)) {
    limpio = '34' + limpio;
  }
  return limpio;
}

export default function FormularioProveedor() {
  const { id } = useLocalSearchParams();
  const esEdicion = id !== undefined;

  const [proveedor, setProveedor] = useState(proveedorVacio);
  const [cargando, setCargando] = useState(esEdicion);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    if (esEdicion) {
      cargarProveedor();
    }
  }, [id]);

  async function cargarProveedor() {
    try {
      const datos = await peticionApi('/api/proveedores/' + id);
      const datosSinNulos = {};
      for (const campo in proveedorVacio) {
        datosSinNulos[campo] = datos[campo] ?? '';
      }
      setProveedor(datosSinNulos);
    } catch (error) {
      setMensajeError('No se ha podido cargar el proveedor');
    }
    setCargando(false);
  }

  function cambiarCampo(campo, valor) {
    setProveedor({ ...proveedor, [campo]: valor });
  }

  async function guardar() {
    setMensajeError('');

    const datos = {
      ...proveedor,
      nombreComercial: proveedor.nombreComercial.trim(),
      email: proveedor.email.trim(),
      telefono: proveedor.telefono.trim(),
      whatsapp: limpiarWhatsapp(proveedor.whatsapp),
    };

    if (datos.nombreComercial === '') {
      setMensajeError('El nombre comercial es obligatorio');
      return;
    }
    if (datos.email !== '' && !patronEmail.test(datos.email)) {
      setMensajeError('El email no es válido');
      return;
    }
    if (datos.telefono !== '' && !patronTelefono.test(datos.telefono)) {
      setMensajeError('El teléfono no es válido');
      return;
    }
    if (datos.whatsapp !== '' && !patronWhatsapp.test(datos.whatsapp)) {
      setMensajeError('El WhatsApp no es válido. Ejemplo: 34600111222');
      return;
    }

    setGuardando(true);
    try {
      if (esEdicion) {
        await peticionApi('/api/proveedores/' + id, {
          method: 'PUT',
          body: JSON.stringify(datos),
        });
      } else {
        await peticionApi('/api/proveedores', {
          method: 'POST',
          body: JSON.stringify(datos),
        });
      }
      router.back();
    } catch (error) {
      setMensajeError('No se ha podido guardar. ' + error.message);
    }
    setGuardando(false);
  }

  if (cargando) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  return (
    <View style={estilos.pantalla}>
      <Stack.Screen
        options={{ title: esEdicion ? 'Editar proveedor' : 'Nuevo proveedor' }}
      />

      <ScrollView
        contentContainerStyle={estilos.contenedor}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={estilos.etiqueta}>Nombre comercial *</Text>
        <TextInput
          style={estilos.campo}
          value={proveedor.nombreComercial}
          onChangeText={(valor) => cambiarCampo('nombreComercial', valor)}
        />

        <Text style={estilos.etiqueta}>Nombre de la empresa</Text>
        <TextInput
          style={estilos.campo}
          value={proveedor.nombreEmpresa}
          onChangeText={(valor) => cambiarCampo('nombreEmpresa', valor)}
        />

        <View style={estilos.fila}>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>CIF / NIF</Text>
            <TextInput
              style={estilos.campo}
              value={proveedor.cif}
              onChangeText={(valor) => cambiarCampo('cif', valor)}
              autoCapitalize="characters"
            />
          </View>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Categoría</Text>
            <TextInput
              style={estilos.campo}
              value={proveedor.categoria}
              onChangeText={(valor) => cambiarCampo('categoria', valor)}
              placeholder="Bebidas"
            />
          </View>
        </View>

        <Text style={estilos.etiqueta}>Persona de contacto</Text>
        <TextInput
          style={estilos.campo}
          value={proveedor.personaContacto}
          onChangeText={(valor) => cambiarCampo('personaContacto', valor)}
        />

        <View style={estilos.fila}>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>Teléfono</Text>
            <TextInput
              style={estilos.campo}
              value={proveedor.telefono}
              onChangeText={(valor) => cambiarCampo('telefono', valor)}
              keyboardType="phone-pad"
            />
          </View>
          <View style={estilos.columna}>
            <Text style={estilos.etiqueta}>WhatsApp</Text>
            <TextInput
              style={estilos.campo}
              value={proveedor.whatsapp}
              onChangeText={(valor) => cambiarCampo('whatsapp', valor)}
              keyboardType="phone-pad"
              placeholder="34600111222"
            />
          </View>
        </View>

        <Text style={estilos.etiqueta}>Email</Text>
        <TextInput
          style={estilos.campo}
          value={proveedor.email}
          onChangeText={(valor) => cambiarCampo('email', valor)}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={estilos.etiqueta}>Dirección</Text>
        <TextInput
          style={estilos.campo}
          value={proveedor.direccion}
          onChangeText={(valor) => cambiarCampo('direccion', valor)}
        />

        <Text style={estilos.etiqueta}>Observaciones</Text>
        <TextInput
          style={[estilos.campo, estilos.campoGrande]}
          value={proveedor.observaciones}
          onChangeText={(valor) => cambiarCampo('observaciones', valor)}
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
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 24,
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
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 10,
  },
  boton: {
    backgroundColor: '#1E3A5F',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
