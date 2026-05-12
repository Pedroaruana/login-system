const jwt = require("jsonwebtoken");

const users = [];

exports.register = (req, res) => {
  const { name, email, password } = req.body;

  users.push({ name, email, password });

  return res.json({ msg: "Usuário registrado com sucesso" });
};

exports.login = (req, res) => {
  const { email, password } = req.body;

  const user = users.find(
    (u) => u.email === email && u.password === password
  );

  if (!user) {
    return res.status(400).json({ msg: "Credenciais inválidas" });
  }

  const token = jwt.sign({ email }, "segredo", {
    expiresIn: "1d",
  });

  return res.json({ token });
};