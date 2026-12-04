import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  pageCardClass,
  pageInputClass,
  primaryButtonClass,
} from "../../modules/app/ui/page";
import { API_URL } from "../../config/api";

export const PasswordResetPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `${API_URL}/auth/${token ? "password-reset" : "password-reset/request"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(token ? { token, password } : { email }),
        },
      );
      const result = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error ?? "Request failed.");
      setMessage(result.message ?? "Request received.");
      form.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-5 py-10 text-stone-900">
      <section className={`${pageCardClass} w-full max-w-md p-6 sm:p-8`}>
        <h1 className="text-2xl font-bold">
          {token ? "Set a new password" : "Reset your password"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-stone-500">
          {token
            ? "Choose a new password for your employee account."
            : "Enter your account email. If it matches an account, we will send a reset link."}
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {token ? (
            <label className="block text-sm font-semibold text-stone-700">
              New password
              <input
                autoComplete="new-password"
                className={`${pageInputClass} mt-2`}
                minLength={12}
                maxLength={72}
                name="password"
                required
                type="password"
              />
            </label>
          ) : (
            <label className="block text-sm font-semibold text-stone-700">
              Email
              <input
                autoComplete="email"
                className={`${pageInputClass} mt-2`}
                name="email"
                required
                type="email"
              />
            </label>
          )}
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButtonClass} w-full`}
          >
            {submitting
              ? "Please wait..."
              : token
                ? "Update password"
                : "Send reset link"}
          </button>
        </form>
        <Link className="mt-5 inline-block text-sm font-semibold text-stone-600 underline" to="/login">
          Back to sign in
        </Link>
      </section>
    </main>
  );
};
