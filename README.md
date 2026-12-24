# sebasval.dev

Mi página personal, en inglés (`/`) y español (`/es/`). Astro, sin frameworks de cliente.

El cielo de la portada se dibuja con caracteres: son los cerros que se ven desde Chihuahua, las estrellas del Yale Bright Star Catalogue a las 21:00 y la fase de la luna de hoy.

También tiene el clima de ahora: el navegador se lo pide a [Open-Meteo](https://open-meteo.com/) al abrir la página y cada 15 minutos. Si hay nubes, baja la simulación del aire (`src/scripts/storm.wasm`). Si Open-Meteo no responde, el cielo se queda despejado.

```sh
pnpm install
pnpm dev      # http://127.0.0.1:4330
pnpm build    # revisa tipos y compila a dist/
pnpm exec playwright install chromium   # solo la primera vez
pnpm test     # prueba en el navegador lo que haya en dist/
```

La simulación está escrita en [Blood](https://blood-lang.org/) 0.0.22, en `storm/`. El sitio usa el `.wasm` que está en el repo, así que Blood solo hace falta para cambiarla:

```sh
cd storm
blood test
blood build --emit cdylib --target wasm32-unknown-unknown -o ../src/scripts/storm.wasm
```

GitHub Actions corre `pnpm build` y `pnpm test` en cada PR y en `main`.

## Publicación

1. El webhook del repo manda cada push, firmado, a `coolify.sebasval.dev`. El túnel de Cloudflare solo deja pasar esa ruta.
2. Coolify revisa la firma, construye la imagen y espera a que responda antes de quitar la versión anterior.
3. Si la construcción falla, la versión anterior sigue en línea.
