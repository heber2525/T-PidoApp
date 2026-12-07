import { Stack, Tabs, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { peticionApi } from '../../../lib/api';

export default function ProveedorLayout() {
  const { id } = useLocalSearchParams();
  const [nombre, setNombre] = useState('Proveedor');

  useFocusEffect(
    useCallback(() => {
      peticionApi('/api/proveedores/' + id)
        .then((datos) => setNombre(datos.nombreComercial))
        .catch(() => setNombre('Proveedor'));
    }, [id])
  );

  return (
    <>
      <Stack.Screen options={{ title: nombre }} />

      <Tabs screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'Datos' }} />
        <Tabs.Screen name="productos" options={{ title: 'Productos' }} />
        <Tabs.Screen name="pedidos" options={{ title: 'Pedidos' }} />
        <Tabs.Screen name="facturas" options={{ title: 'Facturas' }} />
      </Tabs>
    </>
  );
}
