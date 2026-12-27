# HERMES Dashboard v1.1

Interfaz web de monitoreo eléctrico para ESP32 + PZEM-004T.

## Publicación

Sube `index.html`, `styles.css`, `app.js`, `hermes.js` y `README.md` a la raíz de tu repositorio GitHub y activa GitHub Pages desde `Settings > Pages`.

## Conexión con Cloudflare

La interfaz viene configurada para consultar la API pública:

`https://jarvis-api.gmarquina292.workers.dev`

La API debe exponer estas rutas:

- `GET /api/health`
- `GET /api/ultima`
- `GET /api/mediciones?limit=5000&desde=<fecha ISO>`

La interfaz no incluye ni necesita la clave secreta de escritura. La clave `API_KEY` debe permanecer únicamente en Cloudflare y en el firmware del ESP32.

## Campos esperados

La API devuelve los nombres de columnas de D1: `fecha_hora`, `voltaje`, `corriente`, `potencia`, `energia`, `factor_potencia`, `frecuencia`.

## Importante sobre la forma de onda

El PZEM-004T entrega magnitudes eléctricas calculadas, pero no proporciona una serie de muestras instantáneas para reconstruir la forma de onda. La captura real requiere un circuito de adquisición aislado y un firmware de muestreo específico. La gráfica ilustrativa no debe interpretarse como una medición real.

## Novedades de la v1.1

Voltaje pico a pico, onda senoidal ideal con cursor y captura, y pestaña SCADA.

## Publicación automática

`.github/workflows/deploy.yml` publica en GitHub Pages con cada push a `main`. En `Settings > Pages > Source` elige **GitHub Actions**.

## Datos que debe enviar el ESP32

- `pot_foco` y `pot_ventilador`: 0 a 100 (modo Manual).
- `voltaje_pp`: opcional. Si falta, se calcula `2 × √2 × voltaje` (senoidal ideal).

Hay que guardar esas columnas en D1 y devolverlas en `/api/ultima`.

## Control físico

El dashboard no envía órdenes al hardware. La lógica debe estar en el firmware:

```cpp
// Automático: pico -> foco 50 %, caída -> ventilador 100 %
int foco = voltaje > 115 ? 50 : 0;
int ventilador = voltaje < 105 ? 100 : 0;
// Manual: un potenciómetro por equipo (ADC de 12 bits; ajusta los pines)
if (manual) {
  foco = map(analogRead(34), 0, 4095, 0, 100);
  ventilador = map(analogRead(35), 0, 4095, 0, 100);
}
```

Para regular cargas de corriente alterna se necesita un dimmer aislado adecuado (con detección de cruce por cero); no conectes la red eléctrica directamente al ESP32.
