---
lead: Escucha una junta y deja las notas en un archivo Markdown. Grabar y transcribir pasa en tu computadora, y el resumen también, a menos que escojas otro servicio.
facts: Desde el 17 de noviembre de 2026. Proyecto propio, en Rust, para Linux. Va en la versión 0.2.4.
---

## Lo hice para mí

Quería grabar mis clases y mis llamadas y quedarme con las notas. Lo uso para eso, en la escuela y en el día a día.

Casi todos los transcriptores mandan el audio a un servidor y regresan un resumen. Pero transcribir no es un trabajo tan pesado: un modelo ligero puede hacerlo en tu computadora. Por defecto, Hushnote hace ahí las tres cosas: grabar, transcribir y resumir. No pide cuenta. Cada junta queda en un archivo `.md` dentro de `~/Documents/Hushnote`, que se puede abrir con cualquier editor.

## Cómo funciona

El audio se graba con `pw-record`, de PipeWire, en dos pistas separadas: el micrófono (“You”) y el audio del sistema (“Them”). Por eso la transcripción dice quién habló.

Cada pista se corta en frases mientras la junta sigue:

```rust
const PAUSE: usize = (RATE as usize) * 700 / 1000;
const MAX_CHUNK: usize = (RATE as usize) * 20;
```

Una frase se cierra después de 700 milisegundos de pausa o a los 20 segundos. Antes de transcribirla, un detector de voz (Silero) revisa que haya voz. Sin él, el modelo de voz tiende a inventar texto para el silencio: “Thank you.”, “Gracias.”. Con 30 segundos de ruido de ventilador, la transcripción tardó 0.3 segundos en vez de 1.9, porque el modelo nunca llegó a correr.

La transcripción usa Parakeet v3 para español y Parakeet Unified English para inglés, con el mismo motor y los mismos modelos que usa Hex. Cada modelo pesa unos 740 MB. El resumen lo escribe un modelo local en Ollama, `qwen3:4b-instruct-2507-q4_K_M`, de 2.5 GB. Sale en cuatro secciones: puntos clave, decisiones, pendientes y preguntas abiertas.

## Qué sí sale a internet

- La descarga de los modelos, una vez, desde Hugging Face y con la suma sha256 de cada archivo.
- Una revisión de versión nueva en GitHub, una vez al día. Se puede apagar; si falla, no avisa y la app sigue igual.
- El resumen con Claude, Codex u OpenCode, solo si el usuario lo escoge. Sirve para quien no quiere usar el modelo local: Claude y Codex usan la suscripción que ya tiene, y OpenCode tiene modelos gratis. Esos tres reciben la transcripción, como lo dice la interfaz, y también las notas que escribió el usuario.

Con el modelo local, que es lo que viene por defecto, el audio, la transcripción, las notas y el resumen no salen.

## El idioma lo adivinaba mal

Parakeet v3 decide solo el idioma y no se le puede indicar. En frases cortas y sueltas a veces escribía “Sì, claro” o entendía “lo vemos Mayara”.

Ahora, antes de cada frase se le ponen hasta 5 segundos de lo que dijo la misma persona, y solo se guardan las palabras que vienen después. Si todavía salen letras que ni el español ni el inglés usan, se reintenta con 15 segundos. Cuesta unos 0.25 segundos más por frase y arregló todos los fallos que había visto sin contexto.

Probé otros modelos que sí aceptan un idioma: con español y palabras técnicas en inglés salían peor, o eran demasiado lentos en el procesador.

## Que la nota no se pierda

Mientras graba, guarda cada 15 segundos. Una caída pierde como máximo eso, más la frase que se estaba diciendo y lo que esté en cola.

El 8 de diciembre arreglé varias pérdidas de datos. Como la nota es un archivo normal, otro programa puede editarla mientras la app está abierta. Ahora, al guardar, la app compara el archivo con lo último que leyó y mezcla campo por campo. Si los dos cambiaron el mismo campo, guarda la otra versión en un archivo `(conflict).md`. Escribe en un archivo temporal y lo renombra:

```rust
let tmp = self.file.with_extension("md.tmp");
std::fs::write(&tmp, &md)?;
std::fs::rename(&tmp, &self.file)?;
```

Un resumen nuevo reemplaza al guardado solo cuando termina, y cerrar la ventana espera a que acabe la transcripción.

Dos fallos más. El 17 de noviembre: al parar la grabación, un proceso hijo podía dejar la tubería abierta y la transcripción nunca terminaba; ahora se cierra todo el grupo de procesos. El 26: en una clase sin teclado ni ratón se bloqueaba la pantalla, y Hyprland ignora los bloqueos de logind; ahora se usa el protocolo `idle-inhibit` de Wayland mientras graba.

## De juntas a clases

El 22 de noviembre agregué el modo clase: apuntes por tema, tarjetas de repaso, exportación a Anki, cuadernos por materia y un chat para preguntarle a tus notas. Entre el 17 y el 26 de noviembre salieron siete versiones, de la 0.1.0 a la 0.2.4.

## Lo que no hace

- No distingue a las personas por nombre: solo “You” y “Them”.
- No importa archivos de audio desde la interfaz. Por línea de comandos sí: `hushnote transcribe archivo.wav`, solo WAV.
- Solo español e inglés, solo Linux x86-64 con AVX2 y PipeWire.
- Sin ícono en la bandeja ni atajo global para empezar a grabar.
- Tiene 139 pruebas; 8 están marcadas para correr solo a mano.
