import type { ReactNode } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "../../app/ui/page";

type PatientHeaderProps = {
  count?: number;
  action?: ReactNode;
  children?: ReactNode;
};

export const PatientHeader = ({ count, action, children }: PatientHeaderProps) => (
  <PageHeader
    icon={Users}
    title={
      <>
        <span>
          Үйлчлүүлэгчдийн <span className="text-[#a48663]">жагсаалт</span>
        </span>
        {typeof count === "number" && (
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold tracking-normal text-stone-600">
            {count}
          </span>
        )}
      </>
    }
    action={action}
  >
    {children}
  </PageHeader>
);

export default PatientHeader;