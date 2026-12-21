---
lead: "Caso de estudio: formularios que no pierden datos, un buscador que responde y menos consultas por pantalla."
facts: Diciembre de 2026, en una app que usan a diario de 10 a 15 personas de una empresa de paneles solares. La hago con un compañero.
---

## El problema

Los técnicos llenan formularios largos en la visita, desde el celular, y la oficina busca y cotiza todo el día. Dos auditorías en diciembre encontraron datos que se perdían, registros duplicados, consultas repetidas y botones difíciles de leer.

## Qué cambió

| Antes | Después |
| --- | --- |
| Si el servidor respondía con un error, el formulario se vaciaba. | Lo escrito se queda, en visitas, citas y ventas. |
| Autoguardar y enviar al mismo tiempo podía crear dos cotizaciones. | Los guardados se forman y usan la misma cotización. |
| El buscador de trabajos perdía el foco al cargar. | Sigue activo y espera 300 ms antes de buscar. |
| Cada navegación validaba la sesión dos veces. | La valida una vez. |
| La lista de trabajadores hacía una consulta por persona. | Una consulta por página de la lista. |
| Texto blanco sobre el botón verde: contraste de 2.77:1. | 4.57:1, arriba del 4.5:1 que pide WCAG AA. |

## Tres decisiones

- **Una sola fila para guardar.** Cada guardado recibe el id que creó el anterior. Bloquear el botón no habría cubierto el autoguardado.
- **Menos consultas, las mismas revisiones.** El middleware solo renueva la sesión. Cada página y cada acción siguen validando al usuario.
- **Dos verdes.** El verde de la marca se queda para acentos. Los botones con texto blanco usan uno más oscuro.

## Cómo se comprobó

Pasan 132 pruebas automáticas, además de tipos, lint y compilación. Los formularios y el buscador se probaron en un navegador con una base de datos simulada.

## En qué va

Estos cambios ya están en la rama de desarrollo y todavía no llegan a producción. Antes hay que revisarlos con datos reales. Por eso aquí no hay resultados de uso.
