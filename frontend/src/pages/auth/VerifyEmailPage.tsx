import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  pageCardClass,
  pageInputClass,
  primaryButtonClass,
} from "../../modules/app/ui/page";
import { API_URL } from "../../config/api";

export const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");

  const handleSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (submitting) return;
    const formEmail = event
      ? String(new FormData(event.currentTarget).get("email") ?? "")
          .trim()
          .toLowerCase()
      : "";
    if (!token && !formEmail) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(
        `${API_URL}/auth/${token ? "verify-email" : "verification/resend"}`,
        {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify(token ? { token } : { email: formEmail }),
        },
      );
      const result = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error ?? "Could not verify email.");
      setMessage(result.message ?? "Email verified.");
      if (!token) setEmail("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not verify email.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-5 py-10 text-stone-900">
      <section className={`${pageCardClass} w-full max-w-md p-6 sm:p-8`}>
        <h1 className="text-2xl font-bold">Verify your email</h1>
        <p className="mt-2 text-sm leading-6 text-stone-500">
          {token
            ? "Confirm your email address to activate your employee account."
            : "Enter your account email and we will send a verification link if your account needs one."}
        </p>
        {error && <p role="alert" className="mt-5 text-sm text-rose-700">{error}</p>}
        {message && <p role="status" className="mt-5 text-sm text-emerald-700">{message}</p>}
        {!message && token && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className={`${primaryButtonClass} mt-6 w-full`}
          >
            {submitting ? "Verifying..." : "Verify email"}
          </button>
        )}
        {!token && !message && (
          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-stone-700">
              Email
              <input
                autoComplete="email"
                className={`mt-2 ${pageInputClass}`}
                name="email"
                onChange={(event) => setEmail(event.currentTarget.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className={`${primaryButtonClass} w-full`}
            >
              {submitting ? "Please wait..." : "Resend verification link"}
            </button>
          </form>
        )}
        <Link className="mt-5 inline-block text-sm font-semibold text-stone-600 underline" to="/login">
          Back to sign in.
        </Link>
      </section>
    </main>
  );
};
