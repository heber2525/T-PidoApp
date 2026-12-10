import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { supabase } from '../lib/supabase';

export default function LayoutRaiz() {
  const [sesion, setSesion] = useState(null);
  const [comprobando, setComprobando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session);
      setComprobando(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  if (comprobando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerTransparent: false }}>
      <Stack.Protected guard={sesion !== null}>
        <Stack.Screen name="index" options={{ title: 'T-Pido' }} />
        <Stack.Screen name="proveedores" options={{ title: 'Proveedores' }} />
        <Stack.Screen name="mis-datos" options={{ title: 'Mis datos' }} />
        <Stack.Screen name="facturas" options={{ title: 'Facturas' }} />
        <Stack.Screen
          name="proveedor/[id]/index"
          options={{ title: 'Proveedor' }}
        />
        <Stack.Screen
          name="proveedor/[id]/productos"
          options={{ title: 'Productos' }}
        />
        <Stack.Screen
          name="proveedor/[id]/pedidos"
          options={{ title: 'Pedidos' }}
        />
        <Stack.Screen
          name="proveedor/[id]/facturas"
          options={{ title: 'Facturas' }}
        />
        <Stack.Screen
          name="proveedor/[id]/ofertas"
          options={{ title: 'Ofertas' }}
        />
        <Stack.Screen
          name="proveedor/[id]/nuevo-pedido"
          options={{ title: 'Nuevo pedido' }}
        />
        <Stack.Screen
          name="proveedor/[id]/albaran"
          options={{ title: 'Comprobar albarán' }}
        />
        <Stack.Screen
          name="formulario-proveedor"
          options={{ title: 'Proveedor' }}
        />
        <Stack.Screen
          name="formulario-producto"
          options={{ title: 'Producto' }}
        />
        <Stack.Screen name="formulario-oferta" options={{ title: 'Oferta' }} />
      </Stack.Protected>

      <Stack.Protected guard={sesion === null}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="registro" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
