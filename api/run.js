// api/run.js — Vercel Serverless Function
// Propósito: punto de entrada para la Action del GPT (POST /api/run)
// - Auth por API Key: header "X-API-Key" debe coincidir con process.env.API_KEY
// - Body esperado: { engine: 'n8n'|'flowise', mode: 'lint'|'simular'|'ejecutar'|'reparar'|'explicar', jsonFlow: object, webhookUrl?: string, dryRun?: boolean }
// Nota: Implementación mínima; aquí solo validamos y devolvemos un esqueleto de respuesta.

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ code: 'METHOD_NOT_ALLOWED', descripcion: 'Usa POST', accion_recomendada: 'Invoca /api/run con método POST' });
    }

    const serverKey = process.env.API_KEY;
    if (!serverKey) {
      return res.status(500).json({ code: 'SERVER_MISCONFIG', descripcion: 'Falta variable de entorno API_KEY', accion_recomendada: 'Configura API_KEY en Vercel → Project Settings → Environment Variables' });
    }

    const apiKey = req.headers['x-api-key']; // Node normaliza headers a minúsculas
    if (!apiKey || apiKey !== serverKey) {
      return res.status(401).json({ code: 'UNAUTHORIZED', descripcion: 'API Key inválida o ausente', accion_recomendada: 'Incluye header X-API-Key con el valor configurado en Vercel' });
    }

    // Parsear JSON del cuerpo
    let raw = '';
    for await (const chunk of req) raw += chunk;
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (e) {
      return res.status(400).json({ code: 'INVALID_JSON', descripcion: 'Cuerpo no es JSON válido', detalle: e.message, accion_recomendada: 'Envía Content-Type: application/json y un JSON válido' });
    }

    const { engine, mode, jsonFlow, webhookUrl = null, dryRun = true } = data;

    const engines = new Set(['n8n', 'flowise']);
    const modes = new Set(['lint', 'simular', 'ejecutar', 'reparar', 'explicar']);

    if (!engines.has(engine)) {
      return res.status(400).json({ code: 'ENGINE_UNSUPPORTED', descripcion: `engine debe ser ${Array.from(engines).join('|')}`, accion_recomendada: 'Ajústalo en el cuerpo de la petición' });
    }
    if (!modes.has(mode)) {
      return res.status(400).json({ code: 'MODO_DESCONOCIDO', descripcion: `mode inválido`, accion_recomendada: 'Usa: lint|simular|ejecutar|reparar|explicar' });
    }
    if (typeof jsonFlow !== 'object' || Array.isArray(jsonFlow) || jsonFlow === null) {
      return res.status(400).json({ code: 'JSON_INVALIDO', descripcion: 'jsonFlow debe ser un objeto', accion_recomendada: 'Adjunta el export JSON del flujo' });
    }

    // TODO: aquí podrías:
    //  - Implementar validaciones reales (TR/BL/JS/CR/NM/EX) sobre jsonFlow
    //  - Si mode === 'ejecutar' y webhookUrl, disparar llamada HTTP (dryRun controla si realmente llamas)
    //  - Registrar logs y devolver un logsRef

    const response = {
      status: 'ok',
      received: { engine, mode, dryRun: !!dryRun, hasWebhook: !!webhookUrl },
      findings: [], // Rellena con hallazgos si implementas el linter aquí
      logsRef: null,
      version: '1.0.0'
    };

    return res.status(200).json(response);
  } catch (err) {
    return res.status(500).json({ code: 'UNHANDLED_ERROR', descripcion: 'Error no controlado', detalle: String(err?.message || err) });
  }
};
