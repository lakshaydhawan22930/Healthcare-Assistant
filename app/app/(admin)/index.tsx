import { useTranslation } from "react-i18next";
import { ComingSoon, LogoutButton, Screen } from "../../src/components/Screen";

export default function AdminHome() {
  const { t } = useTranslation();
  return (
    <Screen title={t("adminHome.title")} subtitle={t("adminHome.subtitle")}>
      <ComingSoon step="step 7 (admin — web only)" />
      <LogoutButton />
    </Screen>
  );
}
