# JARVIS Dashboard (versión inicial)

Interfaz web adaptable para monitoreo eléctrico ESP32 + PZEM-004T.

## Qué incluye
- Inicio con tarjetas de voltaje, corriente, factor de potencia, potencia y energía.
- Histórico con curvas de voltaje y corriente, doble eje y rangos de tiempo.
- Sección de forma de onda con botón de captura bajo demanda.
- Configuración de URL de API.
- Secciones Acerca de y navegación adaptable a móvil.
- Modo demostración claramente identificado.

## Importante
Esta versión es la **interfaz inicial**. Sin una API conectada, muestra datos simulados. No representa mediciones reales ni captura una onda real. La captura requiere hardware de adquisición aislado y un backend que implemente el endpoint correspondiente.

## Contrato esperado de la API
Configura la URL base en Configuración. El frontend consulta:

### GET `/api/latest`
```json
{
  "voltage": 110.23,
  "current": 0.28,
  "power": 31.06,
  "energy": 0.682,
  "pf": 0.98,
  "frequency": 60,
  "timestamp": "2026-12-27T12:00:00.000Z"
}
```

### GET `/api/history?range=10m`
```json
{
  "items": [
    {
      "timestamp": "2026-12-27T12:00:00.000Z",
      "voltage": 110.23,
      "current": 0.28
    }
  ]
}
```

Los valores de `range` son `5m`, `10m`, `30m`, `1h` y `24h`.

### POST `/api/wave/capture`
Solicitud inicial:
```json
{"device":"esp32-main"}
```
Este endpoint es un marcador de integración: debe ser implementado en el backend y conectado al sistema de adquisición rápida.

La API debe habilitar CORS para el dominio GitHub Pages donde se publique el sitio. No se deben colocar claves privadas, contraseñas ni tokens de administración en los archivos frontend.

## Publicar en GitHub Pages
1. Crea o inicia sesión en https://github.com
2. Pulsa **New repository**.
3. Pon como nombre `jarvis-dashboard`.
4. Selecciona **Public** y crea el repositorio.
5. En el repositorio pulsa **Add file → Upload files**.
6. Sube `index.html`, `styles.css`, `app.js` y `README.md` (los archivos, no solamente el ZIP).
7. Pulsa **Commit changes**.
8. Ve a **Settings → Pages**.
9. En **Build and deployment**, selecciona **Deploy from a branch**.
10. Elige la rama `main` y la carpeta `/ (root)`. Pulsa **Save**.
11. Espera a que GitHub publique el sitio. La dirección será:
   `https://TU-USUARIO.github.io/jarvis-dashboard/`

## Conectar la API
1. Abre el sitio publicado.
2. Entra en **Configuración**.
3. Pega la URL pública de tu API.
4. Pulsa **Guardar configuración** y **Probar conexión**.

Para datos reales, la API debe cumplir el contrato anterior y permitir solicitudes CORS desde el dominio del dashboard.

## SCADA funcional v2.3
Abrir index.html. La simulación actualiza las cargas, indicadores, potencia y energía. El modo automático simulado enciende el ventilador cuando la potencia calculada con el estado previo alcanza el umbral (180 W nominales ventilador, 60 W foco); ajustar el umbral según el ensayo. En modo real no se inventan estados ni mediciones: la API debe devolver datos.
POST /api/control con JSON parcial: master, fan, lamp, auto (booleanos), fanSpeed, lampLevel (0-100), threshold (W). Respuesta: {"ok":true,"state":{"master":true,"fan":true,"lamp":true,"auto":false,"fanSpeed":50,"lampLevel":45,"threshold":150}}. GET /api/latest debe incluir voltage, current, power, energy, frequency, pf y timestamp. La API debe implementar CORS si se sirve desde otro origen. No incluye firmware ESP32 ni backend físico; no se ha probado con hardware. El interruptor dibujado no sustituye protección eléctrica ni seccionamiento físico.
