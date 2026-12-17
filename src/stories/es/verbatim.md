---
lead: Llena un formato legal a partir de un montón de PDF y comprueba que cada cita exista.
facts: 28 de noviembre de 2026, hackathon Super Intelligence. Lo hice solo.
---

## Nadie firma lo que no puede revisar

En un despacho alguien lee actas, poderes y comprobantes para llenar un dictamen. Un modelo de IA puede sacar esos datos, pero si no dice de dónde salieron, el abogado tiene que leer todo otra vez antes de firmar.

Por eso en Verbatim cada dato trae tres cosas: el documento, la página y la frase textual.

## La cita la revisa el código

Un modelo también puede inventar una cita. Entonces no le pregunto si está seguro: el código abre esa página del PDF y busca la frase.

```ts
const ok = normalizarTexto(texto)
  .includes(normalizarTexto(d.cita));
```

Antes de comparar quita acentos, mayúsculas y espacios de más, para que una comilla distinta no tire una cita buena. Si la frase no está, el dato sale marcado.

<figure>
  <img src="/stories/verbatim-review.webp" width="1440" height="900" loading="lazy" alt="Pantalla de revisión de Verbatim: la tabla de datos con sus citas y, a la derecha, la página del PDF con la frase resaltada" />
  <figcaption>Un expediente de ejemplo, con datos ficticios. Arriba hay un cuadro por dato: amarillo si la cita está en el PDF, azul si la página es un escaneo y punteado si el dato no aparece.</figcaption>
</figure>

## Con los escaneos no se puede

Una página escaneada es una foto y no tiene texto donde buscar. Si la página trae menos de 20 caracteres, el dato no se da por bueno: queda en azul para que alguien lo compare a simple vista.

Así salió con los tres expedientes de prueba y un modelo de verdad:

| Expediente | Citas verificadas |
| --- | --- |
| Empresa limpia | 32 de 32 |
| Empresa con problemas | 27 de 32, las otras 5 en un poder escaneado |
| Empresa en lista | 36 de 36 |

Cada expediente costó entre 16 y 18 centavos de dólar.

## El día, según git

```text
12:56  primer commit
14:12  separo el motor del dictamen
14:28  segundo formato, sin tocar el motor
14:47  deja de llamarse Socius
15:28  rediseño la interfaz
16:41  otro rediseño, con el PDF al lado
18:41  producción servía los estilos viejos
18:45  quito el modo oscuro
19:12  último cambio
```

Separar el motor temprano fue lo que más sirvió. El segundo formato, una ficha de domicilio, es solo otra carpeta.

## Lo que no hace

- Que la frase exista no quiere decir que sea la correcta para ese campo. Por eso al final decide una persona.
- El registro público, las listas del SAT y los juicios son simulados.
- No tiene pruebas automáticas.
