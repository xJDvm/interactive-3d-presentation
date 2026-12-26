---
name: crear-mi-presentacion
description: Empezar una presentación propia a partir del ejemplo. Úsala cuando alguien quiera contar su historia con este proyecto.
---
# Crear mi presentación

## Cómo está armado
- `src/`: el motor. No lleva textos de la historia.
- `ejemplo/`: contenido inventado, para probar y para mostrar.
- `privado/`: la historia real. Git la ignora. Si existe `privado/contenido.ts`, reemplaza al ejemplo al compilar, al grabar la voz y al publicar.

## Pasos
1. `npm ci` y `npm run privado` (copia el ejemplo a `privado/`; nunca pisa uno que ya exista).
2. Pregunta lo justo: quiénes son, quién escucha, unos 6 a 10 recuerdos y cuánto debe durar.
3. Guion con la skill `guion`. Las fotos van en `privado/public/fotos/`.
4. Voz con la skill `voz-narrador`.
5. `npm run dev`, abrir `http://localhost:8787/presentar` y recorrer todo con las flechas.
6. `npm run desplegar` (Cloudflare, con `npx wrangler login` hecho). Cambia antes `name` en `wrangler.jsonc`.

## Cuidado
- Nada de `privado/` se copia a `ejemplo/`, a `docs/` ni a un commit.
- `privado/` solo existe en esa computadora: haz una copia de seguridad. Un clon nuevo o el despliegue desde GitHub no la tienen.
- Todo lo publicado queda en una dirección sin contraseña.
