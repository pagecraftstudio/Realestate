import { ReservationFormSheet } from '@/components/modules/print/documents'

export default function ReservationFormPage({ params }: { params: { id: string } }) {
  return <ReservationFormSheet reservationId={params.id} />
}
