import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

export default function Signup() {

  const [username, setUsername] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const navigate = useNavigate();

  const signupUser = async () => {

    if (
      !username ||
      !email ||
      !password
    ) {
      setError("All fields required");
      return;
    }

    try {

      setLoading(true);
      setError("");

      const res =
        await axios.post(
          "http://localhost:5000/api/auth/signup",
          {
            username,
            email,
            password,
          }
        );

      console.log(res.data);

      alert(
        "Signup Successful ✔"
      );

      navigate("/login");

    } catch (err) {

      console.log(err);

      setError(
        err.response?.data
          ?.message ||
          "Signup failed"
      );

    } finally {

      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4">

      <div className="w-full max-w-md bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl shadow-2xl p-8">

        <h1 className="text-4xl font-bold text-white text-center">
          Create{" "}
          <span className="text-pink-400">
            Account
          </span>{" "}
          💬
        </h1>

        <p className="text-center text-white/70 mt-2 mb-6">
          Signup to continue
        </p>

        {error && (
          <p className="text-red-400 text-center mb-4">
            {error}
          </p>
        )}

        {/* USERNAME */}
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) =>
            setUsername(
              e.target.value
            )
          }
          className="w-full p-3 mb-4 rounded-xl bg-white/10 text-white border border-white/10 outline-none"
        />

        {/* EMAIL */}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) =>
            setEmail(
              e.target.value
            )
          }
          className="w-full p-3 mb-4 rounded-xl bg-white/10 text-white border border-white/10 outline-none"
        />

        {/* PASSWORD */}
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(
              e.target.value
            )
          }
          className="w-full p-3 mb-6 rounded-xl bg-white/10 text-white border border-white/10 outline-none"
        />

        {/* BUTTON */}
        <button
          onClick={signupUser}
          disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-pink-500 to-purple-500"
        >
          {loading
            ? "Creating..."
            : "Signup"}
        </button>

        {/* LOGIN LINK */}
        <p className="text-center text-white/70 mt-5">

          Already have account?{" "}

          <Link
            to="/login"
            className="text-pink-400"
          >
            Login
          </Link>

        </p>

      </div>

    </div>
  );
}