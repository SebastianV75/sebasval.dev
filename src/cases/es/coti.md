---
lead: "Caso de estudio: de la obra a la cotización aceptada, desde el celular y con mala señal."
facts: Diciembre de 2026, después del hackathon. Una herramienta para cotizar, hecha para contratistas en México. Está en coti.sebasval.dev.
---

## El problema

Un contratista cotiza de pie, con una mano y muchas veces con mala señal. Si se pierden las fotos o el precio tarda días en salir, también se pierde el trabajo. Y el cliente no tendría que instalar nada.

## El flujo completo

- **Capturar.** Fotos, nota de voz o texto, desde el celular.
- **Revisar.** El contratista ajusta conceptos y cantidades antes de mandar.
- **Mandar.** WhatsApp se abre con el mensaje y el enlace listos. También hay PDF.
- **Aceptar.** El cliente abre el enlace, sin crear cuenta, y ahí acepta.

## Lo que lo hace aguantar

| Situación | Qué hace Coti |
| --- | --- |
| Se va la señal al enviar | La captura se queda en el celular y se manda cuando vuelve la conexión, sin duplicar la cotización. |
| Cambia una cantidad | El concepto, el subtotal y el total giran hasta su nuevo valor antes de guardar. |
| La cotización cambia después de que el cliente la abrió | Al cliente se le ofrece ver la versión nueva. |
| Se abre WhatsApp y el navegador queda atrás | La petición que marca la cotización como enviada sigue viva. |

## Seguridad

El enlace del cliente funciona como una llave. Una auditoría no encontró problemas críticos ni altos, pero sí dos lugares que podían mostrar de más: el proxy de analítica recibía el enlace completo y el registro de errores de la API guardaba datos de las consultas. Ahora el proxy solo pasa la dirección del sitio y los parámetros de las consultas quedan fuera de ese registro.

También hay límites de peticiones, y se bloquean las escrituras que vienen de otros sitios.

## Que se encuentre en Google

La portada era la única página que podía responder una búsqueda. Ahora hay [cuatro guías públicas](https://coti.sebasval.dev/guias) con plantillas que sirven sin registrarse. Las páginas privadas piden a los buscadores que no las indexen.

## Lo que falta

- Armar la cotización necesita internet: sin señal solo se guarda la captura. Tampoco se puede abrir desde cero la pantalla de nueva cotización sin conexión.
- La captura sin señal no se ha probado en un iPhone físico.
- El anticipo todavía es una transferencia que el dueño confirma a mano.
