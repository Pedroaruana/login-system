const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

app.use(cors({
  origin: "http://localhost:3000"
}));

app.use(express.json());

// conecta banco
connectDB();

app.get("/", (req, res) => {
  res.send("API funcionando 🚀");
});

// 🔥 LOGIN AQUI
app.post("/auth/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ msg: "Dados inválidos" });
  }

  if (email === "admin@gmail.com" && password === "123456") {
    return res.json({
      msg: "Login OK",
      token: "fake-token-123"
    });
  }

  return res.status(401).json({ msg: "Credenciais inválidas" });
});

app.listen(5000, "127.0.0.1", () => {
  console.log("Backend rodando na porta 5000");
});