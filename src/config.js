// Conexión con el proyecto de Supabase "SOMA CRM", en la organización SOMA.
// La llave publicable está pensada para vivir en el navegador: lo que protege
// los datos son las políticas de la base (solo el equipo puede leer o escribir).

export const SUPABASE_URL = 'https://flrblwvagcgzqgogognw.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_KwR2DTZt1zsjjj2Tr9LfOA_0y_pAb8S'
export const FUNCIONES = `${SUPABASE_URL}/functions/v1`

/** Donde está publicada la app (se puede cambiar en Ajustes). De aquí sale la página del dueño. */
export const PUBLICO = 'https://somastudios.github.io/studio/'

/** Moneda y región de todo el sistema. */
export const MONEDA = 'MXN'
export const REGION = 'es-MX'

/**
 * Escenas en construcción de la presentación (ver src/visita1/espacios.js). Con `true` se
 * muestran, marcadas como «Espacio en construcción», para ver dónde irá cada cosa. Antes de
 * llevar la presentación con un cliente, déjalo en `false`.
 */
export const ESPACIOS_EN_OBRA = false

/**
 * Los minutos que se le piden al cliente en la primera visita. Salen en la lámina «Antes de
 * empezar» y en el reloj de la esquina, que corre desde que empiezan las preguntas.
 */
export const MINUTOS_VISITA = 10
