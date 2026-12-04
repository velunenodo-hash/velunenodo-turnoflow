# Costos de lanzar con negocios reales y alternativas de hosting

**Tarea 214. Solo documento: no se contrató ni se mudó nada.** Precios consultados el **4/12/2026**; cambian, revisarlos antes de pagar. Sin impuestos argentinos salvo donde se aclara. No soy contador.

## En pocas palabras

- Para **probar** sin cobrar: puede seguir gratis (solo el dominio, si se quiere).
- Para **cobrar a negocios**: hay que pasar a Vercel Pro, y conviene Supabase Pro. Son **unos USD 45 por mes más el dominio**.
- Un **dominio es solo la dirección**: no aloja la página.

## Costos al lanzar

| Qué | Por mes | Por año | Cuándo hace falta | Fuente |
|---|---|---|---|---|
| Vercel Pro (1 persona) | USD 20 | USD 240 | **Antes de cobrar**: el plan gratis es para uso no comercial | [precios](https://vercel.com/pricing), [términos](https://vercel.com/terms) |
| Supabase Pro (1 proyecto) | desde USD 25 | USD 300 | Con datos reales de terceros (copias diarias) o al acercarse a un límite | [precios](https://supabase.com/pricing) |
| Dominio `.com.ar` | — | ARS 8.500 **(verificar en NIC)** | Al lanzar | [guía no oficial](https://pointweb.com.ar/guias/cuanto-cuesta-mantener-una-pagina-web/), [NIC Argentina](https://nic.ar/es/dominios/dominios_y_aranceles) |
| o dominio `.com` | — | alrededor de USD 11 | Alternativa | [comparador no oficial](https://www.cheapest.domains/registrars/cloudflare) |
| Correo para códigos (opcional) | USD 0 al empezar | USD 0 | Si se hace `docs/reservas-falsas.md` | [Resend](https://resend.com/pricing): gratis 3.000/mes, 100 por día; Pro desde USD 20/mes |
| **Total con Vercel y Supabase Pro** | **USD 45** | **USD 540 + dominio** | | |

El precio oficial de NIC no se pudo leer desde acá. La regla de uso no comercial de Vercel tampoco se volvió a leer hoy: es la anotada el 3/12 en `docs/limites-gratis.md`. Releer los términos antes de cobrar.

Vercel Pro incluye USD 20 de uso; si se pasa, se cobra aparte. Supabase Pro incluye el primer proyecto; cada proyecto extra suma desde USD 10. Configurar avisos o topes de gasto en los dos.

**En pesos (referencia):** con el dólar tarjeta del 3/12, $2.138,50 ([fuente](https://www.unoentrerios.com.ar/economia/el-dolar-oficial-alcanzo-un-nuevo-maximo-2026-y-cerro-1645-pesos-el-banco-nacion-n10295718.html)), USD 45 son **unos $96.000 por mes**. Lo que cobre el banco puede variar.

## Qué sigue gratis y hasta cuándo

| Servicio | Gratis mientras | Detalle |
|---|---|---|
| Vercel Hobby | No sea uso comercial y no se pasen los límites | 100 GB de transferencia al mes, entre otros |
| Supabase Free | Hasta 500 MB de base, 1 GB de archivos, 5 GB de descarga | Se **pausa tras 1 semana sin actividad**; **sin copias automáticas**; 2 proyectos |
| Correo | Hasta 100 por día (Resend) | |
| Mercado Pago, WhatsApp manual | Sin cuota fija | Mercado Pago cobra comisión por cobro (`docs/pagos-mercadopago.md`) |

El detalle de límites está en `docs/limites-gratis.md`.

## Cuándo pasar a pago

1. **Primer negocio que pague** (o cualquier uso comercial): Vercel Pro.
2. **Primeros negocios que dependan de la agenda:** Supabase Pro, o como mínimo exportar copias a mano cada semana.
3. **Antes si** algo supera el 80 % de un límite en forma sostenida.

Orden sugerido: dominio → piloto gratis y sin cobrar → Vercel Pro y Supabase Pro juntos al empezar a cobrar.

## Alternativas de hosting (no se muda nada)

| Opción | Precio publicado | Ventajas | Riesgos |
|---|---|---|---|
| **Vercel** (hoy) | Pro USD 20/mes | Ya funciona; hecha por quienes hacen Next.js; vistas previas | Uso extra se cobra aparte |
| [Netlify](https://www.netlify.com/pricing/) | Gratis (300 créditos), USD 9 o USD 20/mes | Parecida de usar | Se mide por créditos; **(verificar** uso comercial y compatibilidad con esta versión de Next**)** |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/) | Gratis (100.000 pedidos por día) o desde USD 5/mes | La más barata al crecer | Necesita el adaptador [OpenNext](https://opennext.js.org/cloudflare); el gratis da 10 ms de CPU por pedido; hay que probar imágenes y tareas diarias |
| [Railway](https://railway.com/pricing) | Desde USD 5/mes más uso | Servidor Next común | Costo variable; la configuración y el mantenimiento son más propios |

Además de pagar, mudarse implica rehacer la tarea diaria `/api/keepalive`, las variables de entorno y las reglas de publicación de `vercel.json`. **Recomendación:** quedarse en Vercel para lanzar; reevaluar si la factura pasa de lo previsto. Supabase no cambia al mudar el hosting.

## Apuntar un dominio propio a Vercel

1. Comprar el dominio (`.com.ar` en NIC Argentina o `.com` en un registrador).
2. En Vercel: proyecto → **Settings → Domains → Add**. Agregar `tudominio.com.ar` y `www.tudominio.com.ar`, y elegir cuál redirige al otro.
3. Vercel muestra los registros a cargar. Para el dominio sin `www` es un registro **A**; para `www`, un **CNAME**. **Copiar los valores que muestre el proyecto**, no los de un tutorial.
4. Cargarlos donde se administren los DNS. NIC Argentina solo permite *delegar*: hay que indicar los servidores de un proveedor de DNS (los de Vercel u otro) y cargar ahí los registros.
5. Esperar a que Vercel marque el dominio como válido (puede tardar). El certificado `https` se crea solo.
6. Actualizar la dirección en la configuración de ingreso de Supabase (*Authentication → URL Configuration*) y revisar los enlaces y códigos QR ya compartidos.

Fuente: [guía de Vercel](https://vercel.com/docs/domains/set-up-custom-domain).

## Cuántos negocios pagos cubren los costos

Costo mensual: unos $96.200 + dominio (unos $700 por mes) = **$96.900**. Los precios del plan son **ejemplos**, no una decisión. Se descuenta una comisión de cobro aproximada de 1,8 % (Mercado Pago a 35 días con IVA); al instante es cerca de 8,5 %.

| Precio del plan por mes | Queda por negocio | Negocios para cubrir costos | Si se cobra al instante |
|---|---|---|---|
| $10.000 | $9.820 | **10** | 11 |
| $20.000 | $19.640 | **5** | 6 |
| $30.000 | $29.460 | **4** | 4 |

No incluye impuestos propios (monotributo u otros), tu tiempo ni uso extra. Si sube el dólar, rehacer la cuenta.

## Decisiones para Matias

1. `.com.ar` o `.com`, y qué nombre.
2. Fecha o condición para pasar a pago (propuesta: al primer cobro).
3. Precio del plan (ver `docs/planes-y-precios.md`).
