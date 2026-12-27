/**
 * Pedido por texto: convierte "carne, rojo y piña" en un combo, sin IA.
 * Compara lo escrito con los nombres del menú tolerando errores de ortografía.
 * Cada combo va en su propia línea o separado con "+".
 */
import {
  categoriaAdiciones,
  categoriaAlas,
  categoriaBebidas,
  categoriaPapas,
  categoriaSalsas,
} from "../utils/global.js";

const NUMEROS = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
};
const CONECTORES = new Set([
  "con", "y", "e", "de", "del", "la", "las", "el", "los", "en", "a", "al",
  "por", "favor", "mas", "pero", "combo", "combos",
]);
// Palabras que dicen de qué categoría se está hablando
const PISTAS = {
  salsa: categoriaSalsas, salsas: categoriaSalsas,
  papa: categoriaPapas, papas: categoriaPapas,
  adicion: categoriaAdiciones, adiciones: categoriaAdiciones,
  adicional: categoriaAdiciones, extra: categoriaAdiciones, porcion: categoriaAdiciones,
  bebida: categoriaBebidas, bebidas: categoriaBebidas,
  gaseosa: categoriaBebidas, jugo: categoriaBebidas, hit: categoriaBebidas,
  ala: categoriaAlas, alas: categoriaAlas, alitas: categoriaAlas,
};
const EMPATE = 0.12;

const limpiar = (texto) =>
  String(texto ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Deja igual lo que suena igual: "kriolla" = "criolla", "bbq" = "bqq", "mais" = "maíz"
const sonido = (palabra) =>
  palabra
    .replace(/ll/g, "y")
    .replace(/qu(?=[ei])|q/g, "k")
    .replace(/c(?=[ei])|z/g, "s")
    .replace(/c(?!h)/g, "k")
    .replace(/g(?=[ei])/g, "j")
    .replace(/v/g, "b")
    .replace(/(^|[^c])h/g, "$1")
    .replace(/(.)\1+/g, "$1")
    .replace(/(.{3,})s$/, "$1")
    // barbecue, barbacoa, barbiquiu... = bbq
    .replace(/^ba?r?b[aeiou]k.*$/, "bk");

// Letras cambiadas, faltantes, sobrantes o en desorden
const distancia = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
};

const parecido = (escrita, real) => {
  const a = sonido(escrita);
  const b = sonido(real);
  if (a === b) return 1;
  if (Math.min(a.length, b.length) < 4) return 0;
  if (b.startsWith(a)) return 0.9;
  const maximo = Math.min(a.length, b.length) >= 7 ? 2 : 1;
  const d = distancia(a, b);
  return d <= maximo ? 1 - d * 0.15 : 0;
};

const palabrasDe = (nombre, esOpcion) => {
  const todas = (limpiar(nombre).match(/[a-z0-9]+/g) ?? []).filter(
    // Ni números ni iniciales: "P Criolla", "Huevos X3"
    (p) => !/^x?\d+$/.test(p) && p.length > 1
  );
  const utiles = todas.filter((p) => !CONECTORES.has(p) && !(esOpcion && PISTAS[p]));
  return utiles.length ? utiles : todas;
};

const tokenizar = (texto) =>
  (texto.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+|,/gu) ?? []).flatMap((t) => {
    const pegado = t.match(/^(\d{1,2})(\p{L}{3,})$/u); // "2carne"
    const partes = pegado ? [pegado[1], pegado[2]] : [t];
    return partes.map((original) => {
      const palabra = limpiar(original);
      const digitos = palabra.match(/^(\d{1,2})x?$|^x(\d{1,2})$/);
      const numero = digitos ? Number(digitos[1] ?? digitos[2]) : NUMEROS[palabra];
      return {
        palabra,
        original, // con tildes y ñ, para el comentario
        numero: numero > 0 ? numero : undefined,
        despues: Boolean(digitos?.[2]), // "x2" se refiere a lo anterior
      };
    });
  });

// Busca el nombre que mejor calza empezando en tokens[inicio]
const buscarNombre = (tokens, inicio, candidatos, esOpcion, ajuste = () => 0) => {
  const calces = [];
  for (const item of candidatos) {
    let mejor = null;
    for (const nombre of new Set([item.nombre, item.nombre_corto].filter(Boolean))) {
      const palabras = palabrasDe(nombre, esOpcion);
      const libres = [...palabras];
      let suma = 0;
      let fin = inicio;
      for (let i = inicio; i < tokens.length; i++) {
        const { palabra, numero } = tokens[i];
        if (palabra === "," || palabra === "sin" || numero) break;
        if (i > inicio && CONECTORES.has(palabra)) continue;
        const notas = libres.map((p) => parecido(palabra, p));
        const nota = Math.max(0, ...notas);
        // Nombre escrito pegado: "cocacola"
        const pegado = i === inicio && palabras.length > 1 ? parecido(palabra, palabras.join("")) : 0;
        if (pegado > nota && pegado !== 0.9) {
          suma = pegado * palabras.length;
          libres.length = 0;
          fin = i + 1;
          break;
        }
        // Al revés: "coca cola" cuando el menú dice "CocaCola"
        const siguiente = tokens[i + 1]?.palabra ?? "";
        const junto =
          siguiente.length > 2 && !CONECTORES.has(siguiente)
            ? libres.findIndex((p) => sonido(palabra + siguiente) === sonido(p))
            : -1;
        if (junto !== -1) {
          libres.splice(junto, 1);
          suma += 1;
          fin = ++i + 1;
          continue;
        }
        if (!nota) break;
        libres.splice(notas.indexOf(nota), 1);
        suma += nota;
        fin = i + 1;
      }
      if (!suma) continue;
      const cobertura = 1 - libres.length / palabras.length;
      const puntos = suma + 0.3 * cobertura + ajuste(item);
      if (!mejor || puntos > mejor.puntos) mejor = { item, puntos, fin, completo: !libres.length };
    }
    if (mejor) calces.push(mejor);
  }
  if (!calces.length) return null;
  calces.sort((a, b) => b.puntos - a.puntos);
  const [primero] = calces;
  const empatados = calces.filter(
    (c) => primero.puntos - c.puntos < EMPATE && (!primero.completo || c.completo)
  );
  return {
    ...primero,
    opciones: empatados.map((c) => c.item),
    frase: tokens.slice(inicio, primero.fin).map((t) => t.palabra).join(" "),
  };
};

// Aplica lo que el cajero ya eligió para una frase ambigua
const resolver = (calce, clave, elegidos) => {
  const elegido =
    calce.opciones.find((o) => o.id === elegidos[clave]) ??
    // Al editar un combo ya armado se respeta lo que tenía
    calce.opciones.find((o) => elegidos.preferidos?.includes(o.id));
  return elegido ? { item: elegido, dudoso: false } : { item: calce.item, dudoso: calce.opciones.length > 1 };
};

// Dónde termina lo que sigue a un "sin". Con las opciones del combo reconoce el nombre
// completo ("sin queso costeño", "sin salsa roja"); si no, toma una palabra y sus "de".
const finDeSin = (tokens, inicio, opciones = []) => {
  const cortar = (i) => !tokens[i] || tokens[i].palabra === "," || tokens[i].palabra === "sin";
  let i = inicio;
  while (!cortar(i) && CONECTORES.has(tokens[i].palabra)) i++;
  if (cortar(i)) return i;

  const categoria = PISTAS[tokens[i].palabra];
  if (categoria) {
    let j = i + 1;
    while (!cortar(j) && CONECTORES.has(tokens[j].palabra) && tokens[j].palabra !== "y") j++;
    const deEsa = opciones.filter((p) => p.categoria_id === categoria);
    return (!cortar(j) && buscarNombre(tokens, j, deEsa, true)?.fin) || i + 1;
  }
  let fin = buscarNombre(tokens, i, opciones, true)?.fin ?? i + 1;
  while (["de", "del"].includes(tokens[fin]?.palabra) && !cortar(fin + 1)) fin += 2;
  // "sin cebolla ni tomate"
  return tokens[fin]?.palabra === "ni" ? finDeSin(tokens, fin + 1, opciones) : fin;
};

// Agrega algo a la línea de un combo, antes de la nota si tiene
export const agregarALinea = (linea, extra) =>
  linea.replace(/(\s*\bnota\b.*)?$/i, (nota) => `, ${extra}${nota}`);

// La misma línea pero de a un combo: "2 carne roja" → "carne roja"
export const unaIgual = (linea) =>
  linea.replace(/^\s*(\d{1,2}x?|x\d{1,2}|[a-z]+)\s+/i, (todo, numero) =>
    /\d/.test(numero) || NUMEROS[numero.toLowerCase()] ? "" : todo
  );

const OTRA_IGUAL =
  /(?:[\s,]+y)?(?:^|[\s,]+)(?:otr[ao]s?(?:\s+(\d{1,2}|[a-z]+))?|una?|uno)\s+i[gw]?u?al(?:es|it[ao]s?)?(?![a-z])/i;

/**
 * Un texto por combo. "carne criolla y otra igual" repite el combo anterior, y lo que
 * siga se le suma a la copia: "otra igual sin cebolla".
 */
export const separarCombos = (texto) => {
  const lineas = [];
  for (const parte of texto.split(/[\n+;]/)) {
    let resto = parte.trim();
    let copia = null; // combo que se está repitiendo
    let calce = resto.match(OTRA_IGUAL);
    while (calce) {
      const antes = resto.slice(0, calce.index).trim();
      const cantidad = calce[1] ? Number(calce[1]) || NUMEROS[calce[1].toLowerCase()] : 1;
      if (copia && antes) lineas[lineas.length - 1] = agregarALinea(copia, antes);
      else if (antes) lineas.push(antes);
      if (!cantidad || !lineas.length) break;
      const base = unaIgual(lineas[lineas.length - 1]);
      copia = cantidad > 1 ? `${cantidad} ${base}` : base;
      lineas.push(copia);
      resto = resto.slice(calce.index + calce[0].length).replace(/^[\s,]+/, "");
      calce = resto.match(OTRA_IGUAL);
    }
    if (!resto) continue;
    if (copia) lineas[lineas.length - 1] = agregarALinea(copia, resto);
    else lineas.push(resto);
  }
  return lineas;
};

/** Primer paso: saca comentario, "para llevar", cantidad y producto principal. */
export const leerProducto = (linea, productos, elegidos = {}) => {
  const comentarios = [];
  const [cuerpo, nota] = linea.split(/\bnota\b\s*:?/i);
  if (nota?.trim()) comentarios.push(nota.trim());

  let llevar = false;
  const texto = cuerpo
    .replace(/\b(?:para|pa|pra)\s+(?:lle[vb]ar|yevar)\b/gi, () => {
      llevar = true;
      return " , ";
    });

  const tokens = tokenizar(texto);
  const base = { linea, llevar, comentario: comentarios.join(", "), cantidad: 1 };
  const ingredientes = [categoriaAdiciones, categoriaSalsas, categoriaPapas, categoriaAlas];
  const ajuste = (p) => (ingredientes.includes(p.categoria_id) ? -0.2 : 0);

  // Si antes del producto hay otras palabras se confirma: con el chorizo agotado,
  // "chorizo francesa bbq" no puede volverse un Chicken BBQ
  let hayAntes = false;
  for (let i = 0; i < tokens.length; i++) {
    const { palabra, numero } = tokens[i];
    if (palabra === "sin") {
      i = finDeSin(tokens, i + 1) - 1;
      continue;
    }
    if (palabra === "," || numero || CONECTORES.has(palabra)) continue;
    const calce = buscarNombre(tokens, i, productos, false, ajuste);
    if (!calce) {
      if (!PISTAS[palabra]) hayAntes = true;
      continue;
    }
    const clave = `producto:${calce.frase}`;
    const { item, dudoso } = resolver(calce, clave, elegidos);

    let desde = i;
    while (desde > 0 && CONECTORES.has(tokens[desde - 1].palabra)) desde--;
    let hasta = calce.fin;
    let cantidad = 1;
    if (tokens[desde - 1]?.numero && !tokens[desde - 1].despues) {
      cantidad = tokens[--desde].numero;
    } else if (tokens[hasta]?.despues) {
      cantidad = tokens[hasta++].numero;
    }
    return {
      ...base,
      producto: item,
      cantidad,
      duda: dudoso || (hayAntes && elegidos[clave] !== item.id) ? { clave, frase: calce.frase, opciones: calce.opciones } : null,
      resto: [...tokens.slice(0, desde), { palabra: "," }, ...tokens.slice(hasta)],
    };
  }
  return { ...base, producto: null, resto: tokens };
};

/** Segundo paso: reconoce salsas, papas, bebidas... entre las opciones del combo. */
export const leerOpciones = (lectura, detalle, elegidos = {}) => {
  const principal = detalle?.producto ?? lectura.producto;
  const opciones = [
    ...new Map(
      (detalle?.options ?? []).flatMap((o) => o.productos).map((p) => [p.id, p])
    ).values(),
  ];
  const escogidos = [];
  const errores = [];
  const avisos = [];
  const desconocidas = [];
  const dudas = lectura.duda ? [lectura.duda] : [];
  const quitar = []; // "sin pico de gallo"
  const deCategoria = (id) => escogidos.filter((p) => p.categoria_id === id);

  const papasDisponibles = opciones.filter((p) => p.categoria_id === categoriaPapas);
  const papasNoDisponibles = [];
  const necesitaPapas = detalle && principal.necesita_papas != false;
  const maxAlas = principal.cantidad_alas === 4 ? 1 : 2;
  let pista = null;
  let cantidad = null;

  // Si un nombre existe en varias categorías decide el contexto. "criolla" siempre es
  // la papa del combo, salvo que justo antes diga "adición", "extra" o "porción".
  let pideAdicion = false;
  const ajuste = (p) => {
    if (p.categoria_id === categoriaPapas) return pideAdicion ? -0.4 : 0.8;
    if (p.categoria_id === pista) return 0.6;
    if (p.categoria_id === categoriaSalsas) return 0.25;
    // En un combo con alas, "bbq" es primero la salsa de las alas
    if (p.categoria_id === categoriaAlas) {
      return principal.cantidad_alas > 0 && !deCategoria(categoriaAlas).length ? 0.4 : -0.2;
    }
    return 0;
  };

  const { resto } = lectura;
  for (let i = 0; i < resto.length; ) {
    const { palabra, numero, despues } = resto[i];
    if (palabra === "sin") {
      const fin = finDeSin(resto, i + 1, opciones);
      // "otra igual sin piña": si ya estaba escogido se quita, no hace falta comentario
      let j = i + 1;
      while (j < fin && (CONECTORES.has(resto[j].palabra) || PISTAS[resto[j].palabra])) j++;
      const quitado = j < fin && buscarNombre(resto, j, escogidos, true);
      if (quitado && quitado.fin === fin) {
        escogidos.splice(escogidos.indexOf(quitado.item), 1);
        cantidad = null;
        pideAdicion = false;
        i = fin;
        continue;
      }
      const frase = resto.slice(i, fin).map((t) => t.original).join(" ");
      if (fin > i + 1) quitar.push(frase);
      else desconocidas.push(frase);
      cantidad = null;
      pideAdicion = false;
      i = fin;
      continue;
    }
    if (numero) {
      const ultimo = escogidos[escogidos.length - 1];
      if (despues && ultimo) ultimo.cantidad = numero;
      else cantidad = numero;
      i++;
      continue;
    }
    if (palabra === "," || CONECTORES.has(palabra)) {
      if (palabra === ",") pideAdicion = false;
      i++;
      continue;
    }
    if (PISTAS[palabra]) {
      // "adición papa criolla" sigue siendo una adición
      if (!(pideAdicion && PISTAS[palabra] === categoriaPapas)) {
        pista = PISTAS[palabra];
        pideAdicion = pista === categoriaAdiciones;
      }
      i++;
      continue;
    }
    const calce = buscarNombre(resto, i, opciones, true, ajuste);
    const esAdicion = pideAdicion;
    pideAdicion = false;
    if (!calce) {
      desconocidas.push(palabra);
      cantidad = null;
      i++;
      continue;
    }
    const clave = `${principal.id}:${calce.frase}`;
    const { item, dudoso } = resolver(calce, clave, elegidos);
    // La papa pedida no está entre las del combo: se avisa, nunca se cobra como adición
    if (
      !esAdicion &&
      papasDisponibles.length &&
      item.categoria_id === categoriaAdiciones &&
      /criolla|frances|mixta/.test(limpiar(item.nombre))
    ) {
      papasNoDisponibles.push(item.nombre);
      cantidad = null;
      i = calce.fin;
      continue;
    }
    if (dudoso) dudas.push({ clave, frase: calce.frase, opciones: calce.opciones });
    const repetido = escogidos.find((p) => p.id === item.id);
    if (repetido) repetido.cantidad += cantidad ?? 1;
    else escogidos.push({ ...item, cantidad: cantidad ?? 1, comboPrincipal: false });
    cantidad = null;
    i = calce.fin;
  }
  if (cantidad) desconocidas.push(String(cantidad));

  // Va una sola papa por combo: si escribieron varias, se pregunta cuál
  let papas = deCategoria(categoriaPapas).map((p) => ({ ...p, cantidad: 1 }));
  const salsasAlas = deCategoria(categoriaAlas);
  const faltanPapas = Boolean(necesitaPapas) && papas.length === 0;

  if (desconocidas.length) errores.push(`No entendí: ${desconocidas.join(", ")}`);
  if (papas.length > 1) {
    const frase = papas.map((p) => p.nombre).join(" y ");
    const clave = `${principal.id}:papas:${frase}`;
    const elegida = papasDisponibles.find((p) => p.id === elegidos[clave]);
    if (elegida) papas = [{ ...elegida, cantidad: 1, comboPrincipal: false }];
    else dudas.push({ clave, frase, opciones: papasDisponibles });
  }
  if (faltanPapas && !papasDisponibles.length) errores.push("No hay papas disponibles para este combo");
  if (salsasAlas.length > maxAlas) errores.push(`Solo ${maxAlas} salsa(s) para las alas`);
  if (principal.cantidad_alas > 0 && detalle && !salsasAlas.length) {
    avisos.push('Sin salsa para las alas (escribe "alas bbq")');
  }
  papasNoDisponibles.forEach((nombre) =>
    avisos.push(
      `${nombre} no está entre las papas de este combo. Si la quieres aparte, escribe "adición ${nombre}"`
    )
  );
  if (lectura.llevar && !detalle) avisos.push("Este producto no lleva empaque");

  return {
    ...lectura,
    producto: principal,
    comentario: [...quitar, lectura.comentario].filter(Boolean).join(", "),
    detalles: {
      salsas: deCategoria(categoriaSalsas),
      salsasAlas,
      papas,
      adiciones: deCategoria(categoriaAdiciones),
      bebidas: deCategoria(categoriaBebidas),
    },
    empaque: lectura.llevar && detalle ? Number(detalle.Empaque) || 0 : 0,
    llevar: lectura.llevar && Boolean(detalle),
    faltanPapas,
    papasDisponibles,
    dudas,
    errores,
    avisos,
    listo: !errores.length && !dudas.length && !faltanPapas,
  };
};

/** Lo contrario de leer: escribe un ítem del pedido como renglón para poder editarlo. */
export const escribirItem = ({ combo, detalles, stateEnvio, comentario }) => {
  const [principal] = combo;
  // Los números del nombre ("X3") se leerían como cantidades
  const nombre = (p) =>
    p.nombre.replace(/(^|\s)x?\d+(?=\s|$)/gi, " ").replace(/[\n+;,]/g, " ").replace(/\s+/g, " ").trim();
  const lista = (items, pista, yaLoDice) =>
    items.map((p) =>
      [p.cantidad > 1 && p.cantidad, !yaLoDice?.test(p.nombre) && pista, nombre(p)]
        .filter(Boolean)
        .join(" ")
    );
  const nota = (comentario ?? "").replace(/\bnota\b\s*:?/gi, " ").replace(/[\n+;]+/g, ", ").trim();
  const partes = [
    `${principal.cantidad > 1 ? `${principal.cantidad} ` : ""}${nombre(principal)}`,
    ...lista(detalles.papas, "papa", /papa/i),
    ...lista(detalles.salsas, "salsa", /salsa/i),
    ...lista(detalles.salsasAlas, "alas", /alas/i),
    ...lista(detalles.adiciones, "adición", /adici[oó]n/i),
    ...lista(detalles.bebidas, "bebida", /bebida/i),
    ...(stateEnvio ? ["para llevar"] : []),
  ];
  return {
    texto: `${partes.join(", ").toLowerCase()}${nota ? ` nota: ${nota}` : ""}`,
    preferidos: [principal, ...Object.values(detalles).flat()].map((p) => p.id),
  };
};

const sumar = (items) => items.reduce((t, p) => t + p.cantidad * p.precio, 0);

/** Arma el ítem con la misma forma y el mismo cálculo que el armador de combos. */
export const armarItem = (leido, uuid) => {
  const { producto, cantidad, detalles, empaque, llevar, comentario } = leido;
  const { salsas, adiciones, bebidas } = detalles;
  const cantidadSalsas = salsas.reduce((t, s) => t + s.cantidad, 0);
  const salsasExtra =
    cantidadSalsas > producto.cantidad_salsas ? cantidadSalsas - producto.cantidad_salsas : 0;
  const valorSalsas = salsasExtra ? salsasExtra * salsas[0].precio : 0;
  return {
    uuid,
    total: (producto.precio + valorSalsas + sumar(adiciones) + sumar(bebidas) + empaque) * cantidad,
    stateEnvio: llevar,
    totalEnvio: empaque,
    combo: [{ ...producto, cantidad, comboPrincipal: true }],
    comentario,
    detalles,
  };
};
