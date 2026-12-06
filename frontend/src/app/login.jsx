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

export default function Login() {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  async function iniciarSesion() {
    setMensajeError('');
    setCargando(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: contrasena,
    });

    if (error) {
      setMensajeError('Email o contraseña incorrectos');
    }

    setCargando(false);
  }

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>T-Pido</Text>
      <Text style={estilos.subtitulo}>
        Gestión de proveedores para hostelería
      </Text>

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

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      <Pressable
        style={estilos.boton}
        onPress={iniciarSesion}
        disabled={cargando}
      >
        {cargando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={estilos.textoBoton}>Entrar</Text>
        )}
      </Pressable>

      <Link href="/registro" style={estilos.enlace}>
        ¿No tienes cuenta? Regístrate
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
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1E3A5F',
  },
  subtitulo: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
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
