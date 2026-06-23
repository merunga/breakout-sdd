# GitHub Issues (demo)

Crea estos issues en el repo (`gh issue create --title "..." --body "..."`) y úsalos como punto de entrada de cada cambio con `/enrich-us <n>`. Están escritos a propósito como user stories de alto nivel: el detalle fino (velocidades, ángulos, puntos por fila) vive en `docs/game-design.md`, y el momento "wow" de la demo es ver al agente cruzar ambas fuentes al generar la spec.

---

## #1 — Scaffold del proyecto

Como desarrollador quiero un proyecto base con TypeScript, Phaser 3 y Vite funcionando, para poder construir el juego sobre una base sólida.

- Canvas de 800x600 renderizando
- Esqueleto de escenas (Boot, Game, UI)
- Testing configurado con Vitest
- `npm run dev`, `npm test` y `npm run build` funcionan

## #2 — Paleta y bola

Como jugador quiero controlar una paleta y lanzar una bola que rebote, para tener la mecánica base del juego.

- Paleta controlable con teclado y ratón, limitada al canvas
- Bola que rebota en paredes y paleta
- El ángulo de rebote depende de dónde golpea la paleta
- Si la bola sale por abajo, se pierde y se reinicia sobre la paleta

## #3 — Ladrillos

Como jugador quiero una cuadrícula de ladrillos que se destruyen al golpearlos, para tener un objetivo en el juego.

- Cuadrícula de 8x5 con colores por fila
- La bola destruye ladrillos al colisionar
- Al destruir todos los ladrillos, el jugador gana

## #4 — Puntuación y vidas

Como jugador quiero ver mi puntuación y vidas, para saber cómo voy y cuándo pierdo.

- HUD con puntos y vidas
- Cada fila de ladrillos otorga puntos distintos
- 3 vidas; al perder la bola se resta una
- Pantallas de game over y victoria con reinicio

## #5 — Power-ups (ejercicio para la audiencia)

Como jugador quiero que algunos ladrillos suelten power-ups, para añadir variedad a las partidas.

- Al menos 2 power-ups (ej.: paleta ancha, multibola)
- Caen desde el ladrillo destruido y se recogen con la paleta
- Efecto temporal con indicador visual
