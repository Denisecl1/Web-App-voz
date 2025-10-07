const btn = document.getElementById("btn");
const statusDiv = document.getElementById("status");
const actionDiv = document.getElementById("action");
const history = document.getElementById("history");
const palabraClave = "mike"; // palabra clave de activación

// 🔒 Variable para almacenar la API Key una sola vez
let cachedApiKey = null;

// 🚀 Función para obtener la API Key desde MockAPI
async function obtenerApiKey() {
  if (cachedApiKey) return cachedApiKey; // ya cargada

  try {
    actionDiv.textContent = "🔐 Obteniendo clave de seguridad...";
    const response = await fetch("https://68e538928e116898997ee64c.mockapi.io/apikey");
    const data = await response.json();
    cachedApiKey = data[0].Api_Key;
    actionDiv.textContent = "✅ Clave cargada correctamente";
    return cachedApiKey;
  } catch (error) {
    console.error("❌ Error al obtener la API Key de MockAPI:", error);
    actionDiv.textContent = "⚠️ Error al obtener la clave de seguridad";
    return null;
  }
}

// 🎨 Íconos para cada comando
const iconos = {
  "adelante": "🚗",
  "atrás": "↩️",
  "detener": "⏹️",
  "vuelta adelante derecha": "↘️",
  "vuelta adelante izquierda": "↙️",
  "vuelta atrás derecha": "↩️➡️",
  "vuelta atrás izquierda": "↩️⬅️",
  "giro 90 derecha": "↪️",
  "giro 90 izquierda": "↩️",
  "giro 360 derecha": "🔄",
  "giro 360 izquierda": "🔄"
};

// 🎙️ Configuración de reconocimiento de voz
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();
recognition.lang = "es-ES";
recognition.continuous = false;
recognition.interimResults = false;

// 🎧 Eventos de reconocimiento de voz
recognition.onstart = () => {
  statusDiv.textContent = "🟢 Escuchando...";
  btn.classList.add("listening");
  btn.disabled = true;
};

recognition.onend = () => {
  statusDiv.textContent = "🔴 Inactivo";
  btn.classList.remove("listening");
  btn.disabled = false;
};

recognition.onresult = async (event) => {
  let texto = event.results[0][0].transcript.toLowerCase().trim();
  console.log("Reconocido:", texto);

  if (!texto.includes(palabraClave.toLowerCase())) {
    actionDiv.textContent = "⚠️ Debes decir la palabra clave primero";
    hablar("Debes decir la palabra clave primero");
    return;
  }

  const comando = await interpretarComando(texto);
  if (comando) {
    const icono = iconos[comando.toLowerCase()] || "👉";
    actionDiv.textContent = icono + " " + comando;
    hablar("Ejecutando: " + comando);
    agregarHistorial(comando);
  } else {
    actionDiv.textContent = "❌ No se reconoció ningún movimiento válido";
    hablar("No se reconoció ningún movimiento válido");
  }
};

// 🤖 Interpretar comando con OpenAI
async function interpretarComando(texto) {
  const prompt = `
Eres un sistema que controla un carrito. 
El usuario ya dijo la palabra clave "${palabraClave}", ahora identifica el movimiento exacto.
Los movimientos válidos son:

1. Adelante
2. Atrás
3. Detener
4. Vuelta adelante derecha
5. Vuelta adelante izquierda
6. Vuelta atrás derecha
7. Vuelta atrás izquierda
8. Giro 90 derecha
9. Giro 90 izquierda
10. Giro 360 derecha
11. Giro 360 izquierda

Texto reconocido: "${texto}"
Responde SOLO con el nombre exacto del movimiento de la lista. 
Si no encuentras coincidencia, responde "ninguno".
`;

  try {
    // 🔑 Obtener la API Key desde MockAPI
    const OPENAI_API_KEY = await obtenerApiKey();
    if (!OPENAI_API_KEY) {
      console.error("No se pudo obtener la API Key.");
      return null;
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 20
      }),
    });

    const data = await response.json();
    const respuesta = data.choices[0].message.content.trim();
    console.log("Respuesta OpenAI:", respuesta);

    if (respuesta.toLowerCase() === "ninguno") {
      return null;
    }
    return respuesta;
  } catch (error) {
    console.error("Error con OpenAI:", error);
    return null;
  }
}

// 🔊 Síntesis de voz
function hablar(texto) {
  const speech = new SpeechSynthesisUtterance(texto);
  speech.lang = "es-ES";
  window.speechSynthesis.speak(speech);
}

// 📜 Historial
function agregarHistorial(comando) {
  const li = document.createElement("li");
  const cmd = comando.toLowerCase();
  const icono = iconos[cmd] || "👉";
  li.textContent = `${icono} ${comando}`;

  if (cmd.includes("adelante")) {
    li.classList.add("adelante");
  } else if (cmd.includes("atrás") || cmd.includes("atras")) {
    li.classList.add("atrás");
  } else if (cmd.includes("giro") || cmd.includes("izquierda") || cmd.includes("derecha")) {
    li.classList.add("giro");
  }

  history.prepend(li);
}

// 🧠 Botón activar micrófono
btn.addEventListener("click", () => {
  recognition.start();
});

// 🗑️ Limpiar historial
document.getElementById("clearHistory").addEventListener("click", () => {
  history.innerHTML = "";
});

// 🌙 Cambiar tema oscuro/claro
document.getElementById("toggleMode").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
});
