import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import logo from "../assets/logo3.png";
import Api from "../api/ApiIP";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();

  const token = searchParams.get("reset_password_token");

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || success) return;

    setError("");

    if (!token) {
      setError("Invalid password reset link.");
      return;
    }

    if (
      Array.from(password).length < 6 ||
      new TextEncoder().encode(password).length > 72 ||
      !password.trim()
    ) {
      setError(
        "Password must contain at least 6 characters and must not exceed 72 bytes."
      );
      return;
    }

    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${Api}/api/v1/users/reset_password`,
        {
          method: "POST",
          referrerPolicy: "no-referrer",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            reset_password_token: token,
            password,
            password_confirmation: confirmation,
          }),
        }
      );

      if (response.status === 429) {
        setError(
          "Too many requests. Please try again later."
        );
        return;
      }

      if (!response.ok) {
        setError(
          response.status === 422
            ? "Unable to reset password. Check your password or request a new reset link."
            : "Something went wrong. Please try again later."
        );
        return;
      }

      sessionStorage.removeItem("authToken");
      sessionStorage.removeItem("role");

      setPassword("");
      setConfirmation("");
      setSuccess(true);

      window.history.replaceState(
        null,
        "",
        "/reset-password"
      );
    } catch {
      setError(
        "Something went wrong. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
      <div className="bg-[#b61825] shadow-lg rounded-xl p-6 sm:p-8 w-full max-w-sm sm:max-w-md md:max-w-lg">
        <div className="flex justify-center mb-6">
          <img
            src={logo}
            alt="Bytes Exchange"
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-md"
          />
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6 text-white">
          Reset Password
        </h2>

        {success ? (
          <div
            role="status"
            className="bg-green-50 text-green-800 rounded-lg p-4 text-sm text-center"
          >
            Your password has been reset successfully.
            Please log in with your new password.
          </div>
        ) : !token ? (
          <div
            role="alert"
            className="bg-red-50 text-red-800 rounded-lg p-4 text-sm text-center"
          >
            Invalid password reset link.
            Please request a new reset link.
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <label htmlFor="new-password" className="sr-only">
              New Password
            </label>

            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter New Password"
              minLength={6}
              maxLength={72}
              className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />

            <label htmlFor="confirm-password" className="sr-only">
              Confirm Password
            </label>

            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Confirm New Password"
              minLength={6}
              maxLength={72}
              className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />

            <p className="text-white text-xs">
              Use at least 6 characters.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 sm:py-3 px-4 rounded-lg shadow-md disabled:opacity-50"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 bg-red-50 text-red-800 rounded-lg p-3 text-sm"
          >
            {error}
          </p>
        )}

        {!success && (
          <div className="text-center mt-4">
            <Link
              to="/forgot-password"
              className="text-white hover:text-blue-100 underline text-sm"
            >
              Request a New Reset Link
            </Link>
          </div>
        )}

        <div className="text-center mt-6">
          <a
            href="/"
            className="text-white hover:text-blue-100 underline text-sm font-semibold"
          >
            Back to Login
          </a>
        </div>
      </div>
    </div>
  );
}
