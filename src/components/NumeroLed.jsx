// Cada dígito es una matriz de 5×7 puntos, como la de un turnero físico.
const PUNTOS = {
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
};

// `valor` solo admite dígitos y guiones. El tamaño y el color se dan con className.
export default function NumeroLed({ valor, className = "h-8 text-primary" }) {
  const digitos = [...String(valor)].filter((c) => PUNTOS[c]);
  return (
    <svg
      role="img"
      aria-label={String(valor)}
      viewBox={`0 0 ${digitos.length * 6 - 1} 7`}
      className={`block w-auto max-w-full ${className}`}
      fill="currentColor"
    >
      {digitos.map((digito, i) =>
        PUNTOS[digito].map((fila, y) =>
          [...fila].map((punto, x) => (
            <circle key={`${i}-${y}-${x}`} cx={i * 6 + x + 0.5} cy={y + 0.5} r="0.42" opacity={punto === "1" ? 1 : 0.1} />
          ))
        )
      )}
    </svg>
  );
}
