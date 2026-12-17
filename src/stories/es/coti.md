---
lead: Una foto y una nota de voz se vuelven una cotización lista para mandar.
facts: 11 y 12 de diciembre de 2026, Deskathon, en Guadalajara. En equipo; 6.º lugar de 207.
---

## Cotizar de noche

Un pintor o un plomero cotiza después de la jornada, en una libreta o en Excel. Tarda uno o dos días en mandar el precio y para entonces el cliente ya le habló a alguien más.

Con Coti manda una foto y cuenta el trabajo en un audio, como se lo contaría a su ayudante.

## La IA no pone los precios

El audio se pasa a texto. El modelo lee esa nota, mira las fotos y escoge conceptos de la lista del negocio. El precio sale de esa lista y las cuentas las hace el código. Lo que no está en la lista se queda “por confirmar en la visita”.

<figure>
  <img src="/stories/coti-quote.webp" width="1600" height="1075" loading="lazy" alt="Una cotización en Coti: cliente, conceptos con cantidad y precio, total con IVA y el botón para mandar seguimiento por WhatsApp" />
  <figcaption>Una cotización de ejemplo, con datos ficticios. Debajo de cada concepto dice de dónde salió la cantidad.</figcaption>
</figure>

## La primera medición salió mal

Escribimos diez casos de prueba: una nota, a veces una foto, y lo que debía salir. La primera vez fallaron los diez, porque el modelo no aceptaba la forma en que lo llamábamos. Con eso arreglado pasaron seis.

En tres casos agregaba trabajo que nadie pidió, como sellar grietas. Y si la nota mezclaba dos oficios, perdía lo del segundo.

Ahora solo puede escoger conceptos por su clave en la lista. Con eso pasaron los diez.

Uno de los casos es la foto de un letrero con instrucciones para engañar al modelo. También pasa.

## Lo que quitamos

A las 22:08 integramos una clave para que solo el dueño viera los costos. A las 22:10 la quitamos: era demasiado para la entrega, que era al día siguiente a mediodía.

## Después del hackathon

- Los datos pasaron de archivos a una base de datos, y cada negocio entra con su correo y ve solo lo suyo.
- Cambiamos a un modelo 20 veces más barato. Hubo que aclararle que “30 metros de muro” son metros cuadrados; después pasó los diez casos cinco veces seguidas.
- El servidor respondía en menos de 35 milisegundos, pero la red tardaba unos 300. Ahora la app pide la siguiente pantalla antes de que la toquen: abrir una cotización pasó de 661 a 13 milisegundos en la prueba.

## Lo que falta

El anticipo todavía es por transferencia y el dueño marca a mano cuando llegó. Sigue que se pueda pagar en línea.
