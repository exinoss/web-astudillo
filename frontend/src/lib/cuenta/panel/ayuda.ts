const ABIERTO = '[data-ayuda][aria-expanded="true"]';

/** Cierra los globos de ayuda abiertos, salvo el de `excepto`. */
function cerrar(doc: Document, excepto?: Element) {
  doc.querySelectorAll<HTMLButtonElement>(ABIERTO).forEach((boton) => {
    if (boton === excepto) return;
    boton.setAttribute("aria-expanded", "false");
    doc.getElementById(boton.getAttribute("aria-controls")!)!.hidden = true;
  });
}

/** Abre y cierra los globos de los botones «?»: uno a la vez, y se cierran con Escape o al pulsar fuera. */
export function activarAyudas(doc: Document) {
  doc.addEventListener("click", (e) => {
    const destino = e.target as Element;
    const boton = destino.closest<HTMLButtonElement>("[data-ayuda]");
    if (!boton) {
      if (!destino.closest("[data-ayuda] + [id]")) cerrar(doc);
      return;
    }
    const globo = doc.getElementById(boton.getAttribute("aria-controls")!)!;
    const abrir = boton.getAttribute("aria-expanded") !== "true";
    cerrar(doc, boton);
    boton.setAttribute("aria-expanded", String(abrir));
    globo.hidden = !abrir;
    globo.style.setProperty("--flecha", `${Math.max(8, boton.offsetLeft + 16)}px`);
  });
  doc.addEventListener("keydown", (e) => {
    const abierto = e.key === "Escape" && doc.querySelector<HTMLButtonElement>(ABIERTO);
    if (!abierto) return;
    e.preventDefault();
    e.stopPropagation();
    cerrar(doc);
    abierto.focus();
  }, true);
}
