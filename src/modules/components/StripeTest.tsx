"use client"
import { useState } from "react"
import { loadStripe } from "@stripe/stripe-js"

const stripePromise = loadStripe("TU_PUBLISHABLE_KEY_DE_PRUEBA")

export default function StripeTest() {
  const [message, setMessage] = useState("")

  const handlePayment = async () => {
    const stripe = await stripePromise
    if (!stripe) return setMessage("Error cargando Stripe")

    setMessage("Simulando pago en sandbox...")

    // En pruebas rápidas, solo mostramos un alert
    alert("Pago de prueba simulado ✅")
    setMessage("Pago completado en sandbox")
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        onClick={handlePayment}
        className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Pagar con Stripe (Sandbox)
      </button>
      {message && <p>{message}</p>}
    </div>
  )
}
