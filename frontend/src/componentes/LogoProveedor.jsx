import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { urlLogo } from '../lib/api';

function obtenerIniciales(nombre) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0].toUpperCase())
    .join('');
}

export default function LogoProveedor({ rutaLogo, nombre, tamano = 48 }) {
  const direccion = urlLogo(rutaLogo);
  const forma = { width: tamano, height: tamano, borderRadius: tamano / 2 };

  if (direccion) {
    return (
      <Image
        source={{ uri: direccion }}
        style={[estilos.imagen, forma]}
        contentFit="cover"
      />
    );
  }

  return (
    <View style={[estilos.iniciales, forma]}>
      <Text style={[estilos.textoIniciales, { fontSize: tamano * 0.38 }]}>
        {obtenerIniciales(nombre)}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  imagen: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E1E5EA',
  },
  iniciales: {
    backgroundColor: '#E3ECF7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoIniciales: {
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
});
