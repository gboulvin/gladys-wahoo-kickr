# Wahoo KICKR

Lleva tus sesiones Wahoo (rodillo KICKR y cualquier sesión sincronizada con la nube de Wahoo) a Gladys Assistant: datos de la última sesión, un disparador de escena para cada sesión nueva y un widget de panel.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Wahoo KICKR** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración lee tu propia cuenta Wahoo mediante la API Cloud de Wahoo (requiere internet, sin conexión local).

1. Crea una aplicación en el [portal de desarrolladores de Wahoo](https://developers.wahooligan.com/) y autorízala con tu cuenta Wahoo, con el scope `workouts_read` y acceso sin conexión.
2. En la pestaña **Configuración** de la integración, pega el **ID de cliente**, el **secreto de cliente** y el **token de actualización** obtenidos.
3. Elige el intervalo de actualización (15 minutos por defecto: la API de Wahoo tiene límite de peticiones).
4. Guarda y haz clic en **Probar la conexión con Wahoo**: el nombre de la última sesión aparece bajo el botón.

Wahoo renueva el token de actualización en cada uso: la integración guarda el actual en su propio volumen de datos. Si pegas un token nuevo en la configuración, lo sustituye.

## Uso

La integración crea un dispositivo, **Wahoo last workout**, con el nombre, la duración (min), la potencia media (W) y la velocidad media (km/h) de tu sesión más reciente. Añádelo desde la lista de descubrimiento y úsalo en tus paneles y escenas. Los valores se leen en el intervalo configurado.

## Escenas y paneles

- **Disparador «Nueva sesión»**: se activa una vez cuando aparece una sesión nueva en tu cuenta Wahoo (las sesiones que ya existían al arrancar la integración no lo activan). Filtros opcionales: el dispositivo y el ID del tipo de sesión Wahoo. Variables para la escena: nombre, duración, potencia media, velocidad media, distancia, calorías.
- **Acción «Actualizar sesiones Wahoo»**: lee la nube de Wahoo de inmediato. Salidas: sesión encontrada, nueva desde el último aviso, nombre, duración. Nunca activa el disparador por sí misma: lo hace la siguiente actualización programada.
- **Widget «Última sesión Wahoo»**: duración, potencia y velocidad medias de la última sesión, su nombre y fecha (UTC), y un botón **Actualizar ahora**.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-wahoo-kickr/issues).
