# Brotes · versión independiente (sin IA)

Carpeta lista para publicar en **GitHub Pages**. El foro, las valoraciones y la copia en la nube usan **Supabase** (gratis y de código abierto). Esta versión no usa IA.

## 1. Publicar la app en GitHub Pages
1. Crea una cuenta en github.com y un repositorio **público** nuevo, por ejemplo `brotes`.
2. Pulsa **Add file → Upload files** y sube **todo el contenido** de esta carpeta (incluida la carpeta `img`).
3. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`, y guarda.
4. En un par de minutos la app estará en `https://TU-USUARIO.github.io/brotes/`.

Sin más pasos, la app funciona **solo en local** (recetas, planificador, compra, diario…). Los datos se guardan en cada móvil.

## 2. Activar cuentas, foro y copia en la nube (opcional)
1. Crea un proyecto gratuito en supabase.com.
2. En **SQL Editor**, pega el contenido de `supabase.sql` y pulsa **Run**.
3. En **Authentication → URL Configuration**, pon como *Site URL* la dirección de tu GitHub Pages.
4. En **Project Settings → API**, copia la *Project URL* y la clave *anon public*.
5. Edita `config.js` en tu repositorio y pega ambos valores.
6. Para moderar el foro, ejecuta en el SQL Editor, con tu correo:
   `update public.profiles set is_admin=true where id=(select id from auth.users where email='tu@correo.com');`

La clave *anon* es pública por diseño. La seguridad la dan las reglas de `supabase.sql`: cada persona solo lee y escribe lo suyo, y el foro lo leen quienes tienen sesión.

## Acceso cerrado (solo personas invitadas)
1. En Supabase: **Authentication → Sign In / Providers → Email**, desactiva **Allow new users to sign up** y guarda.
2. Invita a cada persona en **Authentication → Users → Invite user** (por correo).
3. Solo ellas podrán entrar con el enlace al correo. Sin sesión, las tablas no devuelven nada.

## 3. Instalar en el móvil
Abre la dirección en Chrome → menú ⋮ → **Instalar aplicación** / **Añadir a pantalla de inicio**. Funciona sin conexión después de la primera carga.

## Privacidad
- El diario, el entrenamiento y los ajustes se guardan en el móvil. Solo suben a la nube si la persona activa la copia en Ajustes.
- Para entrar se usa un enlace al correo, sin contraseñas.
- Las fuentes de texto se cargan desde Google Fonts. Si quieres evitarlo, descárgalas y súbelas al repositorio.

## Contenido
`index.html` app · `shim.js` conexión con Supabase · `standalone.js` cuenta y ajustes · `config.js` tus claves · `sw.js` y `manifest.webmanifest` instalación y uso sin conexión · `img/` fotos en WebP · `supabase.sql` base de datos.
