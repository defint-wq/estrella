import type { ReactNode } from "react";
import { CircleUserRound } from "lucide-react";
import { PageHeader } from "../../app/ui/page";

type ProfileHeaderProps = {
  /** Гарчгийн доор гарах тайлбар (заавал биш) */
  description?: string;
  /** Баруун талд гарах badge эсвэл товч (заавал биш) */
  action?: ReactNode;
};

export const ProfileHeader = ({ description, action }: ProfileHeaderProps) => {
  return (
    <PageHeader
      icon={CircleUserRound}
      title={
        <>
          Ажилтны <span className="text-[#a48663]">мэдээлэл</span>
        </>
      }
      description={description}
      action={action}
    />
  );
};

export default ProfileHeader;