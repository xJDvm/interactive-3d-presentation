---
name: animacion-por-escenas
description: Cambiar la animación 3D, las cámaras, los colores o agregar momentos. Úsala cuando lo que cambia es lo que se ve.
---
# Animación por escenas

No es un video: cada escena se dibuja en vivo según el momento actual y el tiempo, así que se puede avanzar, retroceder y saltar.

| Quiero cambiar | Archivo |
|---|---|
| Orden de escenas y momentos | `src/contenido/historia.ts` |
| Cámara y posición del narrador | `tomaDe()` en `src/presentacion/main.ts` |
| Cielos y luces | `PALETAS` en `mundo/cielo.ts`, `CIELO` y `FAROLES` en `main.ts` |
| Escenarios | `mundo/mundos.ts`, `aviones.ts`, `globo.ts` |
| Personajes | `mundo/persona.ts`, `mundo/luna.ts` |
| Lo que hace cada teléfono | `src/telefono/`, tipo `Vista` en `src/compartido/protocolo.ts` |

## Reglas
- Sincroniza con la voz usando `ritmo` (`mundo/ritmo.ts`): `ritmo.en(0.5)` es el segundo en que la frase va por la mitad. No uses segundos fijos.
- Todo debe quedar bien al entrar directo en un momento: calcula el estado desde `(momento, tm)`, sin acumular pasos.
- Para partir una frase sin reiniciar la animación, los dos momentos llevan el mismo `plano`.
- Poco texto en pantalla. Los teléfonos no le quitan protagonismo a la pantalla grande.

## Probar
`/presentar?ir=viaje-2` abre ese momento. Con `?manual`, `window.__pres` permite mover el reloj (`ir`, `avanzar`, `dibujar`) para sacar capturas. Termina con `npm run build` y, con `npm run dev` abierto, `npm run probar`.
