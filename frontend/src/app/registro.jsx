import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '../lib/supabase';

export default function Registro() {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [repetirContrasena, setRepetirContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  async function registrarse() {
    setMensajeError('');

    if (email.trim() === '' || contrasena === '') {
      setMensajeError('Rellena todos los campos');
      return;
    }

    if (contrasena.length < 6) {
      setMensajeError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (contrasena !== repetirContrasena) {
      setMensajeError('Las contraseñas no coinciden');
      return;
    }

    setCargando(true);

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password: contrasena,
    });

    if (error) {
      setMensajeError('No se ha podido crear la cuenta: ' + error.message);
    }

    setCargando(false);
  }

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>Crear cuenta</Text>

      <TextInput
        style={estilos.campo}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={estilos.campo}
        placeholder="Contraseña"
        value={contrasena}
        onChangeText={setContrasena}
        secureTextEntry
      />

      <TextInput
        style={estilos.campo}
        placeholder="Repetir contraseña"
        value={repetirContrasena}
        onChangeText={setRepetirContrasena}
        secureTextEntry
      />

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      <Pressable
        style={estilos.boton}
        onPress={registrarse}
        disabled={cargando}
      >
        {cargando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={estilos.textoBoton}>Registrarme</Text>
        )}
      </Pressable>

      <Link href="/login" style={estilos.enlace}>
        ¿Ya tienes cuenta? Inicia sesión
      </Link>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1E3A5F',
    marginBottom: 32,
  },
  campo: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  error: {
    color: '#C62828',
    marginBottom: 12,
    textAlign: 'center',
  },
  boton: {
    backgroundColor: '#1E3A5F',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  enlace: {
    marginTop: 20,
    textAlign: 'center',
    color: '#1E3A5F',
  },
});
