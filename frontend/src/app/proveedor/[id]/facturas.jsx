import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { peticionApi } from '../../../lib/api';

const TAMANO_MAXIMO = 10 * 1024 * 1024;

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

function fechaAIso(texto) {
  const partes = texto.trim().split('/');
  if (partes.length !== 3) {
    return null;
  }
  const [dia, mes, anio] = partes;
  if (anio.length !== 4) {
    return null;
  }
  return anio + '-' + mes.padStart(2, '0') + '-' + dia.padStart(2, '0');
}

function textoANumero(texto) {
  if (!texto || texto.trim() === '') {
    return null;
  }
  const numero = Number(texto.replace(',', '.'));
  return isNaN(numero) ? null : numero;
}

function numeroATexto(numero) {
  if (numero === null || numero === undefined) {
    return '';
  }
  return String(numero).replace('.', ',');
}

function leerComoBase64(uri) {
  return fetch(uri)
    .then((respuesta) => respuesta.blob())
    .then(
      (blob) =>
        new Promise((resolver, rechazar) => {
          const lector = new FileReader();
          lector.onloadend = () => resolver(lector.result.split(',')[1]);
          lector.onerror = rechazar;
          lector.readAsDataURL(blob);
        })
    );
}

export default function Facturas() {
  const { id } = useLocalSearchParams();
  const rutaFacturas = '/api/proveedores/' + id + '/facturas';

  const [facturas, setFacturas] = useState([]);
  const [albaranes, setAlbaranes] = useState([]);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [vista, setVista] = useState('facturas');
  const [cargando, setCargando] = useState(true);
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  const [borrador, setBorrador] = useState(null);
  const [numero, setNumero] = useState('');
  const [fecha, setFecha] = useState('');
  const [baseImponible, setBaseImponible] = useState('');
  const [total, setTotal] = useState('');
  const [albaranId, setAlbaranId] = useState(null);

  useFocusEffect(
    useCallback(() => {
      cargar(soloPendientes);
    }, [id, soloPendientes])
  );

  async function cargar(pendientes) {
    try {
      const [listaFacturas, listaAlbaranes] = await Promise.all([
        peticionApi(rutaFacturas + '?soloPendientes=' + pendientes),
        peticionApi(rutaFacturas + '/albaranes'),
      ]);
      setFacturas(listaFacturas);
      setAlbaranes(listaAlbaranes);
    } catch (error) {
      setMensajeError('No se han podido cargar las facturas');
    }
    setCargando(false);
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
    usarImagen(resultado);
  }

  async function elegirFoto() {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });
    usarImagen(resultado);
  }

  function usarImagen(resultado) {
    if (resultado.canceled) {
      return;
    }
    const imagen = resultado.assets[0];
    const tipo = imagen.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    leerFactura(imagen.base64, tipo);
  }

  async function elegirPdf() {
    const resultado = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (resultado.canceled) {
      return;
    }
    const archivo = resultado.assets[0];
    if (archivo.size && archivo.size > TAMANO_MAXIMO) {
      setMensajeError('El PDF no puede pesar más de 10 MB');
      return;
    }
    try {
      const contenido = await leerComoBase64(archivo.uri);
      leerFactura(contenido, 'application/pdf');
    } catch (error) {
      setMensajeError('No se ha podido abrir el PDF');
    }
  }

  async function leerFactura(contenido, tipo) {
    setMensajeError('');
    setLeyendo(true);
    try {
      const datos = await peticionApi(rutaFacturas + '/leer', {
        method: 'POST',
        body: JSON.stringify({ contenido, tipo }),
      });
      setBorrador(datos);
      setNumero(datos.numero ?? '');
      setFecha(datos.fecha ?? '');
      setBaseImponible(numeroATexto(datos.baseImponible));
      setTotal(numeroATexto(datos.total));
      setAlbaranId(datos.albaranId);
    } catch (error) {
      setMensajeError('No se ha podido subir la factura');
    }
    setLeyendo(false);
  }

  function cancelar() {
    setBorrador(null);
    setMensajeError('');
  }

  async function guardar() {
    let fechaIso = null;
    if (fecha.trim() !== '') {
      fechaIso = fechaAIso(fecha);
      if (!fechaIso) {
        setMensajeError('La fecha tiene que ser dd/mm/aaaa');
        return;
      }
    }

    setGuardando(true);
    setMensajeError('');
    try {
      await peticionApi(rutaFacturas, {
        method: 'POST',
        body: JSON.stringify({
          rutaArchivo: borrador.rutaArchivo,
          tipoArchivo: borrador.tipoArchivo,
          numero: numero.trim() === '' ? null : numero.trim(),
          fecha: fechaIso,
          baseImponible: textoANumero(baseImponible),
          total: textoANumero(total),
          albaranId,
        }),
      });
      setBorrador(null);
      cargar(soloPendientes);
    } catch (error) {
      setMensajeError('No se ha podido guardar la factura');
    }
    setGuardando(false);
  }

  async function cambiarPagada(factura) {
    try {
      const actualizada = await peticionApi(
        rutaFacturas + '/' + factura.id + '/pagada',
        {
          method: 'PUT',
          body: JSON.stringify({ pagada: !factura.pagada }),
        }
      );
      if (soloPendientes && actualizada.pagada) {
        setFacturas(facturas.filter((f) => f.id !== factura.id));
      } else {
        setFacturas(
          facturas.map((f) => (f.id === factura.id ? actualizada : f))
        );
      }
    } catch (error) {
      setMensajeError('No se ha podido cambiar el estado');
    }
  }

  async function verArchivo(factura) {
    try {
      const respuesta = await peticionApi(
        rutaFacturas + '/' + factura.id + '/archivo'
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
        '?',
      () => borrar(factura)
    );
  }

  function confirmarBorradoAlbaran(albaran) {
    confirmar(
      'Borrar albarán',
      '¿Seguro que quieres borrar el albarán ' +
        (albaran.numero ?? 'sin número') +
        '? Si es el único de su pedido, el pedido vuelve a quedar como enviado.',
      () => borrarAlbaran(albaran)
    );
  }

  async function borrarAlbaran(albaran) {
    try {
      await peticionApi(rutaFacturas + '/albaranes/' + albaran.id, {
        method: 'DELETE',
      });
      cargar(soloPendientes);
    } catch (error) {
      setMensajeError('No se ha podido borrar el albarán');
    }
  }

  async function borrar(factura) {
    try {
      await peticionApi(rutaFacturas + '/' + factura.id, { method: 'DELETE' });
      setFacturas(facturas.filter((f) => f.id !== factura.id));
    } catch (error) {
      setMensajeError('No se ha podido borrar la factura');
    }
  }

  if (cargando) {
    return <ActivityIndicator style={estilos.cargando} size="large" />;
  }

  if (borrador) {
    return (
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Text style={estilos.titulo}>Revisa la factura</Text>
        {borrador.leidaPorIa ? (
          <Text style={estilos.explicacion}>
            La IA ha leído estos datos. Compruébalos antes de guardar.
          </Text>
        ) : (
          <View style={estilos.avisoAmarillo}>
            <Text style={estilos.textoAvisoAmarillo}>
              La IA no ha podido leer la factura. El archivo está subido,
              rellena tú los datos.
            </Text>
          </View>
        )}

        <Text style={estilos.etiqueta}>Número de factura</Text>
        <TextInput
          style={estilos.campo}
          value={numero}
          onChangeText={setNumero}
          placeholder="F-2026-001"
        />

        <Text style={estilos.etiqueta}>Fecha</Text>
        <TextInput
          style={estilos.campo}
          value={fecha}
          onChangeText={setFecha}
          placeholder="dd/mm/aaaa"
        />

        <Text style={estilos.etiqueta}>Base imponible (sin IVA)</Text>
        <TextInput
          style={estilos.campo}
          value={baseImponible}
          onChangeText={setBaseImponible}
          keyboardType="decimal-pad"
          placeholder="0,00"
        />

        <Text style={estilos.etiqueta}>Total (con IVA)</Text>
        <TextInput
          style={estilos.campo}
          value={total}
          onChangeText={setTotal}
          keyboardType="decimal-pad"
          placeholder="0,00"
        />

        <Text style={estilos.etiqueta}>Albarán</Text>
        {albaranes.length === 0 ? (
          <Text style={estilos.explicacion}>
            Este proveedor todavía no tiene albaranes.
          </Text>
        ) : (
          <View style={estilos.listaAlbaranes}>
            <Pressable
              style={[
                estilos.opcionAlbaran,
                albaranId === null && estilos.opcionElegida,
              ]}
              onPress={() => setAlbaranId(null)}
            >
              <Text
                style={[
                  estilos.textoOpcion,
                  albaranId === null && estilos.textoOpcionElegida,
                ]}
              >
                Sin albarán
              </Text>
            </Pressable>
            {albaranes.map((albaran) => (
              <Pressable
                key={albaran.id}
                style={[
                  estilos.opcionAlbaran,
                  albaranId === albaran.id && estilos.opcionElegida,
                ]}
                onPress={() => setAlbaranId(albaran.id)}
              >
                <Text
                  style={[
                    estilos.textoOpcion,
                    albaranId === albaran.id && estilos.textoOpcionElegida,
                  ]}
                >
                  {(albaran.numero ?? 'Sin número') +
                    ' · pedido nº ' +
                    albaran.pedidoId}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {mensajeError !== '' && (
          <Text style={estilos.error}>{mensajeError}</Text>
        )}

        <Pressable
          style={estilos.botonPrincipal}
          onPress={guardar}
          disabled={guardando}
        >
          <Text style={estilos.textoBoton}>
            {guardando ? 'Guardando...' : 'Guardar factura'}
          </Text>
        </Pressable>
        <Pressable onPress={cancelar}>
          <Text style={estilos.enlace}>Cancelar</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Text style={estilos.titulo}>Añadir factura</Text>
      <Text style={estilos.explicacion}>
        Haz una foto o sube la factura. La IA leerá los datos y la enlazará con
        su albarán.
      </Text>

      {leyendo ? (
        <View style={estilos.leyendo}>
          <ActivityIndicator size="large" />
          <Text style={estilos.textoLeyendo}>Leyendo factura...</Text>
        </View>
      ) : (
        <View style={estilos.filaBotones}>
          {Platform.OS !== 'web' && (
            <Pressable style={estilos.botonSecundario} onPress={hacerFoto}>
              <Text style={estilos.textoSecundario}>+ Foto</Text>
            </Pressable>
          )}
          <Pressable style={estilos.botonSecundario} onPress={elegirFoto}>
            <Text style={estilos.textoSecundario}>+ Galería</Text>
          </Pressable>
          <Pressable style={estilos.botonSecundario} onPress={elegirPdf}>
            <Text style={estilos.textoSecundario}>+ PDF</Text>
          </Pressable>
        </View>
      )}

      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      <View style={estilos.pestanas}>
        {['facturas', 'albaranes'].map((opcion) => (
          <Pressable
            key={opcion}
            style={[
              estilos.pestana,
              vista === opcion && estilos.pestanaElegida,
            ]}
            onPress={() => setVista(opcion)}
          >
            <Text
              style={[
                estilos.textoPestana,
                vista === opcion && estilos.textoPestanaElegida,
              ]}
            >
              {opcion === 'facturas' ? 'Facturas' : 'Albaranes'}
            </Text>
          </Pressable>
        ))}
      </View>

      {vista === 'albaranes' && albaranes.length === 0 && (
        <Text style={estilos.explicacion}>Todavía no hay albaranes.</Text>
      )}

      {vista === 'albaranes' &&
        albaranes.map((albaran) => (
          <View key={albaran.id} style={estilos.tarjeta}>
            <View style={estilos.cabecera}>
              <Text style={estilos.numero}>
                {albaran.numero ?? 'Sin número'}
              </Text>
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
                <Text style={estilos.quitar}>Borrar</Text>
              </Pressable>
            </View>
          </View>
        ))}

      {vista === 'facturas' && (
        <View style={estilos.filaFiltro}>
          <Text style={estilos.subtitulo}>Facturas</Text>
          <View style={estilos.filtro}>
            <Text style={estilos.textoFiltro}>Solo pendientes</Text>
            <Switch value={soloPendientes} onValueChange={setSoloPendientes} />
          </View>
        </View>
      )}

      {vista === 'facturas' && facturas.length === 0 && (
        <Text style={estilos.explicacion}>
          {soloPendientes
            ? 'No hay facturas pendientes de pagar.'
            : 'Todavía no hay facturas.'}
        </Text>
      )}

      {vista === 'facturas' &&
        facturas.map((factura) => {
          const diferencia =
            factura.diferencia === null || factura.diferencia === undefined
              ? 0
              : Number(factura.diferencia);

          return (
            <View key={factura.id} style={estilos.tarjeta}>
              <View style={estilos.cabecera}>
                <Text style={estilos.numero}>
                  {factura.numero ?? 'Sin número'}
                </Text>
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

              <Text style={estilos.dato}>{formatearFecha(factura.fecha)}</Text>
              <Text style={estilos.dato}>
                Base: {formatearPrecio(factura.baseImponible)} · Total:{' '}
                {formatearPrecio(factura.total)}
              </Text>
              <Text style={estilos.dato}>
                {factura.albaranId
                  ? 'Albarán ' + (factura.numeroAlbaran ?? 'sin número')
                  : 'Sin albarán'}
              </Text>

              {diferencia !== 0 && (
                <View style={estilos.avisoAmarillo}>
                  <Text style={estilos.textoAvisoAmarillo}>
                    ⚠ La base imponible no cuadra con el pedido:{' '}
                    {diferencia > 0 ? '+' : ''}
                    {formatearPrecio(diferencia)} (pedido{' '}
                    {formatearPrecio(factura.totalPedido)})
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
                  <Text style={estilos.quitar}>Borrar</Text>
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
  titulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  subtitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  explicacion: {
    fontSize: 14,
    color: '#555',
    marginTop: 6,
    marginBottom: 8,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 14,
    marginBottom: 4,
  },
  campo: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
  },
  listaAlbaranes: {
    gap: 6,
  },
  opcionAlbaran: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
  },
  opcionElegida: {
    backgroundColor: '#1E3A5F',
    borderColor: '#1E3A5F',
  },
  textoOpcion: {
    color: '#222',
  },
  textoOpcionElegida: {
    color: '#fff',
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
    marginTop: 20,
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
  textoSecundario: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  enlace: {
    color: '#1E3A5F',
    textDecorationLine: 'underline',
    textAlign: 'center',
    marginTop: 18,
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
  filaFiltro: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  pestanas: {
    flexDirection: 'row',
    backgroundColor: '#E4E8EE',
    borderRadius: 10,
    padding: 4,
    marginTop: 24,
  },
  pestana: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
  },
  pestanaElegida: {
    backgroundColor: '#fff',
  },
  textoPestana: {
    textAlign: 'center',
    color: '#555',
    fontWeight: 'bold',
  },
  textoPestanaElegida: {
    color: '#1E3A5F',
  },
  filtro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textoFiltro: {
    color: '#555',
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
    marginTop: 2,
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
  quitar: {
    color: '#C62828',
    fontWeight: 'bold',
  },
});
