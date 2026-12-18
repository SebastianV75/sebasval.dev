---
lead: Una empresa de paneles solares lleva en esta app cada instalación, de la cita a los documentos que entrega.
facts: Desde el 9 de julio de 2026. La hacemos entre dos, un compañero y yo, para un cliente real. A mí me tocan los documentos, la base de datos y los accesos.
---

## Antes era papel y Excel

La empresa llevaba cada instalación en papel y en hojas de Excel. Los documentos se llenaban a mano en Excel, uno por uno, y luego se imprimían.

Desde agosto de 2026 lo hacen en la app. La usan a diario entre 10 y 15 personas del negocio.

## Una instalación, cinco etapas

Cada instalación es un “trabajo” y pasa por cinco etapas, siempre en este orden:

```ts
const trabajoStageOrder = [
  "agenda", "visita", "cotizacion", "venta", "descargables",
] as const;
```

El técnico trabaja desde el celular y la oficina desde un área de administración. Una etapa no deja avanzar hasta que la anterior está completa. Al final salen los documentos de esa instalación: la solicitud a CFE, el contrato, el diagrama unifilar y la hoja de ubicación del cliente.

El plan inicial pedía los documentos primero, luego las cotizaciones y al final las visitas.

## Primero clientes, luego trabajos

El 10 de julio hicimos un registro de clientes. El 21 de julio el modelo cambió: según la propuesta del repositorio, la app pedía un cliente reutilizable demasiado pronto, cuando el primer contacto todavía es solo un nombre y un teléfono. La pieza central pasó a ser el trabajo, y el contacto es texto libre.

Entre el 27 y el 30 de julio se quitó el módulo de clientes completo. Después, el 12 de agosto, la base de datos pasó a exigir una sola cotización por trabajo:

```sql
create unique index if not exists quotations_one_per_trabajo_idx
  on public.quotations (trabajo_id)
  where trabajo_id is not null;
```

Las cotizaciones sueltas, sin trabajo, siguen permitidas.

## El PDF de CFE, cinco intentos en una tarde

La solicitud a CFE se manda en PDF y la app la llena. El 6 de agosto, entre las 17:06 y las 18:38:

- 17:06, HTML con Puppeteer.
- 17:14, de regreso a pdf-lib: Puppeteer no corre en entornos sin servidor como Cloudflare Workers, donde se despliega la app.
- 17:34, `@react-pdf/renderer`.
- 18:20, pdf-lib dibujando todo desde cero.
- 18:38, pdf-lib escribiendo encima de la plantilla de la solicitud, que viene dentro del código.

```ts
const pdf = await PDFDocument.load(getCfeTemplateBytes());
```

El 28 de octubre se cambió otra cosa: la solicitud pedía la ubicación en grados decimales y el PDF imprimía coordenadas UTM. Ahora imprime latitud y longitud con 9 decimales y la leyenda WGS84.

## El diagrama unifilar es una imagen por rango

El código no dibuja el diagrama. Según el número de paneles escoge una imagen:

```ts
{ key: "panels_8_9", label: "8 a 9 paneles", min: 8, max: 9, fallback: "8-paneles.png" },
```

Hay seis rangos, de 0 a 14 paneles. Con 15 o más, o sin el dato, la app pide subir el diagrama a mano para ese trabajo. También se puede reemplazar la imagen de un rango; las versiones anteriores se conservan.

## Firmar el contrato en línea

El cliente firma desde un enlace. El enlace lleva un token de 32 bytes al azar y en la base de datos solo se guarda su hash SHA-256. Dura 7 días. La firma es un PNG que el servidor revisa antes de aceptarlo: pesa hasta 512 KB, mide hasta 2000 por 1000 píxeles y tiene que traer trazo. El nombre escrito debe coincidir con el del contrato.

## Accesos

Hay tres roles: administrador, administrativo y técnico. Un técnico solo abre las visitas que tiene asignadas. El rol cuenta si viene en `app_metadata` y coincide con el del trabajador activo; el que venga en `user_metadata` no autoriza nada. La base de datos repite las reglas con RLS, como segunda barrera.

Hay 115 pruebas con `node:test`. Hoy pasan las 115.

## Lo que quitamos

- El 27 de julio quitamos la captura de voz de los formularios de visita, para simplificar la pantalla del técnico.
- Quitamos Puppeteer y `@react-pdf/renderer` el mismo día que los probamos.

## Lo que falta

- No hay integración continua: nada corre las pruebas antes de desplegar.
- No hay pruebas de punta a punta ni límites de error por ruta.
- La instalación no es una etapa: el flujo termina en los documentos.
