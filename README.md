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

La portada y cada uno de los tres productos ocupan una pantalla, incluida la cabecera. Un gesto vertical, la rueda, el trackpad o las teclas de avance y retroceso de página llevan a la vista siguiente o anterior. El giro acompaña el cambio. Después de Bloom aparecen las categorías y se puede recorrer el catálogo libremente. Al iniciar desde la campaña de audio aparece Pulse primero.

La flecha doble avanza una vista. La pausa detiene el movimiento automático. **Ver producto** abre la ficha y **Explorar tienda** lleva directo al catálogo. Si el contenido no cabe en la pantalla, la página permite desplazarse sin forzar el salto para que todos los botones sigan accesibles.

app/usePageTurns.ts controla los gestos de la portada y evita saltos múltiples por la inercia del trackpad. La secuencia comparte los modelos del Estudio 3D. app/useRunway.ts mide el avance y la visibilidad, app/sequence.ts define las posiciones de cada producto y app/Flight.tsx anima los modelos y sus aros ante una cámara ortográfica. El renderizado se detiene al salir de la portada, abrir un panel u ocultar la pestaña. Con movimiento reducido o sin WebGL queda disponible la campaña fotográfica sin recorrido adicional.

## Estudio 3D

En la portada abre **Estudio 3D** o elige el distintivo **3D** del catálogo. En el estudio se puede cambiar de producto, arrastrar, girar con las flechas, acercar, alejar, restablecer la vista y probar tres iluminaciones. La bolsa recibe el modelo elegido al pulsar **Agregar a la bolsa**. La luz solo cambia la escena. Estas representaciones se modelaron a partir de imágenes de referencia. No son mediciones exactas de productos físicos.

En dispositivos con movimiento reducido se omite el giro automático. Si falla WebGL se mantiene la compra con una foto. La portada carga la escena en segundo plano tras mostrar la campaña y solo activa el recorrido cuando se ha creado el modelo. Los componentes del estudio están en app/Studio.tsx y app/Viewer.tsx. La presentación y el movimiento están en app/studio.css y app/motion.ts.

Para futuras iteraciones visuales se aplicaron frontend-app-builder, creative-3d-web y motion-design desde las skills de usuario de Codex. Ejecutar la web no requiere tenerlas instaladas.
