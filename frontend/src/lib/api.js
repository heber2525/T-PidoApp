import { supabase } from './supabase';

const urlApi = process.env.EXPO_PUBLIC_API_URL;

export async function peticionApi(ruta, opciones = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const respuesta = await fetch(urlApi + ruta, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
    },
  });

  if (!respuesta.ok) {
    const texto = await respuesta.text();
    throw new Error('Error ' + respuesta.status + ': ' + texto);
  }

  if (respuesta.status === 204) {
    return null;
  }

  return respuesta.json();
}
