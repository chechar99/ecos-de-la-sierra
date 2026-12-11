# Ecos de la Sierra

Una aventura 3D de exploración protagonizada por **Toki**, la perrita canela y blanca de [tokigame2](https://github.com/chechar99/tokigame2). El valle es ficticio, inspirado en los ríos, quebradas y pastizales de las Sierras de Córdoba, Argentina.

## Jugar

Elegí **Iniciar aventura**. Seguí el sendero y la señal dorada hasta el río. Ladrá cerca de cada señal para despertar los ecos del agua, el viento y la piedra. La última gruta guarda un acertijo de memoria que se puede resolver por sonido o por sus señales visuales. Después del final, el valle queda abierto a la exploración libre.

- **WASD / flechas:** mover a Toki. **Mayús:** correr. **Espacio:** saltar.
- **Arrastrar sobre el paisaje:** girar la cámara. **E:** ladrar. **Esc:** pausar.
- **Pantalla táctil:** palanca izquierda para caminar, arrastre sobre el paisaje para mirar y botones de salto y ladrido.
- **Diario de campo:** consultar las pistas del recorrido, los ecos encontrados y la fauna local.
- **Ajustes:** volumen, silencio y calidad gráfica. En equipos de menor potencia conviene elegir «Media».

La posición, los ecos y las preferencias se guardan automáticamente **en el navegador actual**; no hay cuentas, servidores ni sincronización entre dispositivos. Se puede iniciar una nueva partida desde el menú de pausa. El audio comienza después de la primera interacción.

## Ejecutar en local

Requiere Node.js 22.18 o posterior y un navegador con WebGL 2.

```bash
npm ci
npm run dev
```

Abrí la dirección que imprime Vite. El inicio carga la ilustración y las fuentes; el motor Three.js se descarga recién al entrar al valle.

```bash
npm test          # guardado, accesibilidad de los destinos y animaciones
npm run build     # TypeScript y compilación para producción
npm run preview   # jugar a la compilación local
```

`dist/` es un sitio estático, sin claves de API ni servicios de terceros.

## Arte y tecnología

- **Toki:** modelo original de secciones esculpidas y color por vértice, con orejas oscuras, lista blanca en la frente, hocico, pecho, patas y punta de la cola blancos. Tiene un pañuelo serrano y animaciones de marcha, salto y ladrido.
- **Territorio:** mallas y materiales procedurales, río animado, puente, mirador, cueva transitable, vegetación nativa, cóndores y vizcachas. Instancias compartidas para los elementos repetidos.
- **Ilustración de portada:** arte digital generado para este proyecto. La ilustración es la pantalla de título; el valle jugable se renderiza en tiempo real.
- **Sonido:** ambiente, notas y efectos sintetizados con Web Audio. No se utilizan grabaciones comerciales.
- **Tipografía y motor:** Manrope y Cormorant Garamond (SIL Open Font License), Three.js (MIT). Las licencias se distribuyen en [`public/licenses`](public/licenses).

No se necesitan paquetes de arte de pago ni se reutilizan modelos, música o texturas de Nintendo.
