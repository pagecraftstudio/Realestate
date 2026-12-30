import { Receipt } from '@/components/modules/print/documents'

export default function ReceiptPage({ params }: { params: { id: string } }) {
  return <Receipt paymentId={params.id} />
}
