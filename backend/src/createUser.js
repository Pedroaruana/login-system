const mongoose = require("mongoose");
const User = require("./models/User");

mongoose.connect("mongodb://localhost:27017/login-system");

async function createUser() {
  await User.create({
    email: "teste@email.com",
    password: "123456"
  });

  console.log("Usuário criado!");
  process.exit();
}

createUser();