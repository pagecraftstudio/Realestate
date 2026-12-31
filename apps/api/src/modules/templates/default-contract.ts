import PizZip from 'pizzip'

// Built in code so there is no binary file to ship. ABLAJ's own plain draft: a company's lawyer must review it.
// [text, style] — 'title' is centred and large, 'head' is bold.
const LINES: [string, ('title' | 'head')?][] = [
  ['عقد بيع ابتدائي لوحدة عقارية', 'title'],
  ['مسودة استرشادية: يجب مراجعتها واعتمادها من محامٍ قبل التوقيع.'],
  ['رقم الصفقة: {deal_number} — التاريخ: {today}'],
  ['أولًا: طرفا العقد', 'head'],
  ['الطرف الأول (البائع): {company_name}، ومقرها: {company_address}، تليفون: {company_phone}.'],
  ['ويمثلها في التوقيع: ........................ بصفته: ........................'],
  ['الطرف الثاني (المشتري): {client_name}، الجنسية: {client_nationality}، رقم قومي / جواز سفر: {client_id}.'],
  ['العنوان: {client_address}، تليفون: {client_phone}.'],
  ['يقر الطرفان بأهليتهما للتعاقد، ويتفقان على ما يلي:'],
  ['ثانيًا: محل العقد', 'head'],
  ['يبيع الطرف الأول إلى الطرف الثاني الوحدة رقم {unit_number} ({unit_type}) بمشروع {project}، المبنى: {building}، الدور: {floor}.'],
  ['المساحة: {area} متر مربع تقريبًا. ويقر المشتري بأنه عاين الوحدة أو رسوماتها معاينة نافية للجهالة.'],
  ['ثالثًا: الثمن وطريقة السداد', 'head'],
  ['إجمالي الثمن: {sale_price} {currency}، دفع منه مقدمًا: {down_payment} {currency}، والباقي يسدد على الأقساط التالية:'],
  ['{#installments}'],
  ['القسط {n}: مبلغ {amount} {currency} يستحق في {due_date}'],
  ['{/installments}'],
  ['رابعًا: التأخير في السداد', 'head'],
  ['في حالة تأخر المشتري عن سداد أي قسط: ........................................................'],
  ['خامسًا: التسليم', 'head'],
  ['يلتزم البائع بتسليم الوحدة في موعد أقصاه: ........................ بمستوى التشطيب: ........................'],
  ['سادسًا: نقل الملكية والمصروفات', 'head'],
  ['يتم نقل الملكية وفقًا للقانون، ويتحمل ........................ مصروفات التسجيل والرسوم.'],
  ['سابعًا: الفسخ والتنازل', 'head'],
  ['شروط فسخ العقد ورد المبالغ، والتنازل للغير: ........................................................'],
  ['ثامنًا: أحكام عامة', 'head'],
  ['تختص محاكم ........................ بنظر أي نزاع. حرر هذا العقد من نسختين، بيد كل طرف نسخة.'],
  ['توقيع البائع: ........................                    توقيع المشتري: ........................'],
]

const paragraph = ([text, style]: (typeof LINES)[number]) => {
  const run = `<w:rtl/><w:sz w:val="${style === 'title' ? 36 : 24}"/><w:szCs w:val="${style === 'title' ? 36 : 24}"/>${style ? '<w:b/><w:bCs/>' : ''}`
  return `<w:p><w:pPr><w:bidi/><w:spacing w:after="160"/>${style === 'title' ? '<w:jc w:val="center"/>' : ''}</w:pPr><w:r><w:rPr>${run}</w:rPr><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`
}

export function defaultContract(): Buffer {
  const zip = new PizZip()
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${LINES.map(paragraph).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/><w:bidi/></w:sectPr></w:body></w:document>`)
  return zip.generate({ type: 'nodebuffer' })
}
