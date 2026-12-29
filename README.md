# VYRA · e Commerce

Prototipo local de tienda multicategoría de SmartPro. La marca, las fichas y los precios en pesos chilenos son de muestra. No hay panel administrativo ni servicios de pago, correo o despacho conectados.

## Abrir en Mac

Con Node.js 22 y npm, ejecuta Iniciar.command desde la carpeta del proyecto y abre http://127.0.0.1:3186. Para detener el servidor usa Ctrl+C. La primera ejecución instala las dependencias y requiere conexión. El lanzador copia los archivos desde KINGSTON al directorio temporal del usuario. Reinícialo para recoger cambios hechos en el SSD.

## Desarrollar

En un disco compatible con enlaces simbólicos y con Node.js 22, ejecuta npm ci y npm run dev. La dirección predeterminada de Next.js es http://localhost:3000. Usa npm run lint, npm run check y npm run build. Tras compilar, npm test ejecuta Playwright con Chrome instalado en el equipo y abre un servidor temporal en el puerto 3191.

- app/data.ts contiene las categorías, imágenes, campañas, variantes y precios.
- app/Campaign.tsx reúne las escenas, los gestos y las animaciones de GSAP y Motion.
- app/Models.tsx, app/Viewer.tsx y app/Headphones.tsx generan tres vistas de producto con Three.js y React Three Fiber. Abre Lentes Nova, Audífonos Pulse o Audífonos Bloom y elige Ver en 3D. Admite arrastre y flechas del teclado. Se requiere WebGL para girar los modelos.
- app/store.ts usa Zustand para guardar localmente los favoritos y la bolsa por producto y talla.
- app/Bag.tsx calcula la entrega de ejemplo y simula el pago. Usa datos ficticios. El formulario no guarda información de contacto, no toma datos bancarios ni crea pedidos.
- ART.md documenta la dirección visual y las instrucciones de generación de las imágenes guardadas en public/images.

Antes de vender se requiere validar la marca y el catálogo, conectar inventario y pedidos reales y calcular precios, despacho y pagos en servidor. La integración con una pasarela requiere autorización separada.

## Portada en movimiento

La portada y cada uno de los tres productos ocupan una pantalla, incluida la cabecera. Un gesto vertical, la rueda, el trackpad o las teclas de avance y retroceso de página llevan a la vista siguiente o anterior. Un giro rápido de la rueda avanza una sola vista. Una ráfaga continua cuenta como un solo gesto. El movimiento empieza con el primer giro y dura unos 185 ms. Si llega otro giro independiente antes de que termine la transición, el recorrido continúa hacia la vista siguiente. Los impulsos de la misma ráfaga y la inercia se filtran. Puedes invertir el sentido de inmediato y los pequeños rebotes se filtran. Después de Bloom aparecen las categorías y se puede recorrer el catálogo libremente. Al iniciar desde la campaña de audio aparece Pulse primero.

La flecha doble avanza una vista. **Ver producto** abre la ficha y **Explorar tienda** lleva directo al catálogo. Si la portada supera el alto disponible, se desplaza libremente y la flecha doble lleva a categorías. Al girar el dispositivo entre dos tamaños que admiten el recorrido, se conserva el producto visible. Consulta la [auditoría del desplazamiento](AUDITORIA-SCROLL.md).

app/usePageTurns.ts controla los gestos de la portada y evita saltos múltiples por la inercia del trackpad. La secuencia comparte los modelos del Estudio 3D. app/useRunway.ts mide el avance y la visibilidad, app/sequence.ts define las posiciones de cada producto y app/Flight.tsx coordina los modelos, los efectos de luz y las partículas ante una cámara ortográfica. El renderizado se detiene al salir de la portada, abrir un panel u ocultar la pestaña. Con movimiento reducido o sin WebGL queda disponible la campaña fotográfica sin recorrido adicional.

## Cinco animaciones integradas

- **Salto solar.** Sobre la foto, los lentes mantienen su posición y se detienen tras un leve giro inicial. El primer desplazamiento abre un portal de luz con profundidad, filamentos y partículas. El recorrido se invierte al subir.
- **Onda sonora.** En la vista de Pulse, toca el modelo o pulsa **Activar onda**. El ecualizador y las partículas reaccionan en el mismo lienzo, sin reproducir audio.
- **Galería orbital.** Desliza en horizontal, usa las flechas o elige una tarjeta. La galería usa perspectiva CSS y GSAP sobre botones de categoría. La rueda y los gestos verticales mantienen la navegación de la tienda.
- **Barrido láser.** Abre la ficha de Nova para ver el paso de la malla al acabado espejo. El botón de escaneo repite el efecto. **Ver en 3D** habilita el giro manual. Con movimiento reducido se muestra primero la foto.
- **Despiece magnético.** Al llegar a Bloom comienza un ciclo automático de 7,5 segundos. Las guías se extienden, se separan las almohadillas y salen en secuencia la cubierta, el aro de retención, el imán, la bobina y el diafragma. Las piezas vuelven a su sitio en orden inverso. En **Despiece 3D**, usa el deslizador o **Unir piezas** y **Separar piezas** para explorar el interior. El conjunto es una interpretación del producto ficticio.

Los efectos comparten los recursos de la tienda. Los archivos principales son `app/SolarPortal.tsx`, `app/AudioGeometry.ts`, `app/AudioFinish.ts`, `app/LightStage.tsx`, `app/OrbitalGallery.tsx`, `app/Laser.tsx` y `app/Driver.tsx`. Las pruebas de interacción están en `tests/effects.spec.ts`.

## Estudio 3D

En la portada abre **Estudio 3D** o elige el distintivo **3D** del catálogo. En el estudio se puede cambiar de producto, arrastrar, girar con las flechas, acercar, alejar, restablecer la vista y probar tres iluminaciones. La bolsa recibe el modelo elegido al pulsar **Agregar a la bolsa**. La luz solo cambia la escena. Estas representaciones se modelaron a partir de imágenes de referencia. No son mediciones exactas de productos físicos.

En dispositivos con movimiento reducido se omite el giro automático. Si falla WebGL se mantiene la compra con una foto. La portada prepara la navegación antes del primer fotograma 3D. Si el modelo tarda en cargar, se muestra el producto con su foto y sus acciones en la misma posición. Los componentes del estudio están en app/Studio.tsx y app/Viewer.tsx. La presentación y el movimiento están en app/studio.css y app/motion.ts.

Para futuras iteraciones visuales se aplicaron frontend-app-builder, creative-3d-web y motion-design desde las skills de usuario de Codex. Ejecutar la web no requiere tenerlas instaladas.

## Verificación móvil y 3D

- `app/framing.ts` calcula los límites de la silueta según la perspectiva de la cámara y la posición de cada malla visible. En el Estudio, el zoom se limita para dejar 14 px por lado en los tamaños probados. Al cambiar el ángulo, la escala vuelve de forma gradual. En pantallas cortas se reserva primero el espacio de los controles.
- Nova tiene dos caras, un canto y los ejes de las bisagras. El portal usa el borde de los textos y botones como límite lateral. Pulse reserva altura para su botón, sitúa la onda detrás de las copas y atenúa las partículas delanteras. Bloom adelanta el giro de la copa y reparte la apertura por capas.
- Al cambiar la preferencia de movimiento durante el recorrido se mantiene la ficha con su foto, precio y acciones. Al volver a activar el movimiento se recupera la parada equivalente. Desde la tienda se conserva la distancia recorrida después de la portada.
- En un lienzo compacto, la onda parte con 6.405 puntos. Si se detectan más de 14 fotogramas lentos en una muestra de 48, se dibujan 3.233 puntos. Una segunda muestra lenta reduce la resolución de la escena a un píxel por píxel CSS. Al abandonar la escena, el lienzo deja de solicitar fotogramas.

Tras compilar, `npm test -- tests/spatial.spec.ts` comprueba los márgenes del modelo renderizado, la cámara en pantallas cortas, los cambios de orientación, las pulsaciones de la onda y el cambio de movimiento en cada vista y en la tienda. Para evaluar la fluidez en un teléfono, medir 10 segundos por escena y revisar la memoria después de abrir y cerrar diez veces el Estudio. La emulación de pantalla en Chrome sirve para probar controles y geometría.
