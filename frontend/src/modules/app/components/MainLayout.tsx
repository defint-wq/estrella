import { Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Sidebar } from "../ui/Sidebar";
import { BottomBar } from "../ui/Bottombar";
import { TopBar } from "../ui/Topbar";
import { GET_MODULES } from "../constants/modules";
import { useAuth } from "../../auth/AuthContext";

export const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  const menuItems = GET_MODULES(user?.role);
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutConfirmationOpen(false);
      navigate("/login");
    } catch (cause) {
      setLogoutError(
        cause instanceof Error ? cause.message : "Гарахад алдаа гарлаа.",
      );
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex h-screen min-w-0 overflow-hidden bg-[#FAF8F5]">
      <TopBar />
      <Sidebar
        user={user}
        onLogout={() => {
          setLogoutError("");
          setLogoutConfirmationOpen(true);
        }}
        navigate={navigate}
        menuItems={menuItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="h-full min-h-0 min-w-0 flex-1 overflow-hidden bg-[#FAF8F5] pt-14 lg:pt-0">
        {logoutError && (
          <p role="alert" className="absolute right-4 top-4 z-[70] rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-700">
            {logoutError}
          </p>
        )}
        <Outlet />
      </main>

      <BottomBar menuItems={menuItems} />
      {logoutConfirmationOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#2b2a26]/40 p-4 backdrop-blur-[2px]">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirmation-title"
            className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 shadow-xl"
          >
            <h2
              id="logout-confirmation-title"
              className="text-lg font-bold text-stone-900"
            >
              Та гарахдаа итгэлтэй байна уу?
            </h2>
            {logoutError && (
              <p role="alert" className="mt-3 text-sm text-rose-700">
                {logoutError}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutConfirmationOpen(false)}
                className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
              >
                Үгүй
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="inline-flex items-center justify-center rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
              >
                {loggingOut ? "..." : "Тийм"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
