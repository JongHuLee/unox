# UNOX

Juego multijugador de descarte para 2 a 6 personas o bots. Las ilustraciones y la interfaz se hicieron para UNOX con SVG y CSS.

## Base

El motor adapta las reglas de [Avalancha](https://github.com/AMDEVDESIGN/avalancha/tree/22439bbaf157faf2268fd81edd805d944d2427b5) de AMDEVDESIGN. La distribución de los mazos, la validación de las jugadas y las prioridades de los bots se basan en los archivos deck.go, game.go, apply.go y bot.go de internal/engine. El motor de UNOX está escrito en TypeScript para Node.js 24. Agrega canto manual de última carta y penalización de dos cartas, turnos de duración configurable y chat compartido. Los nombres de los modos son UNOX Clásico y UNOX No Mercy.

## Inicio local

Con Node.js 24, ejecutá desde la raíz del proyecto

```sh
npm ci --include=dev
npm run build
npm test
npm run verify:rooms
npm start
```

Abrí http://localhost:10000 en el equipo que ejecuta el servidor. Para ingresar desde otro navegador usá HTTPS, necesario para la voz y la sesión del jugador. Compartí el enlace de la sala o el código de cinco caracteres. Cada participante usa su propia sesión de pestaña.

## Despliegue en Render

1. Subí la carpeta a un repositorio privado de GitHub con `render.yaml` en la raíz.
2. En [Render](https://dashboard.render.com/) elegí **New → Blueprint**, conectá el repositorio y revisá el plan Free. El manifiesto crea un solo Web Service para la interfaz y las dos rutas de la API.
3. El servicio escucha en el puerto que asigna Render. La ruta `/healthz` comprueba que responde y puede consultar SQLite. Al compilar, el servicio ejecuta las pruebas del motor y las de salas en un servidor temporal.
4. Una vez publicado, repetí la prueba contra el dominio real de tu servicio, reemplazando la URL del ejemplo.

```sh
npm run verify:rooms -- https://tu-servicio.onrender.com
```

La prueba crea cinco salas con dos a seis participantes cada una, alterna modos y tiempos y envía jugadas duplicadas y mensajes simultáneos. Verifica la privacidad de las manos y el aislamiento de los paquetes de voz de prueba y cierra las salas creadas. No usa micrófonos ni mide el máximo de usuarios admitidos.

## Salas y almacenamiento

- Una sola instancia de Node.js atiende varias salas. Las operaciones de cada jugada son síncronas y se valida la versión de la sala al escribir. El servidor nunca devuelve el mazo completo ni las manos ajenas. Cada sala guarda hasta 60 mensajes. Los turnos automáticos se resuelven con la próxima consulta.
- La base se inicializa automáticamente en `.data/unox.sqlite`. Las salas sin cambios caducan después de 24 horas. El plan gratuito de Render utiliza [almacenamiento temporal](https://render.com/docs/free). Un reinicio, un despliegue o la suspensión por inactividad eliminan esas partidas. La base de esta instalación es independiente de otras instancias de UNOX.
- Para guardar las partidas entre reinicios hay que montar almacenamiento persistente y configurar `UNOX_DB_PATH` dentro del disco. No escales a varias instancias con bases locales independientes.
- Ambos modos aplican un solo robo normal. Si la nueva carta no sirve, se conserva y el turno pasa automáticamente. Los acumulados y la ruleta son efectos independientes.
- El motor se encuentra en `lib/game.ts`, el servicio en `server/` y la interfaz en `app/`. Las licencias de las fuentes están en `public/`.

## Mesas y voz


El anfitrión elige Aurora, Nebulosa o Eclipse. El diseño se sincroniza con la sala y se puede cambiar durante la partida. Las animaciones respetan la preferencia de movimiento reducido.

El chat de voz requiere un navegador con permiso de micrófono. Cada participante inicia explícitamente el audio. Se intenta WebRTC directo con STUN. Si no hay un enlace directo, los navegadores intercambian fragmentos cifrados por destinatario con claves efímeras mediante la ruta /api/voz. Solo se sirven los últimos 1,55 segundos. Los fragmentos anteriores se purgan durante la actividad y las salidas. La vía de respaldo puede introducir más retardo.
