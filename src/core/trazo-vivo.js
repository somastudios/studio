// El trazo vivo dentro de la app. El motor y sus estilos son los mismos archivos de la skill
// soma-animation (`.claude/skills/soma-animation/trazo.js` y `trazo.css`): si cambian allá, se
// copian aquí tal cual.
import './trazo.js'
import hoja from './trazo.css?raw'

// La hoja de la skill se usa sin tocarla, pero encerrada en `.lamina`: sus clases son cortas
// (.ln, .luz, .lleno) y las viñetas del CRM usan esos mismos nombres para otra cosa. Los seis
// colores no se toman de `:root` (allá siguen el modo oscuro del sistema): los pone cada
// escena según su tema, en visita.css.
if (typeof document !== 'undefined' && !document.querySelector('style[data-trazo]')) {
  const css = hoja
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    .replace(/:root[^{]*\{[^{}]*\}/g, '')
    .replace(/([^{}]+)\{([^{}]*)\}/g, (_, sel, cuerpo) => {
      const s = sel
        .split(',')
        .map((x) => x.trim())
        .map((x) => (x.startsWith('.lamina') ? x : `.lamina ${x}`))
        .join(',')
      return `${s}{${cuerpo.trim()}}\n`
    })
  const st = document.createElement('style')
  st.dataset.trazo = ''
  st.textContent = css
  document.head.prepend(st)
}

export default window.Trazo
