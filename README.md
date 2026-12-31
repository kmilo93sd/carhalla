# Fierrazo

Juego de motos con combate en 3D para el navegador. Caes en paracaídas en una isla, recoges armas y poderes, te escondes en el pasto alto, engañas con clones, levantas a tus compañeros y queda en pie un solo equipo. Se juega en línea o contra bots, en computador y en celular, sin crear cuenta.

**[Jugar ahora](https://fierrazo.pages.dev/)** (si no abre, está también [aquí](https://kmilo93sd.github.io/fierrazo/))

[![Tráiler de Fierrazo. Toca para verlo con sonido](video/fierrazo.gif)](https://kmilo93sd.github.io/fierrazo/video/fierrazo-trailer.mp4)

El tráiler completo, con sonido, se abre al tocar la imagen.

| | |
| --- | --- |
| ![Doña Pólvora entre explosiones](imagenes/explosiones.jpg) | ![El Congrio levanta a una compañera caída](imagenes/levantar.jpg) |
| ![Marejada, el especial de El Congrio](imagenes/marejada.jpg) | ![Salto explosivo sobre los contenedores](imagenes/salto.jpg) |
| ![Cayendo en paracaídas sobre la isla](imagenes/caida.jpg) | ![Pelea junto a El Faro](imagenes/faro.jpg) |
| ![Menú para elegir piloto](imagenes/menu.jpg) | ![Los controles en un celular](imagenes/celular.jpg) |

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
| R | Poder: escapar, taparte o sacar un clon |
| Q | Especial del piloto |
| E | Patada |
| F | Levantar a un compañero |
| L | Esconder o abrir la sala de espera |

En celular aparecen la palanca y los botones en pantalla.

## Pilotos

| Piloto | Rol | Especial |
| --- | --- | --- |
| Doña Pólvora | Daño | **Castillo:** ocho cohetes que caen sobre los rivales cercanos y prenden el pasto. |
| Soplete | Daño | **Llamarada:** lanzallamas por casi tres segundos. Quema el pasto y prende el aceite. |
| Cata Tronadura | Daño | **Tiro de mina:** una carga enorme que cae donde apuntas. Bota muros y puentes. |
| El Congrio | Apoyo | **Marejada:** una ola que lanza y moja a los rivales, apaga incendios y le da 16 de vida a su equipo. |
| Tía Voltio | Apoyo | **Cortocircuito:** un rayo apaga tres motores y electrifica el agua. Su equipo gana 22 de escudo. |
| Doña Parche | Apoyo | **Posta:** deja un círculo que cura a su equipo y levanta solo a los caídos. |
| Don Kilo | Tanque | **Aplanadora:** tres segundos a fondo: choca al doble, recibe la mitad y atraviesa muros. |
| Tita Imán | Tanque | **Electroimán:** atrae a los rivales cercanos y no los deja arrancar. |
| Maestro Adobe | Tanque | **Muro:** un muro que tapa tiros por nueve segundos, y escudo para su equipo. |
| Zorzal | Explorador | **Estela:** turbo que deja una pared de fuego. Prende el pasto y el aceite. |
| El Volantín | Explorador | **Vista aérea:** tu equipo ve a los rivales aunque se escondan, y les pega 20% más. |
| El Sereno | Explorador | **Ronda nocturna:** tú y los tuyos se vuelven invisibles. El primer ataque pega más. |

En un equipo nadie repite piloto. El menú dice con quién combina cada uno.

## Lo que cambia la pelea

- **Pasto alto:** adentro no te ven. Si te mueves se agita, y si disparas te delatas.
- **Clon:** sale hacia la mira, se porta como tú, pega un cuarto y se esfuma al primer golpe.
- **Fuego:** quema el pasto, el aceite y hace saltar barriles. La ola de El Congrio lo apaga.
- **Agua:** la corriente de Tía Voltio golpea a todos los que estén mojados.
- **Escenario:** cajas, cercas, puestos, muros bajos y puentes se rompen para todos por el resto de la ronda.

## Correrlo en tu equipo

Son archivos estáticos, sin compilar nada:

```
python3 -m http.server 8000
```

Después abre `http://localhost:8000`.

## Cómo está hecho

- `js/world.js` y `js/terreno.js`: la isla, que sale de una semilla y se dibuja por trozos.
- `js/game.js` y `js/bots.js`: reglas, física y bots.
- `js/entorno.js`: pasto, fuego y cosas que se rompen.
- `js/net.js`: estado compartido, anfitrión y sucesos.
- `js/red.js`: la sala. Los navegadores se conectan directo entre ellos con WebRTC. El servicio público de PeerJS solo los presenta.
- `js/models.js`, `js/build.js`, `js/fx.js` y `js/sound.js`: motos, efectos y sonidos, todos generados por código.
- `relevo/index.js` y `wrangler.jsonc`: el relevo, un Worker de Cloudflare que pasa los mensajes cuando dos redes no se conectan directo. No guarda nada y cabe en el plan gratis.

Al ser una conexión directa, los jugadores de una sala pueden ver la dirección IP de los demás. Comparte el link solo con gente conocida.

Las librerías de terceros y sus licencias están en `LICENCIAS.md`.
