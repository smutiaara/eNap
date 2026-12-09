import type { TransactionStatus } from "@/types/transaction";
import { STATUS_BADGE_CLASS, STATUS_LABEL } from "@/lib/transaction";

export default function StatusBadge({ status }: { status: TransactionStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${STATUS_BADGE_CLASS[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
