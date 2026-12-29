# Auditoría del desplazamiento de VYRA

El recorrido tiene tres vistas. Inicio, Pulse y Bloom avanzan de a una pantalla cuando caben en el alto disponible. La cabecera está incluida en esa medida. Desde las categorías, la rueda y el gesto táctil recorren la tienda libremente.

## Auditoría táctil del 28 de diciembre de 2026

Se comparó la compilación local de `719721f` con la versión de tres vistas en Chrome con emulación táctil. Antes, el dedo debía recorrer 32 px y la transición suave del navegador podía descartar el siguiente gesto. Ahora, el movimiento empieza al superar 18 px verticales y comparte con la rueda una animación de 185 ms. Se procesa un avance por contacto, incluido un arrastre largo. Si se interrumpe brevemente el contacto, se filtra la repetición en el mismo sentido durante los primeros 120 ms de la transición. Es posible invertir el sentido de inmediato.

| Pantalla emulada | Primer movimiento antes → ahora | Vista completa antes → ahora | Posiciones actuales de inicio, Pulse, Bloom y categorías |
| --- | --- | --- | --- |
| 320 × 568 | 133 → 50 ms | 431 → 250 ms | 0, 507, 1.014 y 1.521 px |
| 390 × 844 | 135 → 50 ms | 498 → 249 ms | 0, 783, 1.566 y 2.349 px |
| 430 × 932 | 134 → 49 ms | 532 → 249 ms | 0, 871, 1.742 y 2.613 px |

Los tiempos corresponden a una pasada por tamaño con un deslizamiento de 120 px en cinco movimientos. Se cuentan desde el contacto hasta el primer y el último evento de desplazamiento. Incluyen el tiempo de reconocimiento del gesto y el procesamiento del navegador. El primer destino anterior era Nova y el actual es Pulse. Los valores pueden variar según el equipo.

- En los tres tamaños, el gesto de 25 px que antes se perdía llegó a Pulse. Con tres deslizamientos separados por unos 250 ms se llegó a categorías. Se comprobaron las posiciones intermedias y el regreso a la portada.
- En 390 × 844, un arrastre de 114 px desde categorías movió la tienda libremente 99 px. La inercia de vuelta desde el catálogo se detuvo a 1 px de categorías. El siguiente gesto lleva a Bloom.
- Se cambió el alto de 844 a 790 px en mitad del regreso. Antes se sobrepasaban las categorías y se llegaba a Pulse. Tras conservar el límite del catálogo, la página quedó a 1 px del destino. Al restaurar el alto en mitad de otro giro se mantuvo la vista solicitada.
- En WebKit con el perfil de iPhone 13 se verificó el controlador con eventos sintéticos y seis cambios de vista. La superficie disponible era de 390 × 664. La inercia nativa se probó en Chrome. Falta contrastar los resultados en teléfonos físicos.
- Se mantuvo Nova en la portada, en el catálogo y en el estudio. Las tres campañas horizontales comparten el mismo recorrido vertical. Las mediciones históricas de abajo corresponden a la versión que tenía una pantalla adicional para Nova.

### Comportamiento bajo carga

Las pruebas táctiles conservaron un avance por contacto incluso con dos sesiones de Chrome activas. En una ejecución con mayor carga, seis casos de rueda fallaron de forma intermitente. Se repitió la medición con una y dos pestañas. En las dos pestañas, una serie sintética programada cada 85 ms llegó a registrar intervalos de 168 y 185 ms, mayores que los 120 ms usados para distinguir giros. Eso bastó para avanzar dos vistas. Una ráfaga con tiempos de entrada definidos desde Chrome avanzó solo una. La rueda conserva su umbral para seguir aceptando giros rápidos independientes. Queda pendiente contrastar este límite con un mouse físico bajo carga.

En la última ejecución local pasaron 70 de 73 casos en paralelo, incluidos todos los táctiles. Al ejecutar por separado las tres pruebas restantes de rueda, las tres pasaron sin modificar los intervalos. Se verificaron también los tipos, ESLint y la compilación de producción.

## Respuesta a giros rápidos del 28 de diciembre de 2026

Al comparar la versión publicada `8950efc` y la corrección local en Chrome a 1440 × 900, el problema aparecía al girar de nuevo mientras cambiaba la vista. La transición nativa tardaba entre 466 y 553 ms en terminar en una prueba con giros espaciados. Los filtros adicionales de 350 y 800 ms descartaban giros independientes. Estas mediciones incluyen el tiempo de procesamiento de Chrome y pueden variar según el equipo.

| Desde la portada | Versión 8950efc | Corrección |
| --- | --- | --- |
| Cuatro giros de 100 px con unos 260 ms de separación | Nova | Categorías |
| Cuatro giros de 100 px con unos 185 ms de separación | Nova | Categorías |
| Dos giros de 3 px separados por unos 430 ms | Portada | Pulse |
| Una ráfaga rápida de nueve impulsos | Nova | Nova |
| Dos ráfagas con unos 240 ms entre ellas | Nova | Pulse |

Se usaron eventos de rueda en Chrome y pruebas de regresión. Para repetir con un mouse físico, dar cuatro giros separados por aproximadamente un cuarto de segundo y volver con cuatro giros en sentido contrario. Comprobar también que una sola ráfaga larga desde la portada termina en Nova.

## Primer ajuste de la rueda del 28 de diciembre de 2026

En Chrome a 1440 × 900 se compararon los mismos gestos antes y después de ajustar la pausa. Se usaron eventos de rueda de Chrome. Se superaron las 64 pruebas de la aplicación y se repitieron los dos casos nuevos en el servidor de desarrollo. La respuesta con un mouse físico queda pendiente de comprobación.

| Gesto desde la portada | Antes | Con el ajuste |
| --- | --- | --- |
| Dos giros de 120 px con unos 460, 595 o 760 ms entre ellos | Los tres recorridos se detenían en Nova, a 602 px. | Los tres llegan a Pulse, a 1.462 px. |
| Un giro con siete impulsos cada vez menores durante unos 1,5 s | El impulso de 7 px llevaba a Pulse. | Se detiene en Nova, a 602 px. |
| Una ráfaga rápida de once impulsos | Nova, a 602 px. | Nova, a 602 px. |

Para repetir la comprobación, dar dos giros separados por medio segundo y luego dos en sentido contrario. Desde la portada se debe llegar a Pulse y volver al inicio. A continuación, dar un solo giro rápido y dejar que la rueda se detenga. Debe quedar visible Nova.

## Revisión del 26 de diciembre de 2026

Se probó la tienda local en Chrome externo con la rueda del navegador. Para reproducir los fallos se añadieron pruebas con eventos de rueda de Chrome y gestos táctiles emulados. Las posiciones son píxeles CSS en la ventana de prueba correspondiente.

| Caso | Antes | Corrección verificada |
| --- | --- | --- |
| Giro de 120 px y rebote inverso de 13 px tras 360 ms | Vuelta al inicio en 0 px | Permanece en Nova, a 476 px. Una inversión decidida permite volver de inmediato. |
| Cinco impulsos de 100 px separados por 270 ms | Se quedaba en Nova a 476 px | El giro posterior a la pausa llega a Pulse a 1.157 px. |
| Gesto diagonal de 930 px horizontales y 810 verticales | El desplazamiento vertical residual llevaba a Nova | La portada se mantiene a 0 px. |
| Primera rueda mientras se descarga el modelo | A 540 px la página quedaba entre secciones y el recorrido no se activaba | Aparece la foto de Nova en su parada. El modelo la reemplaza sin mover la página. |
| Dos deslizamientos consecutivos durante la primera transición en 390 × 844 | Se saltaba Nova y terminaba en Pulse a 1.398 px | Se mantiene la primera parada en 576 px. |
| Deslizamiento rápido hacia arriba desde el catálogo en 390 × 844 | Atravesaba categorías y llegaba a Bloom a 2.208 px | Se detiene en la entrada de categorías, a unos 3.132 px. El siguiente gesto lleva a Bloom. |
| Recarga de Chrome en mitad de una vista | A 662 px se perdía Nova y la rueda desplazaba la portada hacia categorías | Se reserva el espacio desde el primer HTML. Se comprobó la recarga en los tres productos y 280 px dentro de la tienda. |
| Giro de 390 × 844 a 568 × 320 antes del primer fotograma 3D | La portada medía 431 px y se perdía Nova al girar. | La portada se ajusta a los 259 px disponibles. La posición de Nova pasa de 576 a 190 px y se conserva al aparecer el modelo. |

En Chrome externo a 1920 × 994 se recorrieron portada, Nova, Pulse, Bloom y categorías a 0, 662, 1.607, 2.538 y 3.600 px respectivamente. Se bajó hasta 3.858 px dentro de la tienda. Al invertir la rueda se recuperaron las cinco vistas en orden inverso. Un rebote de 12 px durante el regreso de Bloom a Pulse mantuvo Pulse visible. Al recargar en 662 px se conservó Nova.

En Chrome con emulación táctil de 390 × 844, cuatro deslizamientos llevaron de la portada a categorías. Otros cuatro devolvieron la página al inicio. En ambos sentidos las posiciones coincidieron en 0, 576, 1.398, 2.208 y 3.132 px. Se superaron las 62 pruebas de Chrome, incluidas 11 nuevas de desplazamiento. También pasaron la verificación de tipos, ESLint y la compilación de producción.

La rueda, el tacto, las teclas y las flechas internas comparten destino. Al regresar desde el catálogo se filtra la inercia del gesto que cruza el límite. Si se usa el menú o se selecciona un destino explícito se cancela el ajuste anterior. El gesto de zoom del navegador y el movimiento dentro de los diálogos mantienen su comportamiento nativo.

## Casos de regresión anteriores

| Prueba | Antes | Después |
| --- | --- | --- |
| Invertir la rueda durante el paso a Nova en 1200 × 750 | Terminaba en Nova a 501 px del inicio. | Vuelve a la portada a 0 px. |
| Bajar 95 px en 844 × 260 | La portada de 221 px quedaba fija en un espacio de 199 px. Se agregaban 597 px de recorrido. | El borde superior pasa de 61 a −34 px. Quedan 0 px de recorrido extra. |
| Girar de 390 × 844 a 844 × 390 en Nova | Aparecía Pulse. | Nova permanece visible. El desplazamiento se adapta de 576 a 242 px. |
| Mover la rueda una sola vez con impulsos decrecientes y retrasados | Podía saltar varias vistas al cargar una escena. | Un solo gesto lleva a Nova. |
| Girar la rueda rápidamente en 1440 × 900 con varios impulsos en menos de un segundo | Pasaba de la portada a Nova y seguía hasta Pulse. | Se detiene en Nova. Para llegar a Pulse hace falta otro giro. |
| Deslizar 475 px desde Nova en 390 × 844 | Al cambiar el contenido bajo el dedo, la página podía avanzar entre 95 y 285 px de más. | El gesto termina en Pulse, con menos de 2 px de diferencia respecto de su posición. |

## Correcciones

- La condición que activa los gestos también activa la posición fija y el espacio que utiliza el recorrido 3D. Cuando la portada crece, se libera el contenido y la flecha lleva a categorías. Los productos siguen disponibles en el catálogo.
- Al cambiar el tamaño de la ventana, la página recalcula la posición del producto o conserva la distancia recorrida en la tienda.
- La rueda inicia el cambio al recibir el giro. La animación tiene un límite programado de 185 ms y admite un nuevo giro independiente durante el recorrido. Los impulsos separados por menos de 120 ms se agrupan y se filtra la pérdida progresiva de fuerza de la rueda. El siguiente giro puede cambiar el destino de inmediato. No se guardan avances en cola. El catálogo mantiene el desplazamiento libre.
- Durante las vistas de una pantalla, el navegador conserva el zoom con dos dedos y la tienda controla el avance vertical. Con la imagen ampliada se recupera el desplazamiento nativo. Al retirar un botón durante la transición se libera el gesto pendiente.
- Se retiró el suavizado global de Lenis. El navegador gestiona el desplazamiento de las secciones largas. Los botones y el teclado conservan el desplazamiento suave del navegador cuando la configuración de accesibilidad lo permite. El dedo usa la misma transición que la rueda.

## Cómo comprobarlo

1. Desde la portada, bajar una vista por gesto hasta llegar a las categorías. Comprobar que la cabecera y los controles se ven completos.
2. Avanzar un poco dentro de la tienda y soltar la rueda. La posición debe mantenerse. Subir hasta categorías y volver a los productos.
3. Invertir el sentido a mitad del primer cambio. Girar el celular con Pulse visible.
4. Desde arriba, girar rápido la rueda durante dos segundos sin parar y soltarla. Pulse debe quedarse en pantalla. Otro giro independiente lleva a Bloom.
5. Reducir la altura por debajo del contenido y recorrer la portada hasta sus botones. Al recuperar suficiente espacio, se reactivan los cambios de vista.

Las pruebas de regresión están en [tests/scroll.spec.ts](tests/scroll.spec.ts), [tests/audit.spec.ts](tests/audit.spec.ts) y [tests/pages.spec.ts](tests/pages.spec.ts). Se ejecutan junto con las demás pruebas mediante `npm run build` y `npm test`. Las pruebas de rueda sostenida e impulsos retrasados usan eventos sintéticos. Las pruebas táctiles usan emulación de Chrome.

En la revisión anterior se verificó el recorrido en el navegador local a 1315 × 955. Al bajar unos 191 px desde categorías, el contenido conservó la posición. Al subir se recuperó la entrada a categorías y después Bloom. Queda sin verificar la respuesta en dispositivos físicos iOS y Android.
