"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Product } from "@/types";

// El carrusel 3D vive abajo del hero: su código se baja recién cuando la
// sección está por entrar en pantalla, así no le roba tiempo a la primera
// carga (lo que más cuenta para el que llega desde Instagram).
const Carousel3D = dynamic(() => import("./Carousel3D"), { ssr: false });

export default function LazyCarousel3D({ products }: { products: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || show) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [show]);

  // Con menos de 3 prendas el carrusel no se muestra: no reservamos lugar.
  if (products.length < 3) return null;

  if (show) return <Carousel3D products={products} />;

  // Lugar reservado del mismo color y alto aproximado: nada salta al cargar.
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="mt-14 md:mt-20 bg-[#1C1916] h-[640px] md:h-[760px]"
    />
  );
}
