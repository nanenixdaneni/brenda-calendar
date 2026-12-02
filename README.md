# El diciembre de Brenda ♡

Aplicación React + Vite conectada a Supabase. La página pública lee los 24 días; el editor requiere iniciar sesión con el usuario administrador de Supabase.

## Preparación local
1. Instala Node.js (versión LTS).
2. Copia `.env.example` y renombra la copia a `.env`.
3. Completa `VITE_SUPABASE_URL` con la URL del proyecto y `VITE_SUPABASE_ANON_KEY` con la publishable key.
4. En esta carpeta ejecuta `npm install` y luego `npm run dev`.

No subas `.env` a GitHub. El archivo está excluido por `.gitignore`. Nunca uses la secret/service-role key en el navegador.

## Supabase esperado
Tabla `public.calendario_dias` con columnas: `dia` (int, clave única), `titulo`, `mensaje`, `imagen_url`, `musica_url`, `enlace_url`, `enlace_texto`, `nota_extra`, `actualizado_en`. El bucket `sorpresas` debe existir. Configura RLS para permitir SELECT público y escrituras únicamente al UID del administrador. El bucket público permite que cualquiera que tenga el enlace de un archivo pueda verlo.

## Publicación
Sube el contenido de esta carpeta a un repositorio GitHub y conecta el repositorio a Netlify o Vercel. Configura allí las mismas dos variables de entorno. Cada cambio publicado en la base de datos se verá en el mismo enlace del sitio.
