import { StyleSheet, Text, View } from 'react-native';

export default function Pedidos() {
  return (
    <View style={styles.container}>
      <Text>PEDIDOS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
