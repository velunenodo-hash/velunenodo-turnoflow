# Explorar: la música la elige el negocio

Decisión de Matias (2/12): quien mira Explorar solo puede activar o silenciar el sonido. El tema lo elige
cada emprendimiento. Hoy sale de `music` en `data/businesses.ts` (sin `music`, suena `lofi-suave`).

## Cómo va a elegirlo el dueño (todavía no está hecho)

- En su panel, una sección **"Mi Explorar"**.
- Un selector con los 6 temas, con nombre simple y un botón **Escuchar** en cada uno:

| Nombre que ve el dueño | Valor guardado |
|---|---|
| Suave | `lofi-suave` |
| Bossa | `bossa-nova` |
| Movido | `deep-house` |
| Ambiental | `ambiental` |
| Alegre | `pop-acustico` |
| Funk | `funk-suave` |

- Se guarda en una columna `music` de la tabla de negocios. Sin valor, suena `lofi-suave`.

## SQL propuesto (NO ejecutado: Claude lo revisa y lo aplica)

```sql
alter table businesses add column music text
  check (music in ('lofi-suave','bossa-nova','deep-house','ambiental','pop-acustico','funk-suave'));

-- Permisos: el dueño ya edita datos de su negocio. Se suma solo esta columna.
grant update (music) on businesses to authenticated;

-- Política: cada dueño cambia únicamente su negocio. Revisar antes las políticas existentes:
-- si ya hay una de actualización por dueño (docs/editar-pagina.md), no hace falta crear otra.
create policy "dueno elige su musica" on businesses
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
```

La lectura pública sigue como hasta ahora: el sitio ya lee datos del negocio sin iniciar sesión; verificar
que `music` quede incluida en esa lectura.
