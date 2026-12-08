import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { peticionApi } from '../lib/api';
import { supabase } from '../lib/supabase';

function Boton({ icono, titulo, ruta, alPulsar, desactivado, aviso }) {
  const contenido = (
    <Pressable
      style={StyleSheet.flatten([
        estilos.boton,
        desactivado && estilos.botonDesactivado,
      ])}
      onPress={alPulsar}
      disabled={desactivado}
    >
      <Ionicons name={icono} size={30} color="#1E3A5F" />
      <Text style={estilos.tituloBoton}>{titulo}</Text>
      {aviso && <Text style={estilos.aviso}>{aviso}</Text>}
    </Pressable>
  );
  if (ruta) {
    return (
      <Link href={ruta} asChild>
        {contenido}
      </Link>
    );
  }
  return contenido;
}

export default function Inicio() {
  const [establecimiento, setEstablecimiento] = useState(null);

  useFocusEffect(
    useCallback(() => {
      cargarEstablecimiento();
    }, [])
  );

  async function cargarEstablecimiento() {
    try {
      setEstablecimiento(await peticionApi('/api/establecimiento'));
    } catch (error) {
      setEstablecimiento(null);
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={estilos.logo}>
        <View style={estilos.icono}>
          <Ionicons name="cart" size={44} color="#fff" />
        </View>
        <Text style={estilos.marca}>
          T-<Text style={estilos.marcaColor}>Pido</Text>
        </Text>
        <Text style={estilos.lema}>Tus pedidos a proveedores, ordenados</Text>
      </View>

      <View style={estilos.saludo}>
        <Text style={estilos.hola}>Hola,</Text>
        <Text style={estilos.nombre}>
          {establecimiento ? establecimiento.nombre : '…'}
        </Text>
      </View>

      <View style={estilos.cuadricula}>
        <Boton icono="business" titulo="Proveedores" ruta="/proveedores" />
        <Boton icono="person-circle" titulo="Mis datos" ruta="/mis-datos" />
        <Boton
          icono="receipt"
          titulo="Facturas"
          desactivado
          aviso="Próximamente"
        />
        <Boton icono="log-out" titulo="Salir" alPulsar={cerrarSesion} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 80,
    backgroundColor: '#F5F6F8',
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  logo: {
    alignItems: 'center',
  },
  icono: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#1E3A5F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marca: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 12,
  },
  marcaColor: {
    color: '#25A244',
  },
  lema: {
    fontSize: 15,
    color: '#666',
    marginTop: 4,
  },
  saludo: {
    marginTop: 36,
    marginBottom: 16,
  },
  hola: {
    fontSize: 18,
    color: '#555',
  },
  nombre: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#222',
  },
  cuadricula: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  boton: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 24,
    alignItems: 'center',
  },
  botonDesactivado: {
    opacity: 0.5,
  },
  tituloBoton: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 8,
  },
  aviso: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
});
