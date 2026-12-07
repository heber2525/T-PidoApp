import { StyleSheet, Text, View } from 'react-native';

export default function Ofertas() {
  return (
    <View style={estilos.contenedor}>
      <Text>OFERTAS</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
