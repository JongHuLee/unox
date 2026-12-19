# UNOX v9 · Estado de la entrega
Versión publicada en https://unox-mesa.onwardcocoa4.chatgpt.site/?v=9 . Se conserva el código fuente para Node y para Cloudflare Workers con D1. Railway descartado.

## Tandas implementadas
- 1, 2, 3 y 9. Asientos fijos compartidos. El centro explica última acción, turno actual y próximo jugador. Flechas según el sentido y acciones según la mano. Dos navegadores independientes y hasta cuatro bots. Reversa observada por ambos y siguiente asiento correcto en sentido antihorario.
- 4, 5 y 6. Chat derecho plegable, mano adaptable sin desplazamiento, espectador al quedar fuera o rendirse. Se probaron 28 cartas en anchos 360 y 390. Se comprobó la salida al llegar a 30 en No Mercy.
- 8, 12, 15, 16 y 17. Las habilidades de números son opcionales. Configuración en vivo sin repartir. Un robo normal, juego de cualquier válida si la robada sirve, o pasar. Rendición y protección invisible de un segundo. Pruebas en dos sesiones con cambio de reloj, amarilla anterior tras comodín, doble clic sobre la misma ubicación y continuidad del turno.
- 7, 10, 11, 13 y 14. Se observaron los números del 10 al 0 y el mismo ganador por tiempo en dos sesiones. Pruebas de Reversa y comodín, tema Jade, guía paginada móvil y reacciones desde mesa y chat. Hay nueve diseños y cuatro categorías de reacciones.

## Verificación y continuación
Pasaron 43 pruebas del motor y la compilación. Prueba Node y tres repeticiones con Wrangler local y D1, cada una con cinco salas, veinte participantes y 120 solicitudes. Comandos en README.md. Sin datos de partidas, credenciales ni archivos auxiliares de prueba.
La prueba de interfaz fue con navegadores controlados, sin participantes humanos nuevos ni escucha física de los pitidos. Para retomar el despliegue independiente, verificar la sesión de Cloudflare, conectar solo este repositorio, publicar según README.md y correr la prueba de salas contra el dominio resultante. No se requiere un cambio de reglas ni migrar salas de la web existente.
