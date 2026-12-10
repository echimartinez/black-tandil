import { describe, it, expect } from "vitest";
import { SELLER, whatsappLink, mailLink } from "@/lib/seller";

describe("links de contacto", () => {
  it("sin número cargado no hay link (y el botón no se muestra)", () => {
    const prev = SELLER.whatsapp;
    SELLER.whatsapp = "";
    expect(whatsappLink()).toBeNull();
    SELLER.whatsapp = prev;
  });

  it("arma wa.me solo con dígitos y el mensaje codificado", () => {
    const prev = SELLER.whatsapp;
    SELLER.whatsapp = "+54 9 249 123-4567";
    expect(whatsappLink()).toBe("https://wa.me/5492491234567");
    expect(whatsappLink("Hola BLACK & co")).toBe("https://wa.me/5492491234567?text=Hola%20BLACK%20%26%20co");
    SELLER.whatsapp = prev;
  });

  it("mailto con asunto", () => {
    const prev = SELLER.email;
    SELLER.email = "hola@somosblack.ar";
    expect(mailLink("Cambio")).toBe("mailto:hola@somosblack.ar?subject=Cambio");
    SELLER.email = "";
    expect(mailLink()).toBeNull();
    SELLER.email = prev;
  });
});
