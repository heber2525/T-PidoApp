import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { peticionApi } from '../../../lib/api';

function formatearPrecio(precio) {
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

function obtenerSaludo() {
  const hora = new Date().getHours();
  if (hora < 14) {
    return 'buenos días';
  }
  if (hora < 21) {
    return 'buenas tardes';
  }
  return 'buenas noches';
}

function describirOferta(oferta) {
  return oferta.productos
    .map((linea) => Number(linea.cantidad) + ' x ' + linea.producto.nombre)
    .join(', ');
}

function Contador({ cantidad, alRestar, alSumar }) {
  return (
    <View style={estilos.contador}>
      <Pressable style={estilos.botonCantidad} onPress={alRestar}>
        <Text style={estilos.textoCantidad}>−</Text>
      </Pressable>
      <Text style={estilos.cantidad}>{cantidad}</Text>
      <Pressable style={estilos.botonCantidad} onPress={alSumar}>
        <Text style={estilos.textoCantidad}>+</Text>
      </Pressable>
    </View>
  );
}

export default function NuevoPedido() {
  const { id, reponer, origen, albaran, diferencias } = useLocalSearchParams();
  const [proveedor, setProveedor] = useState(null);
  const [productos, setProductos] = useState([]);
  const [ofertas, setOfertas] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [cantidadesOfertas, setCantidadesOfertas] = useState({});
  const [observaciones, setObservaciones] = useState('');
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [pedidoPendiente, setPedidoPendiente] = useState(null);
  const [urlWhatsapp, setUrlWhatsapp] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, [id]);

  async function cargarDatos() {
    try {
      const datosProveedor = await peticionApi('/api/proveedores/' + id);
      const datosProductos = await peticionApi(
        '/api/proveedores/' + id + '/productos'
      );
      const datosOfertas = await peticionApi(
        '/api/proveedores/' + id + '/ofertas'
      );
      setProveedor(datosProveedor);
      setProductos(datosProductos);
      setOfertas(
        datosOfertas.filter(
          (oferta) =>
            oferta.estado === 'activa' || oferta.estado === 'termina_pronto'
        )
      );
      if (reponer) {
        const iniciales = {};
        for (const parte of reponer.split(',')) {
          const [productoId, cantidad] = parte.split('-');
          iniciales[productoId] = Number(cantidad);
        }
        setCantidades(iniciales);
        setObservaciones('Lo que faltó en el pedido nº ' + origen);
      }
    } catch (error) {
      setMensajeError('No se han podido cargar los productos');
    }
  }

  function cambiarCantidad(productoId, diferencia) {
    const actual = cantidades[productoId] ?? 0;
    setCantidades({
      ...cantidades,
      [productoId]: Math.max(0, actual + diferencia),
    });
  }

  function cambiarCantidadOferta(ofertaId, diferencia) {
    const actual = cantidadesOfertas[ofertaId] ?? 0;
    setCantidadesOfertas({
      ...cantidadesOfertas,
      [ofertaId]: Math.max(0, actual + diferencia),
    });
  }

  const lineas = productos
    .filter((producto) => (cantidades[producto.id] ?? 0) > 0)
    .map((producto) => ({
      producto: producto,
      cantidad: cantidades[producto.id],
      subtotal: cantidades[producto.id] * Number(producto.precio),
    }));

  const lineasOferta = ofertas
    .filter((oferta) => (cantidadesOfertas[oferta.id] ?? 0) > 0)
    .map((oferta) => ({
      oferta: oferta,
      cantidad: cantidadesOfertas[oferta.id],
      subtotal: cantidadesOfertas[oferta.id] * Number(oferta.precioPaquete),
    }));

  const total =
    lineas.reduce((suma, linea) => suma + linea.subtotal, 0) +
    lineasOferta.reduce((suma, linea) => suma + linea.subtotal, 0);

  const numeroElementos = lineas.length + lineasOferta.length;

  function crearMensaje() {
    let mensaje = 'Hola';
    if (proveedor.personaContacto) {
      mensaje = mensaje + ' ' + proveedor.personaContacto;
    }
    mensaje = mensaje + ', ' + obtenerSaludo() + '.\n';
    mensaje = mensaje + 'Quería hacer el siguiente pedido:\n\n';

    for (const linea of lineasOferta) {
      mensaje =
        mensaje +
        '- ' +
        linea.cantidad +
        ' x ' +
        linea.oferta.nombre +
        ' (oferta): ' +
        describirOferta(linea.oferta) +
        '\n';
    }

    for (const linea of lineas) {
      mensaje = mensaje + '- ' + linea.cantidad + ' x ' + linea.producto.nombre;
      if (linea.producto.formato) {
        mensaje = mensaje + ' (' + linea.producto.formato + ')';
      }
      mensaje = mensaje + '\n';
    }

    if (observaciones.trim() !== '') {
      mensaje = mensaje + '\nObservaciones: ' + observaciones.trim() + '\n';
    }

    mensaje = mensaje + '\nTotal estimado: ' + formatearPrecio(total) + '\n';
    mensaje = mensaje + 'Muchas gracias.';
    return mensaje;
  }

  async function enviarPorWhatsapp() {
    setMensajeError('');

    if (!proveedor.whatsapp) {
      setMensajeError(
        'Este proveedor no tiene WhatsApp. Añádelo desde Editar.'
      );
      return;
    }

    setEnviando(true);
    try {
      const pedido = await peticionApi('/api/proveedores/' + id + '/pedidos', {
        method: 'POST',
        body: JSON.stringify({
          observaciones: observaciones,
          lineas: lineas.map((linea) => ({
            productoId: linea.producto.id,
            cantidad: linea.cantidad,
          })),
          ofertas: lineasOferta.map((linea) => ({
            ofertaId: linea.oferta.id,
            cantidad: linea.cantidad,
          })),
        }),
      });
      if (albaran && diferencias) {
        await peticionApi(
          '/api/proveedores/' +
            id +
            '/pedidos/' +
            origen +
            '/albaranes/' +
            albaran +
            '/resolver',
          {
            method: 'PUT',
            body: JSON.stringify({
              diferencias: diferencias.split(',').map(Number),
              resolucion: 'pedido',
              pedidoReposicionId: pedido.id,
            }),
          }
        );
      }
      const url =
        'https://wa.me/' +
        proveedor.whatsapp +
        '?text=' +
        encodeURIComponent(crearMensaje());
      setPedidoPendiente(pedido);
      setUrlWhatsapp(url);
      await Linking.openURL(url);
    } catch (error) {
      setMensajeError('No se ha podido guardar el pedido. ' + error.message);
    }
    setEnviando(false);
  }

  async function confirmarEnvio() {
    setMensajeError('');
    try {
      await peticionApi(
        '/api/proveedores/' +
          id +
          '/pedidos/' +
          pedidoPendiente.id +
          '/confirmar',
        {
          method: 'PUT',
        }
      );
      router.back();
    } catch (error) {
      setMensajeError('No se ha podido confirmar el pedido');
    }
  }

  async function cancelarPedido() {
    setMensajeError('');
    try {
      await peticionApi(
        '/api/proveedores/' + id + '/pedidos/' + pedidoPendiente.id,
        {
          method: 'DELETE',
        }
      );
      router.back();
    } catch (error) {
      setMensajeError('No se ha podido cancelar el pedido');
    }
  }

  async function modificarPedido() {
    setMensajeError('');
    try {
      await peticionApi(
        '/api/proveedores/' + id + '/pedidos/' + pedidoPendiente.id,
        {
          method: 'DELETE',
        }
      );
      setPedidoPendiente(null);
      setRevisando(false);
    } catch (error) {
      setMensajeError('No se ha podido modificar el pedido');
    }
  }

  if (mensajeError !== '' && proveedor === null) {
    return <Text style={estilos.error}>{mensajeError}</Text>;
  }

  if (proveedor === null) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  if (pedidoPendiente !== null) {
    return (
      <View style={estilos.pantalla}>
        <Stack.Screen options={{ title: 'Confirmar envío' }} />
        <View style={estilos.contenedorConfirmar}>
          <Text style={estilos.titulo}>
            ¿Has enviado el pedido por WhatsApp?
          </Text>
          <Text style={estilos.aviso}>
            Pedido a {proveedor.nombreComercial} por{' '}
            {formatearPrecio(pedidoPendiente.total)}
          </Text>

          {mensajeError !== '' && (
            <Text style={estilos.error}>{mensajeError}</Text>
          )}

          <Pressable style={estilos.botonWhatsapp} onPress={confirmarEnvio}>
            <Text style={estilos.textoBoton}>Sí, lo he enviado</Text>
          </Pressable>

          <Pressable
            style={estilos.botonContorno}
            onPress={() => Linking.openURL(urlWhatsapp)}
          >
            <Text style={estilos.textoSecundario}>Abrir WhatsApp otra vez</Text>
          </Pressable>

          <Pressable style={estilos.botonContorno} onPress={modificarPedido}>
            <Text style={estilos.textoSecundario}>Añadir más productos</Text>
          </Pressable>

          <Pressable style={estilos.botonSecundario} onPress={cancelarPedido}>
            <Text style={estilos.textoCancelar}>Cancelar pedido</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (revisando) {
    return (
      <View style={estilos.pantalla}>
        <Stack.Screen options={{ title: 'Revisar pedido' }} />
        <ScrollView
          contentContainerStyle={estilos.contenedor}
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
        >
          <Text style={estilos.titulo}>
            Pedido a {proveedor.nombreComercial}
          </Text>

          <View style={estilos.tarjeta}>
            {lineasOferta.map((linea) => (
              <View key={'oferta-' + linea.oferta.id} style={estilos.filaCesta}>
                <View style={estilos.info}>
                  <Text style={estilos.textoCesta}>
                    {linea.cantidad} x {linea.oferta.nombre} (oferta)
                  </Text>
                  <Text style={estilos.detalle}>
                    {describirOferta(linea.oferta)}
                  </Text>
                </View>
                <Text style={estilos.importeCesta}>
                  {formatearPrecio(linea.subtotal)}
                </Text>
              </View>
            ))}
            {lineas.map((linea) => (
              <View key={linea.producto.id} style={estilos.filaCesta}>
                <Text style={estilos.textoCesta}>
                  {linea.cantidad} x {linea.producto.nombre}
                </Text>
                <Text style={estilos.importeCesta}>
                  {formatearPrecio(linea.subtotal)}
                </Text>
              </View>
            ))}
            <View style={estilos.filaTotal}>
              <Text style={estilos.textoTotal}>Total estimado</Text>
              <Text style={estilos.textoTotal}>{formatearPrecio(total)}</Text>
            </View>
          </View>

          <Text style={estilos.etiqueta}>Observaciones (opcional)</Text>
          <TextInput
            style={estilos.campo}
            value={observaciones}
            onChangeText={setObservaciones}
            placeholder="Entregar antes de las 10"
            multiline
          />

          {mensajeError !== '' && (
            <Text style={estilos.error}>{mensajeError}</Text>
          )}

          <Pressable
            style={estilos.botonWhatsapp}
            onPress={enviarPorWhatsapp}
            disabled={enviando}
          >
            {enviando ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={estilos.textoBoton}>Enviar por WhatsApp</Text>
            )}
          </Pressable>

          <Pressable
            style={estilos.botonSecundario}
            onPress={() => setRevisando(false)}
          >
            <Text style={estilos.textoSecundario}>
              Seguir añadiendo productos
            </Text>
          </Pressable>

          <Text style={estilos.aviso}>
            Se abrirá WhatsApp con el mensaje preparado. Revísalo y pulsa enviar
            en WhatsApp.
          </Text>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={estilos.pantalla}>
      <Stack.Screen options={{ title: 'Nuevo pedido' }} />

      <FlatList
        data={productos}
        keyExtractor={(producto) => producto.id.toString()}
        contentContainerStyle={estilos.lista}
        ListHeaderComponent={
          <View>
            {ofertas.length > 0 && (
              <View>
                <Text style={estilos.seccion}>Ofertas activas</Text>
                {ofertas.map((oferta) => {
                  const cantidad = cantidadesOfertas[oferta.id] ?? 0;
                  return (
                    <View
                      key={oferta.id}
                      style={[
                        estilos.filaOferta,
                        cantidad > 0 && estilos.filaElegida,
                      ]}
                    >
                      <View style={estilos.info}>
                        <Text style={estilos.nombre}>{oferta.nombre}</Text>
                        <Text style={estilos.detalle}>
                          {describirOferta(oferta)}
                        </Text>
                        <Text style={estilos.precioOferta}>
                          {formatearPrecio(oferta.precioPaquete)}
                          {Number(oferta.ahorro) > 0
                            ? ' · ahorras ' + formatearPrecio(oferta.ahorro)
                            : ''}
                        </Text>
                      </View>
                      <Contador
                        cantidad={cantidad}
                        alRestar={() => cambiarCantidadOferta(oferta.id, -1)}
                        alSumar={() => cambiarCantidadOferta(oferta.id, 1)}
                      />
                    </View>
                  );
                })}
              </View>
            )}
            <Text style={estilos.seccion}>Productos</Text>
          </View>
        }
        renderItem={({ item }) => {
          const cantidad = cantidades[item.id] ?? 0;
          return (
            <View
              style={[
                estilos.filaProducto,
                cantidad > 0 && estilos.filaElegida,
              ]}
            >
              <View style={estilos.info}>
                <Text style={estilos.nombre}>{item.nombre}</Text>
                <Text style={estilos.detalle}>
                  {formatearPrecio(item.precio)} / {item.unidad}
                  {item.formato ? ' · ' + item.formato : ''}
                </Text>
              </View>
              <Contador
                cantidad={cantidad}
                alRestar={() => cambiarCantidad(item.id, -1)}
                alSumar={() => cambiarCantidad(item.id, 1)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={estilos.vacio}>
            Este proveedor no tiene productos. Añádelos desde Productos.
          </Text>
        }
      />

      <View style={estilos.pie}>
        <View>
          <Text style={estilos.detalle}>{numeroElementos} elementos</Text>
          <Text style={estilos.totalPie}>{formatearPrecio(total)}</Text>
        </View>
        <Pressable
          style={[
            estilos.botonRevisar,
            numeroElementos === 0 && estilos.botonApagado,
          ]}
          onPress={() => setRevisando(true)}
          disabled={numeroElementos === 0}
        >
          <Text style={estilos.textoBoton}>Revisar pedido</Text>
        </Pressable>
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
  lista: {
    padding: 16,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  seccion: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#666',
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 8,
  },
  filaOferta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E8',
    borderWidth: 1,
    borderColor: '#F2D9A0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  precioOferta: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B7A34',
    marginTop: 4,
  },
  filaProducto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  filaElegida: {
    borderColor: '#1E3A5F',
  },
  info: {
    flex: 1,
  },
  nombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  detalle: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  botonCantidad: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8EDF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCantidad: {
    fontSize: 20,
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
  cantidad: {
    width: 36,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  vacio: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
  },
  pie: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E1E5EA',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  totalPie: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222',
  },
  botonRevisar: {
    backgroundColor: '#1E3A5F',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  botonApagado: {
    backgroundColor: '#A9B4C2',
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  contenedor: {
    padding: 24,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  contenedorConfirmar: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  titulo: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 16,
  },
  tarjeta: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
  },
  filaCesta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  textoCesta: {
    flex: 1,
    fontSize: 15,
    color: '#222',
  },
  importeCesta: {
    fontSize: 15,
    color: '#222',
  },
  filaTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E1E5EA',
    marginTop: 8,
    paddingTop: 10,
  },
  textoTotal: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  etiqueta: {
    fontSize: 13,
    color: '#444',
    marginTop: 20,
    marginBottom: 4,
  },
  campo: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 16,
  },
  botonWhatsapp: {
    backgroundColor: '#25A244',
    padding: 16,
    borderRadius: 10,
    marginTop: 24,
  },
  botonContorno: {
    borderWidth: 2,
    borderColor: '#1E3A5F',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  botonSecundario: {
    padding: 14,
    alignItems: 'center',
  },
  textoSecundario: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    fontSize: 15,
  },
  textoCancelar: {
    color: '#C62828',
    fontWeight: 'bold',
    fontSize: 15,
  },
  aviso: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    marginTop: 4,
  },
});
