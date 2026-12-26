# Arquitectura

```
docs/                    documentación
ejemplo/                 contenido de muestra: contenido.ts y public/ (fotos, voces)
privado/                 tu versión, ignorada por git; misma forma que ejemplo/
.claude/skills/          guías para Claude
src/contenido/           orden de la historia y formas del contenido
src/presentacion/        la computadora: Three.js, voz, música y teclado
src/presentacion/mundo/  personajes, escenas, cielo
src/telefono/            la página que abre el QR
src/servidor/            Worker y Durable Object que conectan todo
src/compartido/          mensajes y conexión comunes
herramientas/            generar voces, probar el servidor
```

- **Una sala por código.** Cada sala es un Durable Object con WebSockets. Guarda el momento actual, la gente, los votos y los deseos, y se borra sola a las 48 horas.
- **Manda la computadora.** La primera que abre la sala se queda con la llave; ningún teléfono puede avanzar la historia.
- **Escenas sin guardar pasos.** Cada escena se dibuja según el momento actual y el tiempo que lleva, por eso se puede retroceder o saltar.
- **Una sola noche con luz.** Los colores de cada escena están en `PALETAS` (`mundo/cielo.ts`): relleno azul, luz crema que viene del lado donde está la Luna, y hasta dos faroles cálidos por escena (`FAROLES` en `main.ts`). Los teléfonos usan los mismos tonos en `src/telefono/estilos.css`.
- **Contador.** Arriba a la izquierda, «4 de 19» y una lunita que se va llenando. Cuenta los momentos de `historia.ts`, así que se ajusta solo.
- **Agregar un momento:** se añade en `historia.ts`. Si lleva el `plano` de otro, usa su animación; si es una toma nueva, se le da una cámara en `tomaDe()` de `src/presentacion/main.ts`. Más en [estructura.md](estructura.md).

## Comprobar

`npm run tipos` revisa los tipos. Con `npm run dev` abierto, `npm run probar` ejercita el servidor con varios teléfonos simulados.

## Publicar en Cloudflare

Basta una cuenta gratis de Cloudflare, con un token por proyecto.

**A mano**, desde una computadora con la sesión de Wrangler abierta (`npx wrangler login`):

```bash
npm install && npm run desplegar
```

`privado/` no viaja con git: tiene que estar en la computadora que publica. Si falta, `desplegar` se detiene; `PUBLICAR_EJEMPLO=1` publica el ejemplo a propósito.

**Automático** (publica siempre el ejemplo, porque GitHub no tiene `privado/`), con cada push a `main` (`.github/workflows/deploy.yml`). Está apagado hasta configurar en GitHub:

1. Secretos `CLOUDFLARE_API_TOKEN` (permisos Workers Scripts:Edit y Account Settings:Read) y `CLOUDFLARE_ACCOUNT_ID`.
2. Variable `DEPLOY_ENABLED` con valor `true`.

### Costo

Está hecho para el plan gratis: 100.000 peticiones diarias, archivos estáticos ilimitados y Durable Objects con SQLite. No usa bases de datos, R2 ni nada de pago. Una noche con unas 12 personas gasta una fracción mínima. En el plan gratis, al pasar el límite el servicio se detiene hasta el día siguiente (medianoche UTC).

Las fotos quedan en una dirección pública, sin contraseña aunque oculta a los buscadores: quien tenga el enlace podrá verlas.

## Precarga

`src/presentacion/precarga.ts` corre antes de mostrar la primera escena:

1. Baja voces y fotos con reintentos y las deja en memoria (`src/compartido/recursos.ts`). Las voces quedan descomprimidas. Toda foto se pide con `recurso(src)`, que devuelve la copia en memoria.
2. Dibuja una vez cada mundo con todo a la vista. Sin esto, la tarjeta gráfica prepara cada escena al entrar y se nota un tirón.

Una textura que se arme de forma asíncrona en un mundo nuevo debe agregarse a `armando` para que la precarga la espere. Lo que se crea durante la función (luciérnagas, linternas, reacciones) necesita una muestra en el bloque «Preparar antes de empezar» de `main.ts`.

Los teléfonos reciben en cada vista la lista `precarga` con la foto que van a limpiar, y la guardan al entrar.

## Retraso entre pantalla y teléfonos

- **Toques:** el primero sale al instante; los que siguen muy rápido se juntan cada 70 ms (`alInstante` en `src/telefono/main.ts`). La posición de la luciérnaga va cada 48 ms.
- **Servidor:** lo que se ve en vivo se reparte primero y se guarda después, sin esperar al disco (`YA` en `src/servidor/sala.ts`).
- **Wi-Fi colgado:** si el servidor no contesta dos señales seguidas, una cada 3 s, se abre otra conexión.
- **Teléfono:** todas las pantallas y dibujos vienen en el primer archivo, y la foto para limpiar se baja y se dibuja al entrar.
