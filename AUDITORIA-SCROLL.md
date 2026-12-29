# Auditoría del desplazamiento de VYRA

La portada y los productos 3D avanzan de a una vista cuando caben en el alto disponible. La cabecera está incluida en esa medida. Desde las categorías, la rueda y el gesto táctil recorren la tienda libremente.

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
- Se retiró el suavizado global de Lenis. El navegador gestiona el desplazamiento de las secciones largas. Los botones, el teclado y el tacto conservan el desplazamiento suave del navegador cuando la configuración de accesibilidad lo permite.

## Cómo comprobarlo

1. Desde la portada, bajar una vista por gesto hasta llegar a las categorías. Comprobar que la cabecera y los controles se ven completos.
2. Avanzar un poco dentro de la tienda y soltar la rueda. La posición debe mantenerse. Subir hasta categorías y volver a los productos.
3. Invertir el sentido a mitad del primer cambio. Girar el celular con Nova visible.
4. Desde arriba, girar rápido la rueda durante dos segundos sin parar y soltarla. Nova debe quedarse en pantalla. Tras una pausa, otro giro lleva a Pulse.
5. Reducir la altura por debajo del contenido y recorrer la portada hasta sus botones. Al recuperar suficiente espacio, se reactivan los cambios de vista.

Las pruebas de regresión están en [tests/scroll.spec.ts](tests/scroll.spec.ts), [tests/audit.spec.ts](tests/audit.spec.ts) y [tests/pages.spec.ts](tests/pages.spec.ts). Se ejecutan junto con las demás pruebas mediante `npm run build` y `npm test`. Las pruebas de rueda sostenida e impulsos retrasados usan eventos sintéticos. Las pruebas táctiles usan emulación de Chrome.

En la revisión anterior se verificó el recorrido en el navegador local a 1315 × 955. Al bajar unos 191 px desde categorías, el contenido conservó la posición. Al subir se recuperó la entrada a categorías y después Bloom. Queda sin verificar la respuesta en dispositivos físicos iOS y Android.
