import {
  useState,
} from "react";

import {
  useNavigate,
  Link,
} from "react-router-dom";

import axios from "axios";

export default function Login() {

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword,
    setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const navigate =
    useNavigate();

  const loginUser = async () => {

    if (
      !email ||
      !password
    ) {
      setError(
        "Please fill all fields"
      );
      return;
    }

    setLoading(true);
    setError("");

    try {

      const res =
        await axios.post(
          "http://localhost:5000/api/auth/login",
          {
            email:
              email.trim(),

            password:
              password.trim(),
          }
        );

      const data =
        res.data;

      if (!data.user) {

        setError(
          data.message ||
          "Login failed"
        );

        setLoading(false);

        return;
      }

      localStorage.setItem(
        "userId",
        data.user._id
      );

      localStorage.setItem(
        "username",
        data.user.username
      );

      navigate(
        "/chat",
        {
          replace: true,
        }
      );

    } catch (err) {

      console.log(err);

      setError(
        err.response?.data
          ?.message ||
          "Server error"
      );

    } finally {

      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4">

      <div className="w-full max-w-md bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl shadow-2xl p-8">

        <h1 className="text-4xl font-bold text-white text-center">
          Chat
          <span className="text-pink-400">
            App
          </span>{" "}
          💬
        </h1>

        <p className="text-center text-white/70 mt-2 mb-6">
          Welcome back! Login to continue
        </p>

        {error && (
          <p className="text-red-400 text-center mb-4">
            {error}
          </p>
        )}

        {/* EMAIL */}
        <input
          type="email"
          value={email}
          onChange={(e) =>
            setEmail(
              e.target.value
            )
          }
          placeholder="Email"
          className="w-full p-3 mb-4 rounded-xl bg-white/10 text-white border border-white/10"
        />

        {/* PASSWORD */}
        <div className="relative mb-6">

          <input
            type={
              showPassword
                ? "text"
                : "password"
            }
            value={password}
            onChange={(e) =>
              setPassword(
                e.target.value
              )
            }
            placeholder="Password"
            className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/10 pr-12"
          />

          <button
            type="button"
            onClick={() =>
              setShowPassword(
                !showPassword
              )
            }
            className="absolute right-3 top-3 text-white/60"
          >
            {showPassword
              ? "Hide"
              : "Show"}
          </button>

        </div>

        {/* LOGIN BUTTON */}
        <button
          onClick={loginUser}
          disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-pink-500 to-purple-500"
        >
          {loading
            ? "Logging in..."
            : "Login"}
        </button>

        {/* SIGNUP LINK */}
        <p className="text-center text-white/70 mt-5">

          Don't have account?{" "}

          <Link
            to="/"
            className="text-pink-400"
          >
            Signup
          </Link>

        </p>

      </div>

    </div>
  );
}