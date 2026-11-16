export const LABELS = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"]

const COMMON = ["12345678", "123456789", "senha123", "senha1234", "password1", "qwerty123", "abc12345", "11111111"]

// nota de 0 a 4, só para dar um retorno visual
export const strength = (pw: string) => {
  let score = 0

  if (pw.length >= 8) score++
  if (pw.length >= 12) score++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++

  if (!pw || /^(.)\1+$/.test(pw)) score = 0
  else if (COMMON.includes(pw.toLowerCase())) score = Math.min(score, 1)

  return { score, label: pw ? (LABELS[score] as string) : "" }
}
