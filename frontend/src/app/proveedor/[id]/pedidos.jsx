import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { peticionApi } from '../../../lib/api';

const estados = {
  pendiente: {
    texto: 'Pendiente de enviar',
    fondo: '#FFF1D6',
    color: '#9A5B00',
  },
  enviado: { texto: 'Enviado', fondo: '#E3ECF7', color: '#1E3A5F' },
  recibido: { texto: 'Recibido', fondo: '#E3F4E8', color: '#1B7A34' },
  con_incidencias: {
    texto: 'Con incidencias',
    fondo: '#FBE7E7',
    color: '#C62828',
  },
  recibido_con_incidencias: {
    texto: 'Recibido con incidencias',
    fondo: '#E3ECF7',
    color: '#1E3A5F',
  },
  cerrado: { texto: 'Cerrado', fondo: '#EEEEEE', color: '#555' },
};

function formatearPrecio(precio) {
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

function formatearFecha(fecha) {
  const d = new Date(fecha);
  return (
    d.toLocaleDateString('es-ES') +
    ' · ' +
    d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  );
}

export default function Pedidos() {
  const { id } = useLocalSearchParams();
  const [pedidos, setPedidos] = useState([]);
  const [abierto, setAbierto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  useFocusEffect(
    useCallback(() => {
      cargarPedidos();
    }, [id])
  );

  async function cargarPedidos() {
    setMensajeError('');
    try {
      const datos = await peticionApi('/api/proveedores/' + id + '/pedidos');
      setPedidos(datos);
    } catch (error) {
      setMensajeError('No se han podido cargar los pedidos');
    }
    setCargando(false);
  }

  function abrirOCerrar(pedidoId) {
    setAbierto(abierto === pedidoId ? null : pedidoId);
  }

  async function confirmar(pedidoId) {
    try {
      await peticionApi(
        '/api/proveedores/' + id + '/pedidos/' + pedidoId + '/confirmar',
        {
          method: 'PUT',
        }
      );
      cargarPedidos();
    } catch (error) {
      setMensajeError('No se ha podido confirmar el pedido');
    }
  }

  async function cancelar(pedidoId) {
    try {
      await peticionApi('/api/proveedores/' + id + '/pedidos/' + pedidoId, {
        method: 'DELETE',
      });
      cargarPedidos();
    } catch (error) {
      setMensajeError('No se ha podido cancelar el pedido');
    }
  }

  if (cargando) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  return (
    <View style={estilos.pantalla}>
      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      <FlatList
        data={pedidos}
        keyExtractor={(pedido) => pedido.id.toString()}
        contentContainerStyle={estilos.lista}
        renderItem={({ item }) => {
          const estado = estados[item.estado] ?? estados.enviado;
          return (
            <Pressable
              style={estilos.tarjeta}
              onPress={() => abrirOCerrar(item.id)}
            >
              <View style={estilos.cabecera}>
                <View>
                  <Text style={estilos.numero}>Pedido nº {item.id}</Text>
                  <Text style={estilos.fecha}>
                    {formatearFecha(item.fecha)}
                  </Text>
                </View>
                <View style={estilos.derecha}>
                  <Text style={estilos.total}>
                    {formatearPrecio(item.total)}
                  </Text>
                  <Text
                    style={[
                      estilos.estado,
                      { backgroundColor: estado.fondo, color: estado.color },
                    ]}
                  >
                    {estado.texto}
                  </Text>
                </View>
              </View>

              {abierto === item.id && (
                <View style={estilos.detalle}>
                  {item.detalles.map((linea) => (
                    <View key={linea.id} style={estilos.filaDetalle}>
                      <Text style={estilos.textoDetalle}>
                        {Number(linea.cantidad)} x {linea.producto.nombre}
                      </Text>
                      <Text style={estilos.textoDetalle}>
                        {formatearPrecio(linea.subtotal)}
                      </Text>
                    </View>
                  ))}
                  {item.observaciones ? (
                    <Text style={estilos.observaciones}>
                      Observaciones: {item.observaciones}
                    </Text>
                  ) : null}

                  {item.estado !== 'pendiente' && (
                    <Link
                      href={{
                        pathname: '/proveedor/[id]/albaran',
                        params: { id: id, pedido: item.id },
                      }}
                      asChild
                    >
                      <Pressable style={estilos.botonAlbaran}>
                        <Text style={estilos.textoBotonPequeno}>
                          {item.estado === 'enviado'
                            ? 'Comprobar albarán'
                            : item.estado === 'con_incidencias'
                              ? 'Resolver incidencias'
                              : 'Ver albarán'}
                        </Text>
                      </Pressable>
                    </Link>
                  )}

                  {item.estado === 'pendiente' && (
                    <View style={estilos.filaBotones}>
                      <Pressable
                        style={estilos.botonConfirmar}
                        onPress={() => confirmar(item.id)}
                      >
                        <Text style={estilos.textoBotonPequeno}>
                          Marcar como enviado
                        </Text>
                      </Pressable>
                      <Pressable
                        style={estilos.botonCancelar}
                        onPress={() => cancelar(item.id)}
                      >
                        <Text style={estilos.textoCancelar}>Cancelar</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Text style={estilos.vacio}>
            Todavía no has hecho pedidos a este proveedor
          </Text>
        }
      />

      <View style={estilos.pie}>
        <Link href={'/proveedor/' + id + '/nuevo-pedido'} asChild>
          <Pressable style={estilos.botonNuevo}>
            <Text style={estilos.textoBoton}>+ Nuevo pedido</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  cargando: {
    marginTop: 40,
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 16,
  },
  lista: {
    padding: 16,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  tarjeta: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 10,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  numero: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  fecha: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  derecha: {
    alignItems: 'flex-end',
  },
  total: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222',
  },
  estado: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  detalle: {
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    marginTop: 12,
    paddingTop: 8,
  },
  filaDetalle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  textoDetalle: {
    fontSize: 14,
    color: '#333',
  },
  observaciones: {
    fontSize: 13,
    color: '#666',
    marginTop: 8,
    fontStyle: 'italic',
  },
  filaBotones: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  botonConfirmar: {
    flex: 1,
    backgroundColor: '#25A244',
    padding: 10,
    borderRadius: 8,
  },
  botonCancelar: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3B3B3',
  },
  botonAlbaran: {
    backgroundColor: '#1E3A5F',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  textoBotonPequeno: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  textoCancelar: {
    color: '#C62828',
    fontWeight: 'bold',
  },
  vacio: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
  },
  pie: {
    padding: 16,
    paddingBottom: 28,
  },
  botonNuevo: {
    backgroundColor: '#1E3A5F',
    padding: 16,
    borderRadius: 10,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
