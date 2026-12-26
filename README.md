# Presentación 3D interactiva

Una historia contada en 3D en el navegador: un narrador animado habla con voz propia, se avanza con el teclado y, desde un código QR, cada invitado participa con su teléfono en tiempo real.

En los teléfonos se juega, se dibuja, se vota y se lanzan cosas a la pantalla. Un segundo personaje, el Heraldo, interrumpe el cuento con pruebas por puntos y corona a quien gane.

Nació como la dinámica de diapositivas de una pijamada. El contenido incluido es un ejemplo inventado.

**Hecho con** TypeScript, Three.js, Vite y Cloudflare Workers con Durable Objects (WebSockets). La música y los efectos de sonido se generan en el navegador.

## Empezar

```bash
npm ci
npm run dev        # abre http://localhost:8787/presentar
```

## Hacer la tuya

```bash
npm run privado    # copia el ejemplo a privado/, que git ignora
```

Con [Claude Code](https://claude.com/claude-code), pide «quiero hacer mi presentación»: las skills del [catálogo](.claude/skills/README.md) guían el guion, la voz y la animación.

## Qué hay

| Carpeta | Qué es |
|---|---|
| `src/` | El motor: presentación, teléfonos y servidor |
| `ejemplo/` | Contenido de muestra: textos, fotos y voz |
| `privado/` | Tu historia. No se sube; si existe, reemplaza al ejemplo |
| `.claude/skills/` | Guías para Claude |
| `herramientas/` | Voz, tiempos, pruebas y exportación |
| `docs/` | Cómo funciona |

Solo lo tuyo se duplica, en `privado/`; el motor es uno.

## Documentación

[Arquitectura](docs/arquitectura.md) · [Presentar](docs/presentar.md) · [Estructura y tiempos](docs/estructura.md) · [Teléfonos](docs/telefonos.md) · [Voces](docs/voces.md) · [Sonidos](docs/sonidos.md) · [Publicar en el portafolio](docs/portafolio.md)
