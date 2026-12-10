import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import LogoProveedor from '../componentes/LogoProveedor';
import { peticionApi } from '../lib/api';

const FILTROS = [
  { clave: 'todas', texto: 'Todas' },
  { clave: 'pendientes', texto: 'Pendientes' },
  { clave: 'pagadas', texto: 'Pagadas' },
];

function formatearPrecio(precio) {
  if (precio === null || precio === undefined) {
    return '-';
  }
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

function formatearFecha(fecha) {
  if (!fecha) {
    return 'Sin fecha';
  }
  const [anio, mes, dia] = fecha.substring(0, 10).split('-');
  return dia + '/' + mes + '/' + anio;
}

export default function TodasLasFacturas() {
  const [proveedores, setProveedores] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [albaranes, setAlbaranes] = useState([]);
  const [vista, setVista] = useState('facturas');
  const [proveedorElegido, setProveedorElegido] = useState(null);
  const [filtro, setFiltro] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [])
  );

  async function cargar() {
    setMensajeError('');
    try {
      const listaProveedores = await peticionApi('/api/proveedores');
      const listas = await Promise.all(
        listaProveedores.map((proveedor) =>
          peticionApi('/api/proveedores/' + proveedor.id + '/facturas')
        )
      );
      const listasAlbaranes = await Promise.all(
        listaProveedores.map((proveedor) =>
          peticionApi(
            '/api/proveedores/' + proveedor.id + '/facturas/albaranes'
          )
        )
      );
      const todosAlbaranes = [];
      listasAlbaranes.forEach((lista, i) => {
        lista.forEach((albaran) => {
          todosAlbaranes.push({
            ...albaran,
            proveedorId: listaProveedores[i].id,
            nombreProveedor: listaProveedores[i].nombreComercial,
          });
        });
      });
      const todas = [];
      listas.forEach((lista, i) => {
        lista.forEach((factura) => {
          todas.push({
            ...factura,
            nombreProveedor: listaProveedores[i].nombreComercial,
          });
        });
      });
      todas.sort((a, b) =>
        (b.fechaSubida ?? '').localeCompare(a.fechaSubida ?? '')
      );
      setProveedores(listaProveedores);
      setFacturas(todas);
      setAlbaranes(todosAlbaranes);
    } catch (error) {
      setMensajeError('No se han podido cargar las facturas');
    }
    setCargando(false);
  }

  async function cambiarPagada(factura) {
    try {
      const actualizada = await peticionApi(
        '/api/proveedores/' +
          factura.proveedorId +
          '/facturas/' +
          factura.id +
          '/pagada',
        {
          method: 'PUT',
          body: JSON.stringify({ pagada: !factura.pagada }),
        }
      );
      setFacturas(
        facturas.map((f) =>
          f.id === factura.id
            ? { ...actualizada, nombreProveedor: factura.nombreProveedor }
            : f
        )
      );
    } catch (error) {
      setMensajeError('No se ha podido cambiar el estado');
    }
  }

  async function verArchivo(factura) {
    try {
      const respuesta = await peticionApi(
        '/api/proveedores/' +
          factura.proveedorId +
          '/facturas/' +
          factura.id +
          '/archivo'
      );
      Linking.openURL(respuesta.url);
    } catch (error) {
      setMensajeError('No se ha podido abrir el archivo');
    }
  }

  function confirmar(titulo, mensaje, accion) {
    if (Platform.OS === 'web') {
      if (window.confirm(mensaje)) {
        accion();
      }
      return;
    }

    Alert.alert(titulo, mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: accion },
    ]);
  }

  function confirmarBorrado(factura) {
    confirmar(
      'Borrar factura',
      '¿Seguro que quieres borrar la factura ' +
        (factura.numero ?? 'sin número') +
        ' de ' +
        factura.nombreProveedor +
        '?',
      () => borrar(factura)
    );
  }

  async function borrar(factura) {
    try {
      await peticionApi(
        '/api/proveedores/' + factura.proveedorId + '/facturas/' + factura.id,
        { method: 'DELETE' }
      );
      setFacturas(facturas.filter((f) => f.id !== factura.id));
    } catch (error) {
      setMensajeError('No se ha podido borrar la factura');
    }
  }

  function confirmarBorradoAlbaran(albaran) {
    confirmar(
      'Borrar albarán',
      '¿Seguro que quieres borrar el albarán ' +
        (albaran.numero ?? 'sin número') +
        ' de ' +
        albaran.nombreProveedor +
        '? Si es el único de su pedido, el pedido vuelve a quedar como enviado.',
      () => borrarAlbaran(albaran)
    );
  }

  async function borrarAlbaran(albaran) {
    try {
      await peticionApi(
        '/api/proveedores/' +
          albaran.proveedorId +
          '/facturas/albaranes/' +
          albaran.id,
        { method: 'DELETE' }
      );
      cargar();
    } catch (error) {
      setMensajeError('No se ha podido borrar el albarán');
    }
  }

  const albaranesVisibles = albaranes.filter(
    (a) => proveedorElegido === null || a.proveedorId === proveedorElegido
  );

  const delProveedor = facturas.filter(
    (f) => proveedorElegido === null || f.proveedorId === proveedorElegido
  );
  const visibles = delProveedor.filter((f) => {
    if (filtro === 'pendientes') {
      return !f.pagada;
    }
    if (filtro === 'pagadas') {
      return f.pagada;
    }
    return true;
  });
  const pendientes = delProveedor.filter((f) => !f.pagada);
  const totalPendiente = pendientes.reduce(
    (suma, f) => suma + Number(f.total ?? 0),
    0
  );

  if (cargando) {
    return <ActivityIndicator style={estilos.cargando} size="large" />;
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Text style={estilos.etiqueta}>Proveedor</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={estilos.filaProveedores}
      >
        <Pressable
          style={[
            estilos.chip,
            proveedorElegido === null && estilos.chipElegido,
          ]}
          onPress={() => setProveedorElegido(null)}
        >
          <Text
            style={[
              estilos.textoChip,
              proveedorElegido === null && estilos.textoChipElegido,
            ]}
          >
            Todos
          </Text>
        </Pressable>
        {proveedores.map((proveedor) => (
          <Pressable
            key={proveedor.id}
            style={[
              estilos.chip,
              proveedorElegido === proveedor.id && estilos.chipElegido,
            ]}
            onPress={() => setProveedorElegido(proveedor.id)}
          >
            <LogoProveedor
              rutaLogo={proveedor.rutaLogo}
              nombre={proveedor.nombreComercial}
              tamano={22}
            />
            <Text
              style={[
                estilos.textoChip,
                proveedorElegido === proveedor.id && estilos.textoChipElegido,
              ]}
            >
              {proveedor.nombreComercial}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={estilos.resumen}>
        <Text style={estilos.textoResumen}>Pendiente de pagar</Text>
        <Text style={estilos.importeResumen}>
          {formatearPrecio(totalPendiente)}
        </Text>
        <Text style={estilos.textoResumen}>
          {pendientes.length === 1
            ? '1 factura pendiente'
            : pendientes.length + ' facturas pendientes'}
        </Text>
      </View>

      <View style={estilos.filtros}>
        {['facturas', 'albaranes'].map((opcion) => (
          <Pressable
            key={opcion}
            style={[estilos.filtro, vista === opcion && estilos.filtroElegido]}
            onPress={() => setVista(opcion)}
          >
            <Text
              style={[
                estilos.textoFiltro,
                vista === opcion && estilos.textoFiltroElegido,
              ]}
            >
              {opcion === 'facturas' ? 'Facturas' : 'Albaranes'}
            </Text>
          </Pressable>
        ))}
      </View>

      {vista === 'facturas' && (
        <View style={estilos.filtros}>
          {FILTROS.map((opcion) => (
            <Pressable
              key={opcion.clave}
              style={[
                estilos.filtro,
                filtro === opcion.clave && estilos.filtroElegido,
              ]}
              onPress={() => setFiltro(opcion.clave)}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtro === opcion.clave && estilos.textoFiltroElegido,
                ]}
              >
                {opcion.texto}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {proveedorElegido !== null && (
        <Pressable
          style={estilos.botonAnadir}
          onPress={() =>
            router.push('/proveedor/' + proveedorElegido + '/facturas')
          }
        >
          <Text style={estilos.textoAnadir}>+ Añadir factura</Text>
        </Pressable>
      )}

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      {vista === 'albaranes' && albaranesVisibles.length === 0 && (
        <Text style={estilos.vacio}>No hay albaranes.</Text>
      )}

      {vista === 'albaranes' &&
        albaranesVisibles.map((albaran) => (
          <View key={albaran.id} style={estilos.tarjeta}>
            <View style={estilos.cabecera}>
              <View style={estilos.flex}>
                <Text style={estilos.proveedor}>{albaran.nombreProveedor}</Text>
                <Text style={estilos.numero}>
                  {albaran.numero ?? 'Sin número'}
                </Text>
              </View>
              <View
                style={[
                  estilos.estado,
                  albaran.estado === 'correcto'
                    ? estilos.estadoPagada
                    : estilos.estadoPendiente,
                ]}
              >
                <Text
                  style={
                    albaran.estado === 'correcto'
                      ? estilos.textoPagada
                      : estilos.textoPendiente
                  }
                >
                  {albaran.estado === 'correcto'
                    ? 'Correcto'
                    : 'Con diferencias'}
                </Text>
              </View>
            </View>
            <Text style={estilos.dato}>
              Pedido nº {albaran.pedidoId} · {formatearFecha(albaran.fecha)}
            </Text>
            <View style={estilos.filaAcciones}>
              <View />
              <Pressable onPress={() => confirmarBorradoAlbaran(albaran)}>
                <Text style={estilos.borrar}>Borrar</Text>
              </Pressable>
            </View>
          </View>
        ))}

      {vista === 'facturas' && visibles.length === 0 && (
        <Text style={estilos.vacio}>No hay facturas.</Text>
      )}

      {vista === 'facturas' &&
        visibles.map((factura) => {
          const diferencia =
            factura.diferencia === null || factura.diferencia === undefined
              ? 0
              : Number(factura.diferencia);

          return (
            <View key={factura.id} style={estilos.tarjeta}>
              <View style={estilos.cabecera}>
                <View style={estilos.flex}>
                  <Text style={estilos.proveedor}>
                    {factura.nombreProveedor}
                  </Text>
                  <Text style={estilos.numero}>
                    {factura.numero ?? 'Sin número'}
                  </Text>
                </View>
                <Pressable
                  style={[
                    estilos.estado,
                    factura.pagada
                      ? estilos.estadoPagada
                      : estilos.estadoPendiente,
                  ]}
                  onPress={() => cambiarPagada(factura)}
                >
                  <Text
                    style={
                      factura.pagada
                        ? estilos.textoPagada
                        : estilos.textoPendiente
                    }
                  >
                    {factura.pagada ? 'Pagada' : 'Pendiente'}
                  </Text>
                </Pressable>
              </View>

              <Text style={estilos.dato}>
                {formatearFecha(factura.fecha)} ·{' '}
                {factura.albaranId
                  ? 'Albarán ' + (factura.numeroAlbaran ?? 'sin número')
                  : 'Sin albarán'}
              </Text>
              <Text style={estilos.total}>
                {formatearPrecio(factura.total)}
              </Text>

              {diferencia !== 0 && (
                <View style={estilos.avisoAmarillo}>
                  <Text style={estilos.textoAvisoAmarillo}>
                    ⚠ No cuadra con el pedido: {diferencia > 0 ? '+' : ''}
                    {formatearPrecio(diferencia)}
                  </Text>
                </View>
              )}

              <View style={estilos.filaAcciones}>
                <Pressable onPress={() => verArchivo(factura)}>
                  <Text style={estilos.accion}>Ver archivo</Text>
                </Pressable>
                <Pressable onPress={() => cambiarPagada(factura)}>
                  <Text style={estilos.accion}>
                    {factura.pagada ? 'Marcar pendiente' : 'Marcar pagada'}
                  </Text>
                </Pressable>
                <Pressable onPress={() => confirmarBorrado(factura)}>
                  <Text style={estilos.borrar}>Borrar</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    marginTop: 40,
  },
  contenido: {
    padding: 16,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 8,
  },
  filaProveedores: {
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  chipElegido: {
    backgroundColor: '#1E3A5F',
    borderColor: '#1E3A5F',
  },
  textoChip: {
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
  textoChipElegido: {
    color: '#fff',
  },
  resumen: {
    backgroundColor: '#1E3A5F',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  textoResumen: {
    color: '#D6E2F0',
    fontSize: 14,
  },
  importeResumen: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    marginVertical: 2,
  },
  filtros: {
    flexDirection: 'row',
    backgroundColor: '#E4E8EE',
    borderRadius: 10,
    padding: 4,
    marginTop: 16,
  },
  filtro: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
  },
  filtroElegido: {
    backgroundColor: '#fff',
  },
  textoFiltro: {
    textAlign: 'center',
    color: '#555',
    fontWeight: 'bold',
  },
  textoFiltroElegido: {
    color: '#1E3A5F',
  },
  botonAnadir: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    marginTop: 12,
  },
  textoAnadir: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 16,
  },
  vacio: {
    color: '#555',
    textAlign: 'center',
    marginTop: 24,
  },
  tarjeta: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginTop: 12,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  flex: {
    flex: 1,
  },
  proveedor: {
    fontSize: 13,
    color: '#666',
  },
  numero: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  estado: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  estadoPagada: {
    backgroundColor: '#E3F4E8',
  },
  estadoPendiente: {
    backgroundColor: '#FDECEA',
  },
  textoPagada: {
    color: '#1B7A34',
    fontWeight: 'bold',
  },
  textoPendiente: {
    color: '#C62828',
    fontWeight: 'bold',
  },
  dato: {
    fontSize: 14,
    color: '#333',
  },
  total: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 4,
  },
  avisoAmarillo: {
    backgroundColor: '#FFF4D6',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  textoAvisoAmarillo: {
    color: '#8A5A00',
  },
  filaAcciones: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  accion: {
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
  borrar: {
    color: '#C62828',
    fontWeight: 'bold',
  },
});
