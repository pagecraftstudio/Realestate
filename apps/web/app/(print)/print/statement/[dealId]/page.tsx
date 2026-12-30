import { Statement } from '@/components/modules/print/documents'

export default function StatementPage({ params }: { params: { dealId: string } }) {
  return <Statement dealId={params.dealId} />
}
