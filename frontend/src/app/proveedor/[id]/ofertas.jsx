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
  activa: { texto: 'Activa', fondo: '#E3F4E8', color: '#1B7A34' },
  termina_pronto: {
    texto: 'Termina pronto',
    fondo: '#FFF1D6',
    color: '#9A5B00',
  },
  programada: { texto: 'Programada', fondo: '#EEEEEE', color: '#555' },
  caducada: { texto: 'Caducada', fondo: '#FBE7E7', color: '#C62828' },
};

function formatearPrecio(precio) {
  return Number(precio).toFixed(2).replace('.', ',') + ' €';
}

function formatearFecha(fecha) {
  const [anio, mes, dia] = fecha.split('-');
  return dia + '/' + mes + '/' + anio;
}

function textoDias(oferta) {
  if (oferta.estado === 'caducada') {
    return 'Terminó el ' + formatearFecha(oferta.fechaFin);
  }
  if (oferta.estado === 'programada') {
    return 'Empieza el ' + formatearFecha(oferta.fechaInicio);
  }
  if (oferta.diasRestantes === 0) {
    return 'Termina hoy';
  }
  if (oferta.diasRestantes === 1) {
    return 'Termina mañana';
  }
  return 'Quedan ' + oferta.diasRestantes + ' días';
}

export default function Ofertas() {
  const { id } = useLocalSearchParams();
  const [ofertas, setOfertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensajeError, setMensajeError] = useState('');

  useFocusEffect(
    useCallback(() => {
      cargarOfertas();
    }, [id])
  );

  async function cargarOfertas() {
    setMensajeError('');
    try {
      const datos = await peticionApi('/api/proveedores/' + id + '/ofertas');
      setOfertas(datos);
    } catch (error) {
      setMensajeError('No se han podido cargar las ofertas');
    }
    setCargando(false);
  }

  if (cargando) {
    return <ActivityIndicator size="large" style={estilos.cargando} />;
  }

  return (
    <View style={estilos.pantalla}>
      {mensajeError !== '' && <Text style={estilos.error}>{mensajeError}</Text>}

      <FlatList
        data={ofertas}
        keyExtractor={(oferta) => oferta.id.toString()}
        contentContainerStyle={estilos.lista}
        renderItem={({ item }) => {
          const estado = estados[item.estado];
          const ahorra = Number(item.ahorro) >= 0;
          const caducada = item.estado === 'caducada';

          return (
            <Link
              href={'/formulario-oferta?proveedorId=' + id + '&id=' + item.id}
              asChild
            >
              <Pressable
                style={StyleSheet.flatten([
                  estilos.tarjeta,
                  caducada && estilos.tarjetaCaducada,
                ])}
              >
                <View style={estilos.cabecera}>
                  <Text style={estilos.nombre}>{item.nombre}</Text>
                  <Text
                    style={[
                      estilos.estado,
                      { backgroundColor: estado.fondo, color: estado.color },
                    ]}
                  >
                    {estado.texto}
                  </Text>
                </View>

                <Text style={estilos.dias}>{textoDias(item)}</Text>

                <Text style={estilos.productos}>
                  {item.productos
                    .map(
                      (linea) =>
                        Number(linea.cantidad) + ' x ' + linea.producto.nombre
                    )
                    .join(' · ')}
                </Text>

                <View style={estilos.filaPrecios}>
                  <Text style={estilos.precioPaquete}>
                    {formatearPrecio(item.precioPaquete)}
                  </Text>
                  {ahorra ? (
                    <Text style={estilos.ahorro}>
                      Ahorras {formatearPrecio(item.ahorro)} (
                      {item.porcentajeAhorro} %)
                    </Text>
                  ) : (
                    <Text style={estilos.masCaro}>
                      {formatearPrecio(-Number(item.ahorro))} más caro que por
                      separado
                    </Text>
                  )}
                </View>
              </Pressable>
            </Link>
          );
        }}
        ListEmptyComponent={
          <Text style={estilos.vacio}>Este proveedor no tiene ofertas</Text>
        }
      />

      <View style={estilos.pie}>
        <Link href={'/formulario-oferta?proveedorId=' + id} asChild>
          <Pressable style={estilos.botonNuevo}>
            <Text style={estilos.textoBoton}>+ Nueva oferta</Text>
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
  tarjetaCaducada: {
    opacity: 0.6,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nombre: {
    flex: 1,
    fontSize: 17,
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
  dias: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  productos: {
    fontSize: 14,
    color: '#333',
    marginTop: 8,
  },
  filaPrecios: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  precioPaquete: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },
  ahorro: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B7A34',
  },
  masCaro: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#C62828',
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
