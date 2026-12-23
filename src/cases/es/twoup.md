---
lead: "Caso de estudio: decidir sobre un pull request escrito por un agente viendo el resultado, no solo el diff."
facts: Diciembre de 2026. App nativa para Linux y macOS, escrita en Rust. Va en la versión 0.1.0, la primera.
---

## El problema

Los agentes abren pull requests más rápido de lo que alguien puede leerlos. Un diff muestra qué líneas se movieron. No muestra si la página se ve bien ni si el agente hizo lo que le pedí.

Twoup pone primero el resultado: lo que pedí, la página antes, la página después y los números que cambiaron.

## El ciclo completo

El agente aprende los comandos una vez por proyecto: `twoup setup` me pregunta y los escribe en `AGENTS.md` o `CLAUDE.md`. Ahí se le pide mandar su trabajo cuando un pull request cambia lo que se ve o qué tan rápido es:

```sh
twoup add --repo harbor-web --pr 512 \
  --title "Show the total on the pay button" \
  --ask "Show the final total before people pay." \
  --agent "Claude Code" \
  --before http://localhost:3000/cart \
  --after http://localhost:3001/cart
```

Yo comparo las dos capturas en la ventana y contesto. El agente lee la respuesta:

```sh
twoup reply --repo harbor-web --pr 512
```

Recibe “approved”, “merged” si le hice merge desde Twoup, o “changes” con un cambio pedido por línea. Si todavía no decido, recibe “waiting”. Cuando el agente trabaja en T3 Code, Twoup también manda los cambios que pido a su hilo, si puede saber cuál es.

Con GitHub conectado, desde la ventana también puedo actuar en GitHub: hacer merge de mis pull requests, y aprobar o pedir cambios en los que esperan mi revisión.

## Decisiones

| Decisión | Qué se gana |
| --- | --- |
| La app y el agente se comunican por una carpeta de la computadora | Sin cuenta, sin servidor y sin telemetría. Lo puede usar cualquier agente que corra un comando. Sin GitHub conectado, lo único que la app busca en internet por su cuenta es si hay versión nueva, más o menos una vez al día, y se puede apagar. |
| Cada respuesta guarda la revisión que vi | Si el agente manda una revisión nueva, mi “approved” anterior ya no cuenta. En un pull request mío, un push por sí solo no lo cancela. |
| El agente puede marcar lo que cambió. Si no lo hace, Twoup compara las capturas y marca hasta cinco zonas | No tengo que andar buscando el cambio. Si esa comparación no encuentra nada, le avisa al agente para que revise las capturas. |
| Las páginas se capturan en un navegador basado en Chromium ya instalado, con el perfil vacío | Mis sesiones y cookies quedan fuera. Una página que pide iniciar sesión se tiene que mandar como imagen. |
| Los pull requests se leen y se escriben con `gh`, la herramienta de terminal de GitHub | Twoup nunca ve el token y solo escribe lo que decido en la ventana. La lista se actualiza una vez por minuto como máximo, y cada cinco minutos como máximo mientras no uso la ventana. |
| Lo que va a GitHub espera diez segundos, y el pull request se vuelve a leer justo antes de enviarlo | Mientras tanto puedo deshacerlo. Si hay commits nuevos, cambió la rama destino o apareció un motivo para no hacer merge, no se manda nada. |

## Que sea rápido

Con 200 pull requests en la bandeja, pasar al siguiente ya cabía en un cuadro a 60 Hz. Una ronda de optimización lo bajó a un tercio. Los tiempos son medianas de cinco corridas sin ventana real, en un Ryzen 7 5800X, antes de agregar la lista de GitHub:

| Medida | Antes | Después |
| --- | --- | --- |
| Pasar al siguiente pull request, percentil 95 | 3.97 ms | 1.35 ms |
| Comparar dos capturas de 2880 × 1800 con un cambio pequeño | 13.9 ms | 0.96 ms |
| Tamaño del programa | 52 MiB | 35 MiB |

Con 20 pull requests con capturas reales, pasar al siguiente tardó de 5.1 a 5.6 ms en una prueba posterior (percentil 95). El método y las demás mediciones están en [las notas de rendimiento](https://github.com/SebastianV75/twoup/blob/main/docs/PERFORMANCE.md), en inglés.

## Lo que falta

- Deshacer lo enviado. Cuando un merge o una revisión llega a GitHub, Twoup no puede revertirlo.
- Pedir cambios en un pull request mío le llega al agente, no a GitHub. Las capturas tampoco se publican ahí.
- Los hallazgos, la revisión de lo pedido contra el resultado y las líneas de tiempo solo existen en los pull requests de ejemplo que trae la app.
- Twoup no verifica lo que manda el agente: lo pedido, las páginas o imágenes a comparar y los números. Si no manda lo pedido y el pull request está ligado a un issue de GitHub, Twoup muestra lo que dice el issue.
- El agente tiene que correr en la misma computadora que la app.
- Nadie ha probado a mano la ventana ni una actualización en una Mac. Las pruebas automáticas sí corren en macOS.
- La descarga para Linux necesita x86_64 y glibc 2.39 o más nueva. La de Mac necesita macOS 13 o más nuevo y no está notarizada: macOS la bloquea la primera vez y hay que permitirla en Ajustes del Sistema.
- Nadie lo ha probado con un lector de pantalla real. Hasta ahora la accesibilidad solo se ha revisado en el árbol que expone la app.
