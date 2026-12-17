# sebasval.dev

Mi página personal, en inglés (`/`) y español (`/es/`). Astro, sin frameworks de cliente.

El cielo de la portada se dibuja con caracteres: son los cerros que se ven desde Chihuahua, las estrellas del Yale Bright Star Catalogue a las 21:00 y la fase de la luna de hoy.

```sh
pnpm install
pnpm dev      # http://127.0.0.1:4330
pnpm build    # revisa tipos y compila a dist/
```

Cada push a `main` se publica solo: GitHub avisa a Coolify, que construye el `Dockerfile` y reemplaza el contenedor.
