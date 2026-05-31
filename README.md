# 🔐 Login System

Projeto simples de sistema de login com frontend + backend.

---

## 🚀 Tecnologias utilizadas

- Frontend: React / Vite (ou React)
- Backend: Node.js + Express
- Banco de dados: MongoDB (conectado, mas não utilizado no login atual)
- CORS + JSON API

---

## ⚙️ Como rodar o projeto

### 1. Backend

```bash
cd backend
npm install
npm start 

Servidor roda em:

http://localhost:5000 

2. Frontend
cd frontend
npm install
npm run dev

Frontend roda em:

http://localhost:5173


🔑 Login de teste

Como o sistema atual usa autenticação simples:

Email: admin@gmail.com
Senha: 123456 


## 🎯 Decisões de arquitetura

O sistema foi implementado inicialmente com autenticação simplificada para facilitar testes e desenvolvimento rápido do fluxo frontend ↔ backend.
A estrutura foi preparada para evolução futura para autenticação completa com MongoDB e JWT.

📷 Funcionalidades
Tela de login
Validação de usuário
Comunicação frontend ↔ backend
API funcionando com Express

👨‍💻 Autor

Projeto desenvolvido para aprendizado de autenticação e integração fullstack.