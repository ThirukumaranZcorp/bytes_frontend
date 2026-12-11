import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo3.png";
import Api from "../api/ApiIP";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${Api}/api/v1/users/forgot_password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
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
          "Unable to process your request. Please try again later."
        );
        return;
      }

      setMessage(
        "If an account exists with this email address, password reset instructions will be sent. Please check your inbox and spam folder."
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

        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4 text-white">
          Forgot Password
        </h2>

        <p className="text-white text-sm text-center mb-6">
          Enter your registered email address to receive
          a password reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="recovery-email" className="sr-only">
            Email address
          </label>

          <input
            id="recovery-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter Email"
            maxLength={254}
            className="w-full border border-gray-300 bg-white rounded-lg px-3 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 sm:py-3 px-4 rounded-lg shadow-md disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        {message && (
          <p
            role="status"
            className="mt-4 bg-green-50 text-green-800 rounded-lg p-3 text-sm"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 bg-red-50 text-red-800 rounded-lg p-3 text-sm"
          >
            {error}
          </p>
        )}

        <div className="text-center mt-6">
          <Link
            to="/"
            className="text-white hover:text-blue-100 underline text-sm font-semibold"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
