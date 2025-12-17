"use client"

import { resetOnboardingState } from "@lib/data/onboarding"
import { Button, Container, Text } from "@medusajs/ui"

const OnboardingCta = ({ orderId }: { orderId: string }) => {
  return (
    <Container className="max-w-4xl h-full bg-ui-bg-subtle w-full">
      <div className="flex flex-col gap-y-4 center p-4 md:items-center">
        <Text className="text-ui-fg-base text-xl">
          ¡Su pedido de prueba se ha creado correctamente! 🎉
        </Text>
        <Text className="text-ui-fg-subtle text-small-regular">
          Ahora puedes completar la configuración de tu tienda en el panel de administración.
        </Text>
        <Button
          className="w-fit"
          size="xlarge"
          onClick={() => resetOnboardingState(orderId)}
        >
          Configuración completa en admin
        </Button>
      </div>
    </Container>
  )
}

export default OnboardingCta
