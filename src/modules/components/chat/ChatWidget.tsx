"use client"

import { useState } from "react"

const ChatWidget = () => {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { text: "Hola 👋. ¿En qué puedo ayudarte?", type: "bot" },
  ])

  const toggleChat = () => setOpen(!open)

  const addMessage = (text: string, type: "user" | "bot") => {
    setMessages((prev) => [...prev, { text, type }])
  }

  const handleOption = (option: string) => {
    let userText = ""
    let botResponse = ""

    switch (option) {
      case "horario":
        userText = "Ver horario"
        botResponse = "Atendemos de Lunes a Viernes, 10:30 a 2:00 de la tarde y de 4:30 a 8:00 de la noche. los fines de semana cerramos."
        break
      case "recomendaciones":
        userText = "que recomiendas"
        botResponse = "Si tienes perros, se recomienda Dog Chow, ajustando la variedad según la raza. Para los gatos, se sugiere Cat Chow, considerando el sabor y la edad del animal. En el caso de las aves, para pollos es recomendable dar maíz entero o chancado, mientras que para aves más pequeñas se recomienda semillas o mezclas"
        break
      case "ubicacion":
        userText = "¿Dónde están?"
        botResponse = "Av. Independencia 5143, Conchalí, Región Metropolitana el numero de contacto es +56 9856 1261"
        break
      case "salir":
        toggleChat()
        return
      default:
        return
    }

    addMessage(userText, "user")
    setTimeout(() => addMessage(botResponse, "bot"), 400)
  }

  return (
    <div className="fixed bottom-5 right-5 z-[9999] font-sans">
      <button
        onClick={toggleChat}
        className="w-14 h-14 rounded-full bg-blue-600 text-white text-2xl shadow-lg hover:scale-110 transition"
      >
        💬
      </button>

      {open && (
        <div className="absolute bottom-20 right-0 w-80 h-[450px] bg-white rounded-lg shadow-xl border flex flex-col overflow-hidden">
          <div className="bg-blue-600 text-white px-4 py-3 flex justify-between items-center font-semibold">
            <span>Asistente Virtual</span>
            <button onClick={toggleChat}>✖</button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto bg-gray-50 space-y-2">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`max-w-[80%] p-2 rounded text-sm ${
                  msg.type === "bot"
                    ? "bg-gray-200 text-gray-800 self-start"
                    : "bg-blue-600 text-white self-end ml-auto"
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-3 border-t grid grid-cols-2 gap-2">
            <button onClick={() => handleOption("horario")} className="chat-btn">
              📅 Horario
            </button>
            <button onClick={() => handleOption("recomendaciones")} className="chat-btn">
              💲 Precios
            </button>
            <button onClick={() => handleOption("ubicacion")} className="chat-btn">
              📍 Ubicación
            </button>
            <button
              onClick={() => handleOption("salir")}
              className="border border-red-600 text-red-600 rounded px-2 py-1 text-sm hover:bg-red-600 hover:text-white"
            >
              ❌ Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ChatWidget
