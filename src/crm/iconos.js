// Los iconos de línea del CRM: todos con el mismo grosor y las mismas formas redondas, para que
// puestos juntos se lean como un juego. El tamaño y el color los pone quien los usa.

const D = {
  cita: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.6v5M9.5 15.1h5"/>',
  agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4M8.6 15.2l2.2 2.1 4.4-4.4"/>',
  ir: '<path d="M9 5l7 7-7 7"/>',
  flecha: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  listo: '<path d="M5 12.6l4.6 4.5L19.2 7"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4V12l3.2 2"/>',
  pin: '<path d="M12 21c4.4-4.6 6.6-8 6.6-11a6.6 6.6 0 1 0-13.2 0c0 3 2.2 6.4 6.6 11z"/><circle cx="12" cy="10" r="2.4"/>',
  ruta: '<circle cx="6" cy="18.5" r="2.3"/><circle cx="18" cy="5.5" r="2.3"/><path d="M8.4 18.5h6.4a3.2 3.2 0 0 0 0-6.4H9.2a3.2 3.2 0 0 1 0-6.6h6.4"/>',
  dinero: '<rect x="3" y="6" width="18" height="12.5" rx="3"/><circle cx="12" cy="12.2" r="2.7"/><path d="M6.4 9.4v.01M17.6 15v.01"/>',
  recibo: '<path d="M6 3.6h12v17l-2.4-1.7-2.4 1.7-2.4-1.7-2.4 1.7L6 18.9z"/><path d="M9.2 8.4h5.6M9.2 12h5.6"/>',
  propuesta: '<path d="M7 3.5h7l4.5 4.6V18a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5z"/><path d="M13.8 3.8v4.5h4.5M8.4 13h7M8.4 16.4h4.4"/>',
  pagina: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.6"/><path d="M10.6 18.2h2.8M9.8 7.4h4.4M9.8 10.6h4.4"/>',
  mensaje: '<path d="M4 6.8A2.8 2.8 0 0 1 6.8 4h10.4A2.8 2.8 0 0 1 20 6.8v7a2.8 2.8 0 0 1-2.8 2.8h-6.4L6.6 20.2v-3.6A2.8 2.8 0 0 1 4 13.8z"/><path d="M8.2 10.4h7.6"/>',
  sistema: '<rect x="3" y="4.5" width="18" height="12.5" rx="2.8"/><path d="M6.6 11h2.8l1.7-3 2.2 5.2 1.4-2.2h2.7M9 20.4h6"/>',
  tarea: '<rect x="4" y="4" width="16" height="16" rx="4.4"/><path d="M8.3 12.4l2.6 2.5 4.9-5.2"/>',
  sigue: '<path d="M19.4 12a7.4 7.4 0 1 1-2.2-5.3"/><path d="M19.6 3.6v4h-4"/>',
  telefono: '<path d="M6.4 3.8h2.7l1.5 4-1.9 1.4a11.6 11.6 0 0 0 6.1 6.1l1.4-1.9 4 1.5v2.7a2.5 2.5 0 0 1-2.7 2.5A15.4 15.4 0 0 1 3.9 6.5a2.5 2.5 0 0 1 2.5-2.7z"/>',
  buscar: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.7 15.7l4.5 4.5"/>',
  camara: '<path d="M4.6 7.6h3l1.4-2.4h6l1.4 2.4h3a1.8 1.8 0 0 1 1.8 1.8v8a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8v-8a1.8 1.8 0 0 1 1.8-1.8z"/><circle cx="12" cy="13" r="3.4"/>',
  local: '<path d="M4.4 9.6h15.2L18 4.4H6z"/><path d="M5.6 9.8V20h12.8V9.8M10 20v-5.4h4V20"/>',
  persona: '<circle cx="12" cy="8" r="3.7"/><path d="M4.8 20c.7-3.9 3.5-6 7.2-6s6.5 2.1 7.2 6"/>',
  descarga: '<path d="M12 4v11M7.4 10.8L12 15.4l4.6-4.6M5 19.6h14"/>',
  numeros: '<path d="M5 20V12M12 20V4M19 20v-5.5"/>',
  llave: '<circle cx="8" cy="14.6" r="4.2"/><path d="M11.1 11.6l8.2-8.1M16.2 6.6l2.6 2.6"/>',
  banco: '<path d="M4 9.4L12 4.2l8 5.2zM6.2 9.8v7M12 9.8v7M17.8 9.8v7M4 19.8h16"/>',
  ojo: '<path d="M2.8 12S6.2 5.6 12 5.6 21.2 12 21.2 12 17.8 18.4 12 18.4 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.9"/>',
  cerrar: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  lapiz: '<path d="M5 19l1-4L16.2 4.8a2 2 0 0 1 2.9 2.9L9 18l-4 1zM14.4 6.6l3 3"/>',
  borrar: '<path d="M4.6 7.2h14.8M9.4 7V5.6a1.4 1.4 0 0 1 1.4-1.4h2.4a1.4 1.4 0 0 1 1.4 1.4V7M6.8 7.4l.8 11a2 2 0 0 0 2 1.8h4.8a2 2 0 0 0 2-1.8l.8-11M10.3 11.2v5M13.7 11.2v5"/>',
  puntos: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01"/>',
}

export const ico = (n, clase = '') => `<svg class="c-ico ${clase}" viewBox="0 0 24 24" aria-hidden="true">${D[n] || D.sigue}</svg>`
