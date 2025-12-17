import { Github } from "@medusajs/icons"
import { Button, Heading } from "@medusajs/ui"

const Hero = () => {
  return (
    <div
      className="h-[30vh] md:h-[93vh] w-full border-b border-ui-border-base relative"
      style={{
        backgroundImage:
          "url('https://cdn.pixabay.com/photo/2020/05/16/01/18/dog-toys-5175628_1280.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center 40%",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="absolute inset-0 bg-black/40" />

      <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-center gap-6 px-6">
        <Heading level="h1" className="text-3xl text-white font-normal">
          Bienvenido a la tienda virtual La Porotita
        </Heading>

        <Heading
          level="h2"
          className="text-xl md:text-2xl text-white/90 font-normal max-w-2xl"
        >
          Los repartos son gratis si compras sobre $15.000 en la comuna de Conchalí
        </Heading>
      </div>
    </div>
  )
}

export default Hero
