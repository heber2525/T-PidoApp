import { Tabs } from 'expo-router';

export default function ProveedorLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Productos' }} />
      <Tabs.Screen name="pedidos" options={{ title: 'Pedidos' }} />
      <Tabs.Screen name="facturas" options={{ title: 'Facturas' }} />
    </Tabs>
  );
}
