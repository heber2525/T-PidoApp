import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { peticionApi } from '../../../lib/api';

const MAXIMO_PAGINAS = 5;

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

function textoDiferencia(d) {
  if (d.tipo === 'falta') {
    return 'No ha llegado (pedidas ' + Number(d.cantidadPedida) + ')';
  }
  if (d.tipo === 'cantidad') {
    return (
      'Pedidas ' +
      Number(d.cantidadPedida) +
      ', recibidas ' +
      Number(d.cantidadRecibida)
    );
  }
  if (d.tipo === 'precio') {
    const subida = Number(d.precioAlbaran) > Number(d.precioPedido);
    return (
      (subida ? '▲ ' : '▼ ') +
      formatearPrecio(d.precioPedido) +
      ' → ' +
      formatearPrecio(d.precioAlbaran)
    );
  }
  return 'No estaba en el pedido';
}

function textoResolucion(d) {
  if (d.resolucion === 'pedido') {
    return d.pedidoReposicionId
      ? '✓ Pedido otra vez en el pedido nº ' + d.pedidoReposicionId
      : '✓ Pedido otra vez';
  }
  if (d.resolucion === 'reclamado') {
    return '✓ Reclamado al proveedor';
  }
  if (d.tipo === 'precio') {
    return '✓ Precio nuevo aceptado';
  }
  return '✓ Aceptado';
}

function esFaltante(d) {
  return (
    d.tipo === 'falta' ||
    (d.tipo === 'cantidad' &&
      Number(d.cantidadRecibida) < Number(d.cantidadPedida))
  );
}

function cantidadQueFalta(d) {
  if (d.tipo === 'falta') {
    return Number(d.cantidadPedida);
  }
  return Number(d.cantidadPedida) - Number(d.cantidadRecibida);
}

export default function Albaran() {
  const { id, pedido } = useLocalSearchParams();
  const [proveedor, setProveedor] = useState(null);
  const [datosPedido, setDatosPedido] = useState(null);
  const [albaranes, setAlbaranes] = useState([]);
  const [paginas, setPaginas] = useState([]);
  const [mostrarEscaner, setMostrarEscaner] = useState(false);
  const [mostrarAnteriores, setMostrarAnteriores] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  const rutaPedido = '/api/proveedores/' + id + '/pedidos/' + pedido;

  useFocusEffect(
    useCallback(() => {
      cargarDatos();
    }, [id, pedido])
  );

  async function cargarDatos() {
    try {
      setProveedor(await peticionApi('/api/proveedores/' + id));
      setDatosPedido(await peticionApi(rutaPedido));
      setAlbaranes(await peticionApi(rutaPedido + '/albaranes'));
    } catch (error) {
      setMensajeError('No se han podido cargar los datos');
    }
  }

  async function hacerFoto() {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      setMensajeError('Necesito permiso para usar la cámara');
      return;
    }
    const resultado = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });
    anadirPaginas(resultado);
  }

  async function elegirFotos() {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
      allowsMultipleSelection: true,
      selectionLimit: MAXIMO_PAGINAS - paginas.length,
    });
    anadirPaginas(resultado);
  }

  function anadirPaginas(resultado) {
    if (resultado.canceled) {
      return;
    }
    setMensajeError('');
    setPaginas([...paginas, ...resultado.assets].slice(0, MAXIMO_PAGINAS));
  }

  function quitarPagina(indice) {
    setPaginas(paginas.filter((_, i) => i !== indice));
  }

  async function comprobar() {
    setMensajeError('');
    setLeyendo(true);
    try {
      await peticionApi(rutaPedido + '/albaranes', {
        method: 'POST',
        body: JSON.stringify({
          paginas: paginas.map((pagina) => ({
            contenido: pagina.base64,
            tipo: pagina.mimeType ?? 'image/jpeg',
          })),
        }),
      });
      setPaginas([]);
      setMostrarEscaner(false);
      await cargarDatos();
    } catch (error) {
      setMensajeError('No se ha podido leer el albarán. ' + error.message);
    }
    setLeyendo(false);
  }

  async function resolver(albaran, diferencias, resolucion) {
    setMensajeError('');
    try {
      await peticionApi(rutaPedido + '/albaranes/' + albaran.id + '/resolver', {
        method: 'PUT',
        body: JSON.stringify({
          diferencias: diferencias.map((d) => d.id),
          resolucion: resolucion,
        }),
      });
      await cargarDatos();
    } catch (error) {
      setMensajeError('No se ha podido guardar. ' + error.message);
    }
  }

  function reclamar(albaran, d) {
    let mensaje = 'Hola';
    if (proveedor.personaContacto) {
      mensaje = mensaje + ' ' + proveedor.personaContacto;
    }
    mensaje = mensaje + ', ' + obtenerSaludo() + '.\n';
    mensaje =
      mensaje +
      'En el albarán ' +
      (albaran.numero ?? '') +
      ' del pedido nº ' +
      pedido +
      ', ';
    if (d.tipo === 'precio') {
      mensaje =
        mensaje +
        d.descripcion +
        ' viene a ' +
        formatearPrecio(d.precioAlbaran) +
        ' y en el pedido estaba a ' +
        formatearPrecio(d.precioPedido) +
        '.';
    } else {
      mensaje = mensaje + 'viene ' + d.descripcion + ' y no lo había pedido.';
    }
    mensaje = mensaje + '\n¿Me lo podéis revisar, por favor? Gracias.';

    Linking.openURL(
      'https://wa.me/' +
        proveedor.whatsapp +
        '?text=' +
        encodeURIComponent(mensaje)
    );
    resolver(albaran, [d], 'reclamado');
  }

  function pedirLoQueFalta(albaran, faltantes) {
    router.push({
      pathname: '/proveedor/[id]/nuevo-pedido',
      params: {
        id: id,
        reponer: faltantes
          .map((d) => d.productoId + '-' + cantidadQueFalta(d))
          .join(','),
        origen: pedido,
        albaran: albaran.id,
        diferencias: faltantes.map((d) => d.id).join(','),
      },
    });
  }

  if (!datosPedido || !proveedor) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  const estado = datosPedido.estado;
  const ultimo = albaranes[0];
  const anteriores = albaranes.slice(1);
  const puedeEscanear =
    estado === 'enviado' || (estado === 'con_incidencias' && mostrarEscaner);

  const faltantesPendientes = ultimo
    ? ultimo.diferencias.filter((d) => esFaltante(d) && !d.resolucion)
    : [];

  function filaDiferencia(albaran, d, conBotones) {
    return (
      <View key={d.id} style={estilos.diferencia}>
        <Text style={estilos.producto}>{d.descripcion}</Text>
        <Text style={estilos.textoDiferencia}>{textoDiferencia(d)}</Text>

        {d.resolucion ? (
          <Text style={estilos.resuelta}>{textoResolucion(d)}</Text>
        ) : (
          conBotones &&
          (d.tipo === 'precio' || d.tipo === 'sobra') && (
            <View style={estilos.filaBotones}>
              <Pressable
                style={estilos.botonWhatsapp}
                onPress={() => reclamar(albaran, d)}
              >
                <Text style={estilos.textoBotonPequeno}>Reclamar</Text>
              </Pressable>
              <Pressable
                style={estilos.botonAceptar}
                onPress={() => resolver(albaran, [d], 'aceptado')}
              >
                <Text style={estilos.textoAceptar}>
                  {d.tipo === 'precio' ? 'Aceptar precio' : 'Aceptar'}
                </Text>
              </Pressable>
            </View>
          )
        )}
      </View>
    );
  }

  function tarjetaAlbaran(albaran, conBotones) {
    return (
      <View key={albaran.id} style={estilos.tarjeta}>
        <View style={estilos.cabecera}>
          <Text style={estilos.numero}>
            Albarán {albaran.numero ?? 'sin número'}
          </Text>
          <Text
            style={[
              estilos.estado,
              albaran.estado === 'correcto'
                ? estilos.estadoCorrecto
                : estilos.estadoDiferencias,
            ]}
          >
            {albaran.estado === 'correcto' ? 'Correcto' : 'Con diferencias'}
          </Text>
        </View>

        {albaran.diferencias.length === 0 ? (
          <Text style={estilos.todoBien}>
            ✓ Ha llegado todo lo que pediste y al mismo precio
          </Text>
        ) : (
          albaran.diferencias.map((d) => filaDiferencia(albaran, d, conBotones))
        )}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Text style={estilos.titulo}>Pedido nº {pedido}</Text>

      {estado === 'pendiente' && (
        <Text style={estilos.explicacion}>
          Primero envía el pedido y márcalo como enviado.
        </Text>
      )}

      {estado === 'recibido' && (
        <View style={estilos.avisoCorrecto}>
          <Text style={estilos.textoAvisoCorrecto}>
            ✓ Pedido recibido. Ha llegado todo correcto.
          </Text>
        </View>
      )}

      {estado === 'recibido_con_incidencias' && (
        <View style={estilos.avisoCerrado}>
          <Text style={estilos.textoAvisoCerrado}>
            Pedido recibido con incidencias. Todas están resueltas.
          </Text>
        </View>
      )}

      {estado === 'con_incidencias' && (
        <Text style={estilos.explicacion}>
          Resuelve cada diferencia para cerrar el pedido.
        </Text>
      )}

      {ultimo && tarjetaAlbaran(ultimo, estado === 'con_incidencias')}

      {estado === 'con_incidencias' && faltantesPendientes.length > 0 && (
        <Pressable
          style={estilos.botonPrincipal}
          onPress={() => pedirLoQueFalta(ultimo, faltantesPendientes)}
        >
          <Text style={estilos.textoBoton}>Pedir lo que falta</Text>
        </Pressable>
      )}

      {estado === 'con_incidencias' && !mostrarEscaner && (
        <Pressable onPress={() => setMostrarEscaner(true)}>
          <Text style={estilos.enlace}>
            ¿Escaneaste mal o ha llegado otro albarán? Volver a comprobar
          </Text>
        </Pressable>
      )}

      {puedeEscanear && (
        <View>
          <Text style={estilos.subtitulo}>
            {ultimo ? 'Volver a comprobar' : 'Comprobar el albarán'}
          </Text>
          <Text style={estilos.explicacion}>
            Haz una foto a cada página del albarán (máximo {MAXIMO_PAGINAS}) y
            pulsa comprobar.
          </Text>

          {paginas.map((pagina, indice) => (
            <View key={indice} style={estilos.filaPagina}>
              <Text style={estilos.textoPagina}>Página {indice + 1}</Text>
              <Pressable onPress={() => quitarPagina(indice)}>
                <Text style={estilos.quitar}>Quitar</Text>
              </Pressable>
            </View>
          ))}

          {paginas.length < MAXIMO_PAGINAS && (
            <View style={estilos.filaBotones}>
              <Pressable
                style={estilos.botonSecundario}
                onPress={hacerFoto}
                disabled={leyendo}
              >
                <Text style={estilos.textoSecundario}>+ Hacer foto</Text>
              </Pressable>
              <Pressable
                style={estilos.botonSecundario}
                onPress={elegirFotos}
                disabled={leyendo}
              >
                <Text style={estilos.textoSecundario}>+ Galería</Text>
              </Pressable>
            </View>
          )}

          {paginas.length > 0 && !leyendo && (
            <Pressable style={estilos.botonPrincipal} onPress={comprobar}>
              <Text style={estilos.textoBoton}>
                Comprobar albarán ({paginas.length}{' '}
                {paginas.length === 1 ? 'página' : 'páginas'})
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {leyendo && (
        <View style={estilos.leyendo}>
          <ActivityIndicator size="large" />
          <Text style={estilos.textoLeyendo}>Leyendo albarán…</Text>
        </View>
      )}

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      {anteriores.length > 0 && (
        <Pressable onPress={() => setMostrarAnteriores(!mostrarAnteriores)}>
          <Text style={estilos.enlace}>
            {mostrarAnteriores ? 'Ocultar' : 'Ver'} comprobaciones anteriores (
            {anteriores.length})
          </Text>
        </Pressable>
      )}

      {mostrarAnteriores &&
        anteriores.map((albaran) => tarjetaAlbaran(albaran, false))}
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
  titulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  subtitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 20,
  },
  explicacion: {
    fontSize: 14,
    color: '#555',
    marginTop: 6,
    marginBottom: 8,
  },
  avisoCorrecto: {
    backgroundColor: '#E3F4E8',
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
  },
  textoAvisoCorrecto: {
    color: '#1B7A34',
    fontWeight: 'bold',
  },
  avisoCerrado: {
    backgroundColor: '#E3ECF7',
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
  },
  textoAvisoCerrado: {
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
  enlace: {
    color: '#1E3A5F',
    textDecorationLine: 'underline',
    textAlign: 'center',
    marginTop: 18,
  },
  filaPagina: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 6,
  },
  textoPagina: {
    fontSize: 15,
    color: '#222',
  },
  quitar: {
    color: '#C62828',
    fontWeight: 'bold',
  },
  filaBotones: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  botonPrincipal: {
    backgroundColor: '#1E3A5F',
    padding: 14,
    borderRadius: 10,
    marginTop: 12,
  },
  botonWhatsapp: {
    flex: 1,
    backgroundColor: '#25A244',
    padding: 10,
    borderRadius: 8,
  },
  botonAceptar: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  botonSecundario: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  textoBoton: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  textoBotonPequeno: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  textoAceptar: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  textoSecundario: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  leyendo: {
    alignItems: 'center',
    marginTop: 24,
  },
  textoLeyendo: {
    marginTop: 8,
    color: '#555',
  },
  error: {
    color: '#C62828',
    textAlign: 'center',
    marginTop: 16,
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
    alignItems: 'center',
    marginBottom: 8,
  },
  numero: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  estado: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  estadoCorrecto: {
    backgroundColor: '#E3F4E8',
    color: '#1B7A34',
  },
  estadoDiferencias: {
    backgroundColor: '#FBE7E7',
    color: '#C62828',
  },
  todoBien: {
    color: '#1B7A34',
    fontSize: 15,
  },
  diferencia: {
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    paddingVertical: 10,
  },
  producto: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222',
  },
  textoDiferencia: {
    fontSize: 14,
    color: '#C62828',
    marginTop: 2,
  },
  resuelta: {
    fontSize: 14,
    color: '#1B7A34',
    marginTop: 4,
    fontWeight: 'bold',
  },
});
