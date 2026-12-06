import { Link, Stack } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/lib/supabase';

export default function Index() {
  async function cerrarSesion() {
    await supabase.auth.signOut();
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={cerrarSesion}>
              <Text style={styles.salir}>Salir</Text>
            </Pressable>
          ),
        }}
      />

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
  salir: {
    color: '#C62828',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
