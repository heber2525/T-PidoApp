import { supabase } from './supabase';

const urlApi = process.env.EXPO_PUBLIC_API_URL;
const urlSupabase = process.env.EXPO_PUBLIC_SUPABASE_URL;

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

export async function subirImagen(ruta, imagen) {
  return peticionApi(ruta, {
    method: 'POST',
    body: JSON.stringify({
      contenido: imagen.base64,
      tipo: imagen.mimeType ?? 'image/jpeg',
    }),
  });
}

export function urlLogo(rutaLogo) {
  if (!rutaLogo) {
    return null;
  }
  return urlSupabase + '/storage/v1/object/public/logos/' + rutaLogo;
}
