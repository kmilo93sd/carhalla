# Fierrazo

Juego de motos con combate en 3D para el navegador. Caes en paracaídas en una isla, recoges armas y poderes, levantas a tus compañeros y queda en pie un solo equipo. Se juega en línea o contra bots, en computador y en celular, sin crear cuenta.

![Menú de Fierrazo, con Doña Pólvora y su sidecar de cohetes](imagenes/menu.jpg)

**[Jugar ahora](https://kmilo93sd.github.io/fierrazo/)**

| | |
| --- | --- |
| ![Cayendo en paracaídas sobre la isla](imagenes/caida.jpg) | ![Pelea junto a El Faro](imagenes/faro.jpg) |
| ![Tía Voltio persigue a dos rivales por el río](imagenes/rio.jpg) | ![Los controles en un celular](imagenes/celular.jpg) |

## Jugar con amigos

1. Abre la página. Se crea una sala con su propio código en el link.
2. Toca **Copiar link de la sala** y mándalo.
3. Todos entran con ese link, y cualquiera empieza la ronda.

## Controles en computador

| Tecla | Qué hace |
| --- | --- |
| Mouse | Apuntar |
| Clic izquierdo | Metralleta |
| Clic derecho o V | Arma recogida |
| W A S D | Acelerar, frenar y doblar |
| Shift | Turbo |
| Espacio | Saltar |
| R | Poder para escapar |
| Q | Especial del piloto |
| E | Patada |
| F | Levantar a un compañero |
| L | Esconder o abrir la sala de espera |

En celular aparecen la palanca y los botones en pantalla.

## Correrlo en tu equipo

Son archivos estáticos, sin compilar nada:

```
python3 -m http.server 8000
```

Después abre `http://localhost:8000`.

## Cómo está hecho

- `js/world.js` y `js/terreno.js`: la isla, que sale de una semilla y se dibuja por trozos.
- `js/game.js` y `js/bots.js`: reglas, física y bots.
- `js/net.js`: estado compartido, anfitrión y sucesos.
- `js/red.js`: la sala. Los navegadores se conectan directo entre ellos con WebRTC. El servicio público de PeerJS solo los presenta.
- `js/models.js`, `js/build.js`, `js/fx.js` y `js/sound.js`: motos, efectos y sonidos, todos generados por código.

Al ser una conexión directa, los jugadores de una sala pueden ver la dirección IP de los demás, y algunas redes de empresa o de celular pueden bloquearla. Comparte el link solo con gente conocida.

Las librerías de terceros y sus licencias están en `LICENCIAS.md`.
