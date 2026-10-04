import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Proveedores</Text>
      <Link href="/proveedor/1">BGroup</Link>
      <Link href="/proveedor/2">Coca Cola</Link>
      <Link href="/proveedor/3">Berlys</Link>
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
