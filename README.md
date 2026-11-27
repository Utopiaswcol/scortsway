# SWAY

Privado. Claro. Deseado. La sala de Bogotá.

## Correrla en este computador

Hace falta Node.js 22.5 o más reciente.

```
npm install
npm run dev
```

Abre http://127.0.0.1:3000 . El servidor trae la interfaz y la base. La base se crea sola en `data/sway.sqlite` la primera vez y se llena con la sala de Bogotá. Esa carpeta no se sube.

## Usuario de prueba

Correo: `japyvivi@gmail.com`
Contraseña: `12Javier82#`

Después de entrar, la app pregunta cómo quieres pasar:

- **Entrar como usuario.** Ves y escribes como cualquier perfil.
- **Entrar como super usuario.** Puedes abrir “Editar este perfil” en cualquiera: nombre, bio, afinidad, los dos chulos y si el perfil está activo.

La sesión vive en la pestaña. Al cerrarla, hay que entrar de nuevo.

La afinidad no es un número guardado. Se calcula entre quien mira y quien es mirado, con cuatro barras: prácticas, relación, acuerdos e intereses. Por eso el mismo perfil no marca lo mismo para todo el mundo.

## Qué hay

- Explorar, ordenado por afinidad. Filtros de ciudad, pareja, hombre, mujer y verificados.
- Perfil con los dos chulos (azul de la app, naranja de otros usuarios), afinidad y galería. La galería se abre cuando los dos se siguen.
- Inicio con General, Seguidos y Eventos. En un post solo hay me gusta, no me gusta y comentario.
- Chat de a uno. Se abre si los dos perfiles están activos y al menos uno tiene el chulo azul.
- El laboratorio viejo sigue en `http://127.0.0.1:3000/?lab=1`.

## Publicar

`npm run build` y luego `npm start`. El puerto lo toma de la variable `PORT`.
