import { useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    console.log("LOGIN CLICADO");

    try {
      const response = await fetch("http://127.0.0.1:5000/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert("Login sucesso!");
        console.log("TOKEN:", data.token);
      } else {
        alert(data.msg || "Credenciais inválidas");
      }
    } catch (error) {
      console.error("Erro:", error);
      alert("Erro na conexão com o servidor");
    }
  };

  return (
    <div style={{ textAlign: "center", marginTop: 100 }}>
      <h1>Login System</h1>

      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <br /><br />

        <input
          type="password"
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <br /><br />

        <button type="submit">Fazer login</button>
      </form>
    </div>
  );
}

export default App;