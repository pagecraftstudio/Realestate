/** A wa.me link. wa.me needs the country code; a local Egyptian mobile (01…) gets 20. */
export function waLink(phone: string, text = ''): string {
  const ascii = phone.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  let digits = ascii.replace(/\D/g, '').replace(/^00/, '')
  if (/^01\d{9}$/.test(digits)) digits = `2${digits}`
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
