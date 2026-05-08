import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./Pages/Login";
import Signup from "./Pages/Signup";
import Chat from "./Pages/Chat";

function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* SIGNUP FIRST */}
        <Route path="/" element={<Signup />} />

        {/* LOGIN */}
        <Route path="/login" element={<Login />} />

        {/* CHAT */}
        <Route path="/chat" element={<Chat />} />

      </Routes>

    </BrowserRouter>
  );
}

export default App;