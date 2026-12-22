// De qué es un negocio, por su nombre: «Barbería Don Beto» es una barbería y «Mariscos El Farito»,
// un restaurante. Solo propone; quien anota siempre puede cambiarlo.

const plano = (s) =>
  ` ${String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `

// El orden importa: lo más específico va primero («salón de eventos» antes que «salón»).
// Una palabra que termina en * vale también con lo que le siga: «pizz*» es pizza y pizzería.
const PISTAS = [
  ['eventos', 'salon de eventos', 'salon de fiestas', 'eventos', 'banquete*', 'fiestas', 'quinta', 'jardin de'],
  ['dentista', 'dental*', 'dentista*', 'odonto*', 'ortodon*', 'dientes'],
  ['veterinaria', 'veterinari*', 'vet', 'mascota*', 'pet', 'pets', 'estetica canina'],
  ['optica', 'optica*', 'lentes', 'optometr*'],
  ['farmacia', 'farmaci*', 'botica'],
  ['consultorio', 'consultorio*', 'clinica*', 'medic*', 'doctor*', 'dr', 'dra', 'pediatr*', 'ginecolog*', 'laboratorio*', 'fisioterap*', 'psicolog*', 'nutri*'],
  ['barberia', 'barber*'],
  ['spa', 'spa', 'masaje*', 'bienestar', 'temazcal'],
  ['salon', 'salon de belleza', 'salon', 'estetica*', 'peluquer*', 'beauty', 'unas', 'nails', 'nail', 'hair', 'pestanas', 'lashes', 'belleza'],
  ['gimnasio', 'gym', 'gimnasio*', 'crossfit', 'fitness', 'fit', 'pilates', 'yoga', 'box', 'training'],
  ['hotel', 'hotel*', 'posada', 'hostal', 'hostel', 'motel', 'cabanas', 'suites', 'airbnb'],
  ['escuela', 'escuela*', 'academia*', 'colegio*', 'instituto*', 'kinder', 'guarderia', 'preparatoria', 'ingles', 'clases'],
  ['taqueria', 'taqueri*', 'taco*', 'birri*', 'torta*', 'torteria', 'fonda', 'pozole*', 'menud*', 'antojito*', 'gordita*', 'quesadilla*', 'lonch*', 'carnitas', 'cenaduria', 'tamal*', 'sopes', 'barbacoa', 'comida corrida', 'cocina economica'],
  ['bar', 'bar', 'cantina', 'antro', 'cervecer*', 'mezcaleri*', 'pub', 'botanero', 'billar*', 'beer', 'club', 'terraza', 'micheladas'],
  ['cafeteria', 'cafe*', 'coffee', 'panaderi*', 'reposteri*', 'pasteleri*', 'neveri*', 'heladeri*', 'crepa*', 'postre*', 'churr*', 'jugo*', 'nieves'],
  ['carniceria', 'carnice*', 'carnes', 'polleria', 'pescaderia'],
  ['restaurante', 'restaurant*', 'marisc*', 'marisqueria', 'pizz*', 'sushi', 'burger*', 'hamburgues*', 'parrilla*', 'asador', 'bistro', 'grill', 'wings', 'alitas', 'pollo*', 'cocina', 'cortes', 'bufet*', 'buffet', 'steak*', 'ceviche*', 'comida', 'trattoria', 'ramen'],
  ['ferreteria', 'ferreteri*', 'tlapaleri*', 'pinturas', 'materiales', 'herramienta*', 'plomeria', 'electrica'],
  ['papeleria', 'papeleri*', 'regalo*', 'copias', 'imprenta', 'jugueteria', 'floreria', 'novedades'],
  ['ropa', 'boutique', 'ropa', 'moda', 'zapateri*', 'calzado', 'tenis', 'sneakers', 'vestidos', 'uniformes', 'joyeria'],
  ['abarrotes', 'abarrot*', 'minisuper', 'super', 'miscelanea', 'cremeria', 'deposito', 'fruteria', 'verduleria', 'dulceria', 'mercado', 'tienda'],
].map(([giro, ...palabras]) => [giro, palabras.map((p) => (p.endsWith('*') ? ` ${p.slice(0, -1)}` : ` ${p} `))])

/** El id del giro que dice su nombre, o '' si no dice ninguno. */
export function adivinaGiro(nombre) {
  const n = plano(nombre)
  if (n.trim().length < 3) return ''
  return PISTAS.find(([, palabras]) => palabras.some((p) => n.includes(p)))?.[0] || ''
}
