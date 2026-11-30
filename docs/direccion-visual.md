# Dirección visual de TurnoFlow / Velune Nodo

Documento de referencia para las tareas de estética (34 a 38 del BACKLOG). Lo armó Claude el 30/11/2026 a pedido de Matias ("más moderno") después de una búsqueda rápida de qué funciona en páginas de venta y de reservas para negocios de belleza y bienestar.

## Qué encontramos (y con qué cuidado leerlo)
Las cifras salen de blogs de empresas que venden software o diseño web, así que sirven de **orientación**, no de ley.

1. **Se mira desde el celular.** Más del 64 % de quienes entran a sitios de salones lo hacen desde el celular (Zenoti), y 8 de cada 10 clientas quieren reservar y recibir recordatorios desde el celular. → Todo se diseña primero para 390 px.
2. **Rápido y con un solo objetivo.** Las mejores páginas se arman alrededor de **un objetivo y un botón principal** (reservar / hablar por WhatsApp) y se abre con claridad (qué es, para quién, qué hago ahora) antes de contar la historia de la marca (Unicorn Platform). Reservar tiene que ser rápido: si tarda, se abandona (Zenoti).
3. **Precios y servicios claros.** Menú de servicios fácil de entender, con precio visible y reserva a un toque (Boulevard).
4. **Texto simple.** Según Unbounce (citado por Lovable), las páginas escritas en nivel de lectura de 5.º a 7.º grado convierten mucho más que las de lenguaje técnico. → Frases cortas, sin jerga.
5. **Velocidad.** Cada segundo de demora en cargar baja la conversión alrededor de un 7 % (Userpilot). → Sin librerías pesadas ni imágenes grandes.
6. **Mostrar el producto.** Las páginas de software que mejor funcionan enseñan la interfaz real o una maqueta desde el inicio (capturas, micro-demos), porque genera confianza (Thrive Themes, SaaSHero).
7. **Tendencias 2026 para páginas de software:** bloques tipo "bento" (rejilla de tarjetas de distinto tamaño), modo oscuro con detalles translúcidos (vidrio), movimiento mínimo con sentido, titulares claros y prueba social **dentro** del primer pantallazo (SaaSHero, SaaSFrame).
8. **Para belleza y bienestar:** espacios amplios, tipografía protagonista (serif elegante o grande y audaz), paletas suaves o con color vivo según la marca, y movimiento atmosférico sutil (GoDaddy, Figma). Fotos reales del trabajo pesan más que fotos de stock (Lovable).
9. **Accesibilidad primero:** contraste, textos alternativos y etiquetas de formularios; permitir desactivar el movimiento (Lovable).

## Decisión de dirección (propuesta, a confirmar con Matias)
Dos "capas" con la misma familia visual:

**A. Páginas de TurnoFlow (portada `/` y `/negocios`): moderno y premium**
- Fondo oscuro profundo (casi negro azulado) con un acento de gradiente (por ejemplo, violeta a coral) y detalles translúcidos tipo vidrio.
- Titulares grandes, tipografía sans moderna y pesos marcados; unas pocas palabras clave resaltadas con el gradiente.
- Rejilla "bento" para beneficios y una maqueta ilustrada del panel (HTML/CSS) en el primer pantallazo.
- Un solo botón principal por pantalla; el secundario, de contorno.
- Movimiento suave (aparición al hacer scroll, brillo en hover), apagado con `prefers-reduced-motion`.

**B. Sitio público de cada negocio: claro, aireado y con identidad propia**
- Fondo claro, mucho espacio, títulos del negocio en serif elegante, color de acento propio del rubro.
- Servicios en tarjetas con precio y duración; botón de reservar siempre visible en el celular.

## Reglas para el agente
- **No inventar** testimonios, cifras, logos de clientes ni precios. Si hace falta prueba social, usar texto honesto del tipo "Probalo con un negocio de ejemplo".
- Sin librerías nuevas ni imágenes externas: gradientes, SVG y CSS.
- Contraste de texto suficiente (mínimo 4.5:1 para texto normal).
- Mantener los textos y `data-testid` que usa `tests/qa.mjs`, o actualizar la prueba en el mismo PR.
- Probar siempre en 390 px y 1280 px.
